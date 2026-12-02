import crypto from 'crypto';
import { env } from '../config/env.js';

/**
 * Payment Provider Integration Interface (Sandbox + Extensible Live Provider)
 * Never trusts client-submitted "paid" booleans.
 * Generates server-signed payment intents and verifies confirmation tokens server-side.
 */
export function createPaymentIntent({ bookingId, amount, currency = 'USD', userId }) {
  const intentId = `pi_ef_${crypto.randomBytes(12).toString('hex')}`;
  const signature = crypto
    .createHmac('sha256', env.paymentWebhookSecret)
    .update(`${intentId}:${bookingId}:${Number(amount).toFixed(2)}:${currency}:${userId}`)
    .digest('hex');

  return {
    provider: env.paymentMode === 'sandbox' ? 'sandbox' : env.paymentMode,
    intentId,
    amount: Number(amount),
    currency,
    clientSecret: `${intentId}_secret_${signature}`,
    status: 'requires_confirmation',
  };
}

export function verifyPaymentConfirmation({
  intentId,
  bookingId,
  amount,
  currency = 'USD',
  userId,
  confirmationSignature,
  sandboxCardLast4,
}) {
  if (!intentId || !confirmationSignature) {
    return { verified: false, reason: 'Missing payment intent or server signature' };
  }

  // Sandbox deterministic decline simulation for testing failed payments (e.g. card ending in 0002)
  if (sandboxCardLast4 === '0002') {
    return { verified: false, reason: 'Sandbox payment declined by test card 0002' };
  }

  const expectedSig = crypto
    .createHmac('sha256', env.paymentWebhookSecret)
    .update(`${intentId}:${bookingId}:${Number(amount).toFixed(2)}:${currency}:${userId}`)
    .digest('hex');

  const expectedClientSecret = `${intentId}_secret_${expectedSig}`;
  const a = Buffer.from(String(confirmationSignature), 'utf8');
  const b = Buffer.from(expectedClientSecret, 'utf8');

  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { verified: false, reason: 'Invalid payment verification signature' };
  }

  return { verified: true, provider: 'sandbox', transactionId: intentId };
}
