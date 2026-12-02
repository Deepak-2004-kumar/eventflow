import QRCode from 'qrcode';
import { query } from '../config/db.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { signTicketPayload } from '../utils/crypto.js';

export const getMyTickets = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT
       t.*,
       tt.name AS ticket_type_name,
       tt.price AS ticket_price,
       b.booking_reference,
       e.title AS event_title,
       e.slug AS event_slug,
       e.banner_url AS event_banner,
       e.venue AS event_venue,
       e.address AS event_address,
       e.city AS event_city,
       e.start_time AS event_start_time,
       e.end_time AS event_end_time,
       e.status AS event_status
     FROM tickets t
     JOIN ticket_types tt ON tt.id = t.ticket_type_id
     JOIN bookings b ON b.id = t.booking_id
     JOIN events e ON e.id = t.event_id
     WHERE t.user_id = $1
     ORDER BY e.start_time ASC, t.created_at DESC`,
    [req.user.id]
  );

  const tickets = await Promise.all(
    rows.map(async (t) => {
      const qrPayload = signTicketPayload(t.ticket_code, t.token_hash);
      const qrDataUrl = await QRCode.toDataURL(qrPayload, {
        width: 260,
        margin: 1,
        color: { dark: '#1e1b4b', light: '#ffffff' },
      });
      return {
        ...t,
        qr_payload: qrPayload,
        qr_data_url: qrDataUrl,
      };
    })
  );

  res.json({
    success: true,
    data: { tickets },
  });
});

export const getTicketById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rows } = await query(
    `SELECT
       t.*,
       tt.name AS ticket_type_name,
       tt.price AS ticket_price,
       b.booking_reference,
       e.title AS event_title,
       e.organizer_id,
       e.venue AS event_venue,
       e.city AS event_city,
       e.start_time AS event_start_time,
       e.end_time AS event_end_time,
       e.banner_url AS event_banner
     FROM tickets t
     JOIN ticket_types tt ON tt.id = t.ticket_type_id
     JOIN bookings b ON b.id = t.booking_id
     JOIN events e ON e.id = t.event_id
     WHERE t.id = $1`,
    [id]
  );

  if (!rows.length) {
    throw new AppError('Ticket not found', 404, 'TICKET_NOT_FOUND');
  }

  const ticket = rows[0];
  const allowed =
    ticket.user_id === req.user.id ||
    ticket.organizer_id === req.user.id ||
    req.user.role === 'admin';

  if (!allowed) {
    throw new AppError('Access denied', 403, 'FORBIDDEN');
  }

  const qrPayload = signTicketPayload(ticket.ticket_code, ticket.token_hash);
  const qrDataUrl = await QRCode.toDataURL(qrPayload, { width: 300, margin: 1 });

  res.json({
    success: true,
    data: {
      ticket: {
        ...ticket,
        qr_payload: qrPayload,
        qr_data_url: qrDataUrl,
      },
    },
  });
});

export const getTicketQr = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rows } = await query(
    `SELECT t.*, e.organizer_id, e.title AS event_title
     FROM tickets t
     JOIN events e ON e.id = t.event_id
     WHERE t.id = $1`,
    [id]
  );

  if (!rows.length) {
    throw new AppError('Ticket not found', 404, 'TICKET_NOT_FOUND');
  }

  const ticket = rows[0];
  if (ticket.user_id !== req.user.id && req.user.role !== 'admin') {
    throw new AppError('Only the ticket owner can access this QR code', 403, 'FORBIDDEN');
  }

  const qrPayload = signTicketPayload(ticket.ticket_code, ticket.token_hash);
  const qrDataUrl = await QRCode.toDataURL(qrPayload, {
    width: 320,
    margin: 2,
    color: { dark: '#0f172a', light: '#ffffff' },
  });

  res.json({
    success: true,
    data: {
      ticket_id: ticket.id,
      ticket_code: ticket.ticket_code,
      status: ticket.status,
      qr_payload: qrPayload,
      qr_data_url: qrDataUrl,
    },
  });
});
