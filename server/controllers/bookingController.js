import QRCode from 'qrcode';
import { query, withTransaction } from '../config/db.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import {
  generateBookingReference,
  generateRandomToken,
  generateTicketCode,
  sha256,
  signTicketPayload,
} from '../utils/crypto.js';
import { createPaymentIntent, verifyPaymentConfirmation } from '../services/paymentService.js';
import { createNotification } from '../services/notificationService.js';
import { recordAuditLog } from '../services/auditService.js';

async function issueTicketsForBooking(client, booking, items) {
  const createdTickets = [];
  for (const item of items) {
    for (let i = 0; i < item.quantity; i++) {
      const ticketCode = generateTicketCode();
      const rawSecret = generateRandomToken(24);
      const tokenHash = sha256(rawSecret);

      const { rows } = await client.query(
        `INSERT INTO tickets (
           ticket_code, token_hash, booking_id, booking_item_id, event_id,
           ticket_type_id, user_id, holder_name, holder_email, status
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'valid')
         RETURNING *`,
        [
          ticketCode,
          tokenHash,
          booking.id,
          item.id,
          booking.event_id,
          item.ticket_type_id,
          booking.user_id,
          booking.attendee_name,
          booking.attendee_email,
        ]
      );
      const ticket = rows[0];
      createdTickets.push({
        ...ticket,
        qr_payload: signTicketPayload(ticket.ticket_code, ticket.token_hash),
      });
    }
  }
  return createdTickets;
}

