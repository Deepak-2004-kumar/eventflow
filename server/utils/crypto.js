import crypto from 'crypto';
import { env } from '../config/env.js';

export function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

export function generateRandomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function generateBookingReference() {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `EF-${year}-${rand}`;
}

export function generateTicketCode() {
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `EF-TKT-${rand}`;
}

/**
 * Signs a ticket payload deterministically from (ticketCode, tokenHash) using server HMAC secret.
 * This ensures QR codes never expose sequential DB IDs and the DB stores only token_hash.
 */
export function signTicketPayload(ticketCode, tokenHash) {
  const mac = crypto
    .createHmac('sha256', env.qrSigningSecret)
    .update(`${ticketCode}:${tokenHash}`)
    .digest('hex')
    .slice(0, 32);
  return `EF1:${ticketCode}:${mac}`;
}

export function verifyTicketSignature(qrPayload, expectedTicketCode, tokenHash) {
  if (typeof qrPayload !== 'string') return false;
  const parts = qrPayload.trim().split(':');
  if (parts.length !== 3 || parts[0] !== 'EF1') return false;
  const [, code, providedMac] = parts;
  if (code !== expectedTicketCode) return false;

  const expectedPayload = signTicketPayload(expectedTicketCode, tokenHash);
  const expectedMac = expectedPayload.split(':')[2];
  const a = Buffer.from(providedMac, 'utf8');
  const b = Buffer.from(expectedMac, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function parseQrTicketCode(qrPayload) {
  if (typeof qrPayload !== 'string') return null;
  const trimmed = qrPayload.trim();
  if (trimmed.startsWith('EF1:')) {
    const parts = trimmed.split(':');
    if (parts.length === 3 && parts[1]) {
      return { isSigned: true, ticketCode: parts[1], raw: trimmed };
    }
    return null;
  }
  if (/^EF-TKT-[A-Z0-9]+$/i.test(trimmed)) {
    return { isSigned: false, ticketCode: trimmed.toUpperCase(), raw: trimmed };
  }
  return null;
}
