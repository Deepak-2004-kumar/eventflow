import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { env } from '../config/env.js';
import { query } from '../config/db.js';
import { AppError } from '../utils/errors.js';

export const ACCESS_COOKIE_NAME = 'ef_access_token';
export const REFRESH_COOKIE_NAME = 'ef_refresh_token';

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      jti: crypto.randomUUID(),
    },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn }
  );
}

export function signRefreshToken(user, familyId) {
  return jwt.sign(
    {
      sub: user.id,
      familyId,
      type: 'refresh',
      jti: crypto.randomUUID(),
    },
    env.jwtRefreshSecret,
    { expiresIn: `${env.jwtRefreshExpiresDays}d` }
  );
}

export function setAuthCookies(res, accessToken, refreshToken) {
  const baseOptions = {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    path: '/',
  };

  res.cookie(ACCESS_COOKIE_NAME, accessToken, {
    ...baseOptions,
    maxAge: 15 * 60 * 1000,
  });

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    ...baseOptions,
    maxAge: env.jwtRefreshExpiresDays * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookies(res) {
  const baseOptions = {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    path: '/',
  };
  res.clearCookie(ACCESS_COOKIE_NAME, baseOptions);
  res.clearCookie(REFRESH_COOKIE_NAME, baseOptions);
}

async function resolveUserFromToken(token) {
  const payload = jwt.verify(token, env.jwtAccessSecret);
  const { rows } = await query(
    `SELECT id, email, full_name, role, status, phone, avatar_url, bio, organization_name, city, email_verified, created_at
     FROM profiles WHERE id = $1`,
    [payload.sub]
  );
  if (!rows.length) {
    throw new AppError('User account no longer exists', 401, 'UNAUTHORIZED');
  }
  const user = rows[0];
  if (user.status === 'suspended') {
    throw new AppError('Account is suspended. Contact support.', 403, 'ACCOUNT_SUSPENDED');
  }
  return user;
}

export async function authenticate(req, res, next) {
  try {
    const token = req.cookies?.[ACCESS_COOKIE_NAME];
    if (!token) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }
    req.user = await resolveUserFromToken(token);
    next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    return next(new AppError('Invalid or expired session', 401, 'INVALID_TOKEN'));
  }
}

export async function optionalAuth(req, res, next) {
  try {
    const token = req.cookies?.[ACCESS_COOKIE_NAME];
    if (!token) return next();
    req.user = await resolveUserFromToken(token);
  } catch {
    req.user = null;
  }
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError('You do not have permission to perform this action', 403, 'FORBIDDEN')
      );
    }
    next();
  };
}