export const createBooking = asyncHandler(async (req, res) => {
  const { event_id, items, attendee_name, attendee_email, notes, idempotency_key } = req.body;

  if (idempotency_key) {
    const existing = await query(
      `SELECT * FROM bookings WHERE idempotency_key = $1 AND user_id = $2`,
      [idempotency_key, req.user.id]
    );
    if (existing.rows.length) {
      const existingBooking = existing.rows[0];
      const paymentIntent =
        existingBooking.status === 'pending' && Number(existingBooking.total_amount) > 0
          ? createPaymentIntent({
              bookingId: existingBooking.id,
              amount: existingBooking.total_amount,
              currency: existingBooking.currency,
              userId: req.user.id,
            })
          : null;
      return res.status(200).json({
        success: true,
        message: 'Existing booking returned (idempotent)',
        data: { booking: existingBooking, paymentIntent },
      });
    }
  }

  // Merge duplicate ticket_type_ids in request
  const aggregatedMap = new Map();
  for (const item of items) {
    aggregatedMap.set(item.ticket_type_id, (aggregatedMap.get(item.ticket_type_id) || 0) + item.quantity);
  }
  const normalizedItems = Array.from(aggregatedMap.entries())
    .map(([ticket_type_id, quantity]) => ({ ticket_type_id, quantity }))
    .sort((a, b) => a.ticket_type_id.localeCompare(b.ticket_type_id));

  const result = await withTransaction(async (client) => {
    const { rows: eventRows } = await client.query(
      `SELECT * FROM events WHERE id = $1 FOR SHARE`,
      [event_id]
    );
    if (!eventRows.length) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    const event = eventRows[0];
    if (event.status !== 'published') {
      throw new AppError('Event is not open for booking', 400, 'EVENT_UNAVAILABLE');
    }
    if (new Date(event.end_time) <= new Date()) {
      throw new AppError('This event has already ended', 400, 'EVENT_ENDED');
    }

    // Lock ticket_types in consistent order to prevent deadlocks & overselling
    const typeIds = normalizedItems.map((i) => i.ticket_type_id);
    const { rows: ttRows } = await client.query(
      `SELECT * FROM ticket_types
       WHERE id = ANY($1::uuid[]) AND event_id = $2
       ORDER BY id ASC
       FOR UPDATE`,
      [typeIds, event_id]
    );

    if (ttRows.length !== normalizedItems.length) {
      throw new AppError('One or more selected ticket types are invalid for this event', 400, 'INVALID_TICKET_TYPE');
    }

    const ttById = new Map(ttRows.map((t) => [t.id, t]));
    let totalAmount = 0;

    for (const item of normalizedItems) {
      const tt = ttById.get(item.ticket_type_id);
      if (!tt.is_active) {
        throw new AppError(`Ticket "${tt.name}" is no longer available`, 400, 'TICKET_INACTIVE');
      }
      if (item.quantity > tt.max_per_order) {
        throw new AppError(
          `Maximum ${tt.max_per_order} tickets allowed per order for "${tt.name}"`,
          400,
          'MAX_PER_ORDER_EXCEEDED'
        );
      }
      const available = tt.quantity_total - tt.quantity_sold;
      if (item.quantity > available) {
        throw new AppError(
          `Only ${available} "${tt.name}" ticket(s) remaining`,
          409,
          'INSUFFICIENT_TICKETS'
        );
      }
      totalAmount += Number(tt.price) * item.quantity;
    }

    totalAmount = Math.round(totalAmount * 100) / 100;
    const isFree = totalAmount === 0;
    const bookingRef = generateBookingReference();

    const { rows: bookingRows } = await client.query(
      `INSERT INTO bookings (
         booking_reference, user_id, event_id, idempotency_key,
         status, payment_status, payment_provider, total_amount, currency,
         attendee_name, attendee_email, notes, confirmed_at
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'USD',$9,$10,$11,$12)
       RETURNING *`,
      [
        bookingRef,
        req.user.id,
        event_id,
        idempotency_key || null,
        isFree ? 'confirmed' : 'pending',
        isFree ? 'free' : 'unpaid',
        isFree ? 'free' : 'sandbox',
        totalAmount,
        attendee_name,
        attendee_email,
        notes || null,
        isFree ? new Date().toISOString() : null,
      ]
    );
    const booking = bookingRows[0];

    const createdItems = [];
    for (const item of normalizedItems) {
      const tt = ttById.get(item.ticket_type_id);
      const unitPrice = Number(tt.price);
      const subtotal = Math.round(unitPrice * item.quantity * 100) / 100;

      // Reserve inventory atomically
      const { rowCount } = await client.query(
        `UPDATE ticket_types
         SET quantity_sold = quantity_sold + $1
         WHERE id = $2 AND (quantity_total - quantity_sold) >= $1`,
        [item.quantity, tt.id]
      );
      if (rowCount === 0) {
        throw new AppError(`Insufficient inventory for "${tt.name}"`, 409, 'INSUFFICIENT_TICKETS');
      }

      const { rows: biRows } = await client.query(
        `INSERT INTO booking_items (booking_id, ticket_type_id, quantity, unit_price, subtotal)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [booking.id, tt.id, item.quantity, unitPrice, subtotal]
      );
      createdItems.push(biRows[0]);
    }

    let tickets = [];
    let paymentIntent = null;

    if (isFree) {
      tickets = await issueTicketsForBooking(client, booking, createdItems);
    } else {
      paymentIntent = createPaymentIntent({
        bookingId: booking.id,
        amount: totalAmount,
        currency: booking.currency,
        userId: req.user.id,
      });
      await client.query(
        `UPDATE bookings SET payment_intent_id = $1 WHERE id = $2`,
        [paymentIntent.intentId, booking.id]
      );
      booking.payment_intent_id = paymentIntent.intentId;
    }

    await recordAuditLog({
      actorId: req.user.id,
      action: 'booking.create',
      entityType: 'booking',
      entityId: booking.id,
      details: { booking_reference: booking.booking_reference, total_amount: totalAmount, isFree },
      ipAddress: req.ip,
      client,
    });

    return { booking, items: createdItems, tickets, paymentIntent, event };
  });

  if (result.booking.status === 'confirmed') {
    await createNotification({
      userId: req.user.id,
      type: 'booking_confirmed',
      title: `Booking Confirmed: ${result.event.title}`,
      message: `Reference ${result.booking.booking_reference} confirmed with ${result.tickets.length} digital QR ticket(s).`,
      link: '/dashboard/tickets',
      email: result.booking.attendee_email,
      emailSubject: `Your EventFlow Tickets - ${result.event.title}`,
      emailHtml: `<h2>Booking Confirmed!</h2><p>Reference: <strong>${result.booking.booking_reference}</strong></p><p>Event: ${result.event.title}</p><p>Tickets issued: ${result.tickets.length}</p>`,
    });

    await createNotification({
      userId: result.event.organizer_id,
      type: 'new_booking',
      title: `New Booking for ${result.event.title}`,
      message: `${result.booking.attendee_name} booked ${result.tickets.length} ticket(s) (${result.booking.booking_reference}).`,
      link: '/organizer/attendees',
    });
  }

  res.status(201).json({
    success: true,
    message:
      result.booking.status === 'confirmed'
        ? 'Booking confirmed and tickets issued!'
        : 'Tickets reserved. Complete payment to issue your QR tickets.',
    data: {
      booking: result.booking,
      items: result.items,
      tickets: result.tickets,
      paymentIntent: result.paymentIntent,
    },
  });
});

export const confirmBookingPayment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { payment_intent_id, client_secret, card_last4 } = req.body;

  const result = await withTransaction(async (client) => {
    const { rows: bookingRows } = await client.query(
      `SELECT * FROM bookings WHERE id = $1 FOR UPDATE`,
      [id]
    );
    if (!bookingRows.length) {
      throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
    }

    const booking = bookingRows[0];
    if (booking.user_id !== req.user.id && req.user.role !== 'admin') {
      throw new AppError('Not authorized to confirm this booking', 403, 'FORBIDDEN');
    }

    if (booking.status === 'confirmed') {
      const { rows: existingTickets } = await client.query(
        'SELECT * FROM tickets WHERE booking_id = $1',
        [booking.id]
      );
      return { booking, tickets: existingTickets, event: null, alreadyConfirmed: true };
    }

    if (booking.status !== 'pending') {
      throw new AppError(`Cannot confirm booking in status "${booking.status}"`, 400, 'INVALID_BOOKING_STATE');
    }

    if (booking.payment_intent_id && booking.payment_intent_id !== payment_intent_id) {
      throw new AppError('Payment intent mismatch', 400, 'PAYMENT_MISMATCH');
    }

    const verification = verifyPaymentConfirmation({
      intentId: payment_intent_id,
      bookingId: booking.id,
      amount: booking.total_amount,
      currency: booking.currency,
      userId: booking.user_id,
      confirmationSignature: client_secret,
      sandboxCardLast4: card_last4,
    });

    if (!verification.verified) {
      await client.query(`UPDATE bookings SET payment_status = 'failed' WHERE id = $1`, [booking.id]);
      throw new AppError(verification.reason || 'Payment verification failed', 402, 'PAYMENT_FAILED');
    }

    const { rows: updatedRows } = await client.query(
      `UPDATE bookings
       SET status = 'confirmed',
           payment_status = 'paid',
           payment_provider = $1,
           payment_intent_id = $2,
           confirmed_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [verification.provider, payment_intent_id, booking.id]
    );

    const updatedBooking = updatedRows[0];
    const { rows: items } = await client.query(
      'SELECT * FROM booking_items WHERE booking_id = $1',
      [booking.id]
    );
    const tickets = await issueTicketsForBooking(client, updatedBooking, items);

    const { rows: eventRows } = await client.query('SELECT * FROM events WHERE id = $1', [
      booking.event_id,
    ]);

    await recordAuditLog({
      actorId: req.user.id,
      action: 'booking.payment_confirmed',
      entityType: 'booking',
      entityId: booking.id,
      details: { amount: booking.total_amount, intent_id: payment_intent_id },
      ipAddress: req.ip,
      client,
    });

    return { booking: updatedBooking, tickets, event: eventRows[0], alreadyConfirmed: false };
  });

  if (!result.alreadyConfirmed && result.event) {
    await createNotification({
      userId: req.user.id,
      type: 'booking_confirmed',
      title: `Payment Confirmed: ${result.event.title}`,
      message: `Booking ${result.booking.booking_reference} paid ($${Number(result.booking.total_amount).toFixed(2)}). ${result.tickets.length} QR ticket(s) generated.`,
      link: '/dashboard/tickets',
      email: result.booking.attendee_email,
      emailSubject: `Booking Confirmed & Digital Tickets - ${result.event.title}`,
      emailHtml: `<h2>Payment Confirmed!</h2><p>Reference: <strong>${result.booking.booking_reference}</strong></p><p>Amount: $${Number(result.booking.total_amount).toFixed(2)}</p><p>Tickets: ${result.tickets.length}</p>`,
    });

    await createNotification({
      userId: result.event.organizer_id,
      type: 'new_booking',
      title: `New Paid Booking: ${result.event.title}`,
      message: `${result.booking.attendee_name} purchased ${result.tickets.length} ticket(s) ($${Number(result.booking.total_amount).toFixed(2)}).`,
      link: '/organizer/attendees',
    });
  }

  res.json({
    success: true,
    message: 'Payment verified and tickets generated',
    data: {
      booking: result.booking,
      tickets: result.tickets,
    },
  });
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const { rows: bookings } = await query(
    `SELECT
       b.*,
       e.title AS event_title,
       e.slug AS event_slug,
       e.banner_url AS event_banner,
       e.venue AS event_venue,
       e.city AS event_city,
       e.start_time AS event_start_time,
       e.end_time AS event_end_time,
       e.status AS event_status,
       e.cancellation_policy,
       COALESCE((SELECT SUM(bi.quantity) FROM booking_items bi WHERE bi.booking_id = b.id), 0)::int AS ticket_count
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.user_id = $1
     ORDER BY b.created_at DESC`,
    [req.user.id]
  );

  res.json({
    success: true,
    data: { bookings },
  });
});

export const getBookingById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rows } = await query(
    `SELECT b.*, e.title AS event_title, e.organizer_id, e.venue, e.city, e.start_time, e.end_time, e.banner_url
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.id = $1`,
    [id]
  );

  if (!rows.length) {
    throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
  }

  const booking = rows[0];
  const canAccess =
    booking.user_id === req.user.id ||
    booking.organizer_id === req.user.id ||
    req.user.role === 'admin';

  if (!canAccess) {
    throw new AppError('Access denied', 403, 'FORBIDDEN');
  }

  const [itemsRes, ticketsRes] = await Promise.all([
    query(
      `SELECT bi.*, tt.name AS ticket_type_name
       FROM booking_items bi
       JOIN ticket_types tt ON tt.id = bi.ticket_type_id
       WHERE bi.booking_id = $1`,
      [id]
    ),
    query(
      `SELECT t.*, tt.name AS ticket_type_name
       FROM tickets t
       JOIN ticket_types tt ON tt.id = t.ticket_type_id
       WHERE t.booking_id = $1`,
      [id]
    ),
  ]);

  const ticketsWithQr = await Promise.all(
    ticketsRes.rows.map(async (t) => {
      const payload = signTicketPayload(t.ticket_code, t.token_hash);
      const qrDataUrl = await QRCode.toDataURL(payload, { width: 240, margin: 1 });
      return { ...t, qr_payload: payload, qr_data_url: qrDataUrl };
    })
  );

  res.json({
    success: true,
    data: {
      booking,
      items: itemsRes.rows,
      tickets: ticketsWithQr,
    },
  });
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT b.*, e.title AS event_title, e.start_time AS event_start_time, e.organizer_id
       FROM bookings b
       JOIN events e ON e.id = b.event_id
       WHERE b.id = $1
       FOR UPDATE`,
      [id]
    );

    if (!rows.length) {
      throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
    }

    const booking = rows[0];
    if (booking.user_id !== req.user.id && req.user.role !== 'admin') {
      throw new AppError('You can only cancel your own bookings', 403, 'FORBIDDEN');
    }

    if (booking.status === 'cancelled' || booking.status === 'refunded') {
      throw new AppError('Booking is already cancelled', 400, 'ALREADY_CANCELLED');
    }

    // Prevent cancelling if any ticket is already checked in
    const { rows: checkedIn } = await client.query(
      `SELECT id FROM tickets WHERE booking_id = $1 AND status = 'checked_in'`,
      [id]
    );
    if (checkedIn.length > 0) {
      throw new AppError('Cannot cancel a booking after tickets have been checked in', 400, 'ALREADY_CHECKED_IN');
    }

    const { rows: items } = await client.query(
      'SELECT * FROM booking_items WHERE booking_id = $1',
      [id]
    );

    for (const item of items) {
      await client.query(
        `UPDATE ticket_types
         SET quantity_sold = GREATEST(0, quantity_sold - $1)
         WHERE id = $2`,
        [item.quantity, item.ticket_type_id]
      );
    }

    await client.query(
      `UPDATE tickets SET status = 'cancelled' WHERE booking_id = $1`,
      [id]
    );

    const nextPaymentStatus = booking.payment_status === 'paid' ? 'refunded' : booking.payment_status;
    const { rows: updated } = await client.query(
      `UPDATE bookings
       SET status = 'cancelled',
           payment_status = $1,
           cancelled_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [nextPaymentStatus, id]
    );

    await recordAuditLog({
      actorId: req.user.id,
      action: 'booking.cancel',
      entityType: 'booking',
      entityId: id,
      details: { booking_reference: booking.booking_reference },
      ipAddress: req.ip,
      client,
    });

    return { booking: updated[0], meta: booking };
  });

  await createNotification({
    userId: result.meta.user_id,
    type: 'booking_cancelled',
    title: `Booking Cancelled: ${result.meta.event_title}`,
    message: `Booking ${result.meta.booking_reference} has been cancelled and tickets invalidated.`,
    link: '/dashboard/bookings',
    email: result.meta.attendee_email,
    emailSubject: `Booking Cancelled - ${result.meta.event_title}`,
    emailHtml: `<p>Your booking <strong>${result.meta.booking_reference}</strong> for ${result.meta.event_title} has been cancelled.</p>`,
  });

  res.json({
    success: true,
    message: 'Booking cancelled and ticket inventory restored',
    data: { booking: result.booking },
  });
});
