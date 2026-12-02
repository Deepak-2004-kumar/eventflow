import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { env } from '../config/env.js';
import { query, withTransaction } from '../config/db.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { generateRandomToken, sha256 } from '../utils/crypto.js';
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  clearAuthCookies,
  setAuthCookies,
  signAccessToken,
  signRefreshToken,
} from '../middleware/auth.js';
import { recordAuditLog } from '../services/auditService.js';
import { sendEmail } from '../services/emailService.js';
import { createNotification } from '../services/notificationService.js';

function sanitizeUser(row) {
  if (!row) return null;
  const { password_hash, ...safe } = row;
  return safe;
}

async function issueSessionTokens(res, user, req, existingFamilyId = null) {
  const familyId = existingFamilyId || crypto.randomUUID();
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user, familyId);
  const tokenHash = sha256(refreshToken);
  const expiresAt = new Date(Date.now() + env.jwtRefreshExpiresDays * 24 * 60 * 60 * 1000);

  await query(
    `INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at, user_agent, ip_address)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      user.id,
      tokenHash,
      familyId,
      expiresAt.toISOString(),
      req.get('user-agent') || null,
      req.ip || null,
    ]
  );

  setAuthCookies(res, accessToken, refreshToken);
}

export const register = asyncHandler(async (req, res) => {
  const { email, password, full_name, role, organization_name, city } = req.body;

  const existing = await query('SELECT id FROM profiles WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const assignedRole = role === 'organizer' ? 'organizer' : 'attendee';

  const { rows } = await query(
    `INSERT INTO profiles (email, password_hash, full_name, role, status, organization_name, city)
     VALUES ($1, $2, $3, $4, 'active', $5, $6)
     RETURNING id, email, full_name, role, status, phone, avatar_url, bio, organization_name, city, email_verified, created_at`,
    [email, passwordHash, full_name, assignedRole, organization_name || null, city || null]
  );

  const user = rows[0];
  await issueSessionTokens(res, user, req);

  await createNotification({
    userId: user.id,
    type: 'welcome',
    title: 'Welcome to EventFlow!',
    message:
      assignedRole === 'organizer'
        ? 'Your organizer workspace is ready. Create your first event anytime.'
        : 'Explore curated live experiences and book digital QR tickets.',
    link: assignedRole === 'organizer' ? '/organizer' : '/events',
    email: user.email,
    emailSubject: 'Welcome to EventFlow',
    emailHtml: `<h2>Welcome to EventFlow, ${user.full_name}!</h2><p>Your account is active and ready.</p>`,
  });

  await recordAuditLog({
    actorId: user.id,
    action: 'user.register',
    entityType: 'profile',
    entityId: user.id,
    details: { role: assignedRole },
    ipAddress: req.ip,
  });

  res.status(201).json({
    success: true,
    message: 'Registration successful',
    data: { user: sanitizeUser(user) },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { rows } = await query('SELECT * FROM profiles WHERE email = $1', [email]);

  if (!rows.length) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const user = rows[0];
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  if (user.status === 'suspended') {
    throw new AppError('Your account has been suspended by an administrator', 403, 'ACCOUNT_SUSPENDED');
  }

  await issueSessionTokens(res, user, req);

  await recordAuditLog({
    actorId: user.id,
    action: 'user.login',
    entityType: 'profile',
    entityId: user.id,
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message: 'Logged in successfully',
    data: { user: sanitizeUser(user) },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!token) {
    clearAuthCookies(res);
    throw new AppError('Refresh token missing', 401, 'REFRESH_MISSING');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtRefreshSecret);
  } catch {
    clearAuthCookies(res);
    throw new AppError('Invalid or expired refresh token', 401, 'REFRESH_INVALID');
  }

  const presentedHash = sha256(token);

  const rotatedUser = await withTransaction(async (client) => {
    const { rows: tokenRows } = await client.query(
      'SELECT * FROM refresh_tokens WHERE token_hash = $1 FOR UPDATE',
      [presentedHash]
    );

    if (!tokenRows.length) {
      throw new AppError('Refresh token unrecognized', 401, 'REFRESH_INVALID');
    }

    const stored = tokenRows[0];

    // Reuse detection: if already revoked, revoke entire family immediately
    if (stored.revoked_at) {
      await client.query(
        'UPDATE refresh_tokens SET revoked_at = NOW() WHERE family_id = $1 AND revoked_at IS NULL',
        [stored.family_id]
      );
      throw new AppError('Refresh token reuse detected. Please log in again.', 401, 'TOKEN_REUSE');
    }

    if (new Date(stored.expires_at) < new Date()) {
      await client.query('UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = $1', [stored.id]);
      throw new AppError('Refresh token expired', 401, 'REFRESH_EXPIRED');
    }

    const { rows: userRows } = await client.query(
      `SELECT id, email, full_name, role, status, phone, avatar_url, bio, organization_name, city, email_verified, created_at
       FROM profiles WHERE id = $1`,
      [payload.sub]
    );

    if (!userRows.length || userRows[0].status === 'suspended') {
      throw new AppError('Account unavailable', 401, 'UNAUTHORIZED');
    }

    const user = userRows[0];
    const newAccessToken = signAccessToken(user);
    const newRefreshToken = signRefreshToken(user, stored.family_id);
    const newHash = sha256(newRefreshToken);
    const newExpires = new Date(Date.now() + env.jwtRefreshExpiresDays * 24 * 60 * 60 * 1000);

    await client.query(
      'UPDATE refresh_tokens SET revoked_at = NOW(), replaced_by_hash = $1 WHERE id = $2',
      [newHash, stored.id]
    );

    await client.query(
      `INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at, user_agent, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        user.id,
        newHash,
        stored.family_id,
        newExpires.toISOString(),
        req.get('user-agent') || null,
        req.ip || null,
      ]
    );

    return { user, newAccessToken, newRefreshToken };
  });

  setAuthCookies(res, rotatedUser.newAccessToken, rotatedUser.newRefreshToken);

  res.json({
    success: true,
    message: 'Session refreshed',
    data: { user: sanitizeUser(rotatedUser.user) },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (refreshToken) {
    const hash = sha256(refreshToken);
    await query(
      `UPDATE refresh_tokens SET revoked_at = NOW()
       WHERE token_hash = $1 OR family_id = (SELECT family_id FROM refresh_tokens WHERE token_hash = $1 LIMIT 1)`,
      [hash]
    );
  }
  clearAuthCookies(res);

  res.json({
    success: true,
    message: 'Logged out successfully',
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: { user: sanitizeUser(req.user) },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { full_name, phone, city, bio, organization_name, avatar_url } = req.body;
  const { rows } = await query(
    `UPDATE profiles
     SET full_name = COALESCE($1, full_name),
         phone = COALESCE($2, phone),
         city = COALESCE($3, city),
         bio = COALESCE($4, bio),
         organization_name = COALESCE($5, organization_name),
         avatar_url = COALESCE($6, avatar_url)
     WHERE id = $7
     RETURNING id, email, full_name, role, status, phone, avatar_url, bio, organization_name, city, email_verified, created_at`,
    [
      full_name ?? null,
      phone ?? null,
      city ?? null,
      bio ?? null,
      organization_name ?? null,
      avatar_url === '' ? null : (avatar_url ?? null),
      req.user.id,
    ]
  );

  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: { user: rows[0] },
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const { rows } = await query('SELECT id, email, full_name FROM profiles WHERE email = $1', [email]);

  // Always return generic success message to prevent user enumeration
  let devResetToken = undefined;
  if (rows.length) {
    const user = rows[0];
    const rawToken = generateRandomToken(24);
    const tokenHash = sha256(rawToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await query(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [user.id, tokenHash, expiresAt.toISOString()]
    );

    const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`;
    await sendEmail({
      to: user.email,
      subject: 'EventFlow Password Reset Request',
      html: `<p>Hi ${user.full_name},</p><p>Reset your password here: <a href="${resetUrl}">${resetUrl}</a>. This link expires in 1 hour.</p>`,
    });

    if (env.nodeEnv !== 'production') {
      devResetToken = rawToken;
    }
  }

  res.json({
    success: true,
    message: 'If an account exists for that email, a password reset link has been sent.',
    ...(devResetToken ? { devResetToken } : {}),
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const tokenHash = sha256(token);

  await withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT * FROM password_reset_tokens
       WHERE token_hash = $1 AND used_at IS NULL AND expires_at > NOW()
       FOR UPDATE`,
      [tokenHash]
    );

    if (!rows.length) {
      throw new AppError('Invalid or expired password reset token', 400, 'INVALID_RESET_TOKEN');
    }

    const resetRecord = rows[0];
    const newHash = await bcrypt.hash(password, 10);

    await client.query('UPDATE profiles SET password_hash = $1 WHERE id = $2', [
      newHash,
      resetRecord.user_id,
    ]);
    await client.query('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = $1', [
      resetRecord.id,
    ]);
    // Revoke all active refresh tokens upon password reset
    await client.query(
      'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL',
      [resetRecord.user_id]
    );
  });

  res.json({
    success: true,
    message: 'Password reset successful. You may now log in with your new password.',
  });
});

export const submitOrganizerApplication = asyncHandler(async (req, res) => {
  if (req.user.role === 'organizer' || req.user.role === 'admin') {
    throw new AppError('You already have organizer privileges', 400, 'ALREADY_ORGANIZER');
  }

  const { organization_name, website, description, experience } = req.body;

  const existing = await query(
    `SELECT id FROM organizer_applications WHERE user_id = $1 AND status = 'pending'`,
    [req.user.id]
  );
  if (existing.rows.length) {
    throw new AppError('You already have a pending organizer application', 409, 'APPLICATION_PENDING');
  }

  const { rows } = await query(
    `INSERT INTO organizer_applications (user_id, organization_name, website, description, experience)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [req.user.id, organization_name, website || null, description, experience || null]
  );

  res.status(201).json({
    success: true,
    message: 'Organizer application submitted for admin review',
    data: { application: rows[0] },
  });
});

export const getMyOrganizerApplication = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT * FROM organizer_applications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [req.user.id]
  );
  res.json({
    success: true,
    data: { application: rows[0] || null },
  });
});
