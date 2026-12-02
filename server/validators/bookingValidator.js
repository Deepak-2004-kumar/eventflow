import { z } from 'zod';

export const createBookingSchema = z.object({
  event_id: z.string().uuid('Valid event ID is required'),
  items: z
    .array(
      z.object({
        ticket_type_id: z.string().uuid('Valid ticket type ID is required'),
        quantity: z.coerce.number().int().min(1).max(20),
      })
    )
    .min(1, 'Select at least one ticket'),
  attendee_name: z.string().trim().min(2, 'Attendee name is required').max(120),
  attendee_email: z.string().trim().email('Valid attendee email is required'),
  notes: z.string().trim().max(400).optional().nullable(),
  idempotency_key: z.string().trim().min(8).max(128).optional(),
});

export const confirmPaymentSchema = z.object({
  payment_intent_id: z.string().min(6),
  client_secret: z.string().min(12),
  card_last4: z.string().trim().max(4).optional(),
});

export const checkInSchema = z.object({
  qr_payload: z.string().trim().min(4, 'QR code payload or ticket code is required'),
  event_id: z.string().uuid().optional(),
  scan_method: z.enum(['qr_camera', 'manual_code']).optional().default('qr_camera'),
  gate: z.string().trim().max(80).optional().default('Main Entrance'),
});
