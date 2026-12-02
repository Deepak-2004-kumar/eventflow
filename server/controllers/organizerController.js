import { query, withTransaction } from '../config/db.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { parseQrTicketCode, verifyTicketSignature } from '../utils/crypto.js';
import { recordAuditLog } from '../services/auditService.js';

export const getOrganizerDashboard = asyncHandler(async (req, res) => {
  const organizerId = req.user.id;

  const [kpiRes, recentBookingsRes, upcomingEventsRes] = await Promise.all([
    query(
      `SELECT
         COUNT(DISTINCT e.id)::int AS total_events,
         COUNT(DISTINCT e.id) FILTER (WHERE e.status = 'published')::int AS published_events,
         COUNT(DISTINCT b.id) FILTER (WHERE b.status = 'confirmed')::int AS total_bookings,
         COALESCE(SUM(DISTINCT_TT.quantity_sold), 0)::int AS tickets_sold,
         COALESCE(SUM(DISTINCT_TT.quantity_total - DISTINCT_TT.quantity_sold), 0)::int AS available_tickets,
         COALESCE((
           SELECT COUNT(*)::int FROM tickets t
           JOIN events ev ON ev.id = t.event_id
           WHERE ev.organizer_id = $1 AND t.status = 'checked_in'
         ), 0) AS attendance_count,
         COALESCE((
           SELECT COUNT(*)::int FROM tickets t
           JOIN events ev ON ev.id = t.event_id
           WHERE ev.organizer_id = $1 AND t.status IN ('valid', 'checked_in')
         ), 0) AS valid_tickets_total,
         COALESCE((
           SELECT SUM(b2.total_amount)::float FROM bookings b2
           JOIN events ev2 ON ev2.id = b2.event_id
           WHERE ev2.organizer_id = $1 AND b2.status = 'confirmed'
         ), 0) AS total_revenue
       FROM events e
       LEFT JOIN bookings b ON b.event_id = e.id
       LEFT JOIN (
         SELECT event_id, SUM(quantity_sold)::int AS quantity_sold, SUM(quantity_total)::int AS quantity_total
         FROM ticket_types
         GROUP BY event_id
       ) DISTINCT_TT ON DISTINCT_TT.event_id = e.id
       WHERE e.organizer_id = $1`,
      [organizerId]
    ),
    query(
      `SELECT b.id, b.booking_reference, b.attendee_name, b.attendee_email, b.total_amount,
              b.status, b.payment_status, b.created_at, e.title AS event_title,
              COALESCE((SELECT SUM(bi.quantity) FROM booking_items bi WHERE bi.booking_id = b.id), 0)::int AS ticket_count
       FROM bookings b
       JOIN events e ON e.id = b.event_id
       WHERE e.organizer_id = $1
       ORDER BY b.created_at DESC
       LIMIT 8`,
      [organizerId]
    ),
    query(
      `SELECT e.id, e.title, e.start_time, e.venue, e.city, e.status,
              COALESCE((SELECT SUM(tt.quantity_sold) FROM ticket_types tt WHERE tt.event_id = e.id), 0)::int AS tickets_sold,
              COALESCE((SELECT SUM(tt.quantity_total) FROM ticket_types tt WHERE tt.event_id = e.id), 0)::int AS total_capacity
       FROM events e
       WHERE e.organizer_id = $1
       ORDER BY e.start_time DESC
       LIMIT 5`,
      [organizerId]
    ),
  ]);

  const kpis = kpiRes.rows[0] || {
    total_events: 0,
    published_events: 0,
    total_bookings: 0,
    tickets_sold: 0,
    available_tickets: 0,
    attendance_count: 0,
    valid_tickets_total: 0,
    total_revenue: 0,
  };

  // Fix aggregate duplication if multiple bookings caused SUM(DISTINCT_TT) multiplication
  const ticketTotalsRes = await query(
    `SELECT
       COALESCE(SUM(tt.quantity_sold), 0)::int AS tickets_sold,
       COALESCE(SUM(tt.quantity_total - tt.quantity_sold), 0)::int AS available_tickets
     FROM ticket_types tt
     JOIN events e ON e.id = tt.event_id
     WHERE e.organizer_id = $1`,
    [organizerId]
  );

  const ticketsSold = ticketTotalsRes.rows[0]?.tickets_sold || 0;
  const availableTickets = ticketTotalsRes.rows[0]?.available_tickets || 0;
  const checkInPct =
    kpis.valid_tickets_total > 0
      ? Math.round((kpis.attendance_count / kpis.valid_tickets_total) * 1000) / 10
      : 0;

  res.json({
    success: true,
    data: {
      kpis: {
        total_events: kpis.total_events,
        published_events: kpis.published_events,
        total_bookings: kpis.total_bookings,
        tickets_sold: ticketsSold,
        available_tickets: availableTickets,
        attendance_count: kpis.attendance_count,
        check_in_percentage: checkInPct,
        total_revenue: Number(kpis.total_revenue || 0),
      },
      recentBookings: recentBookingsRes.rows,
      eventsOverview: upcomingEventsRes.rows,
    },
  });
});

export const getOrganizerEvents = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT
       e.*,
       c.name AS category_name,
       c.color AS category_color,
       COALESCE((SELECT SUM(tt.quantity_sold) FROM ticket_types tt WHERE tt.event_id = e.id), 0)::int AS tickets_sold,
       COALESCE((SELECT SUM(tt.quantity_total) FROM ticket_types tt WHERE tt.event_id = e.id), 0)::int AS total_capacity,
       COALESCE((SELECT SUM(b.total_amount) FROM bookings b WHERE b.event_id = e.id AND b.status = 'confirmed'), 0)::float AS revenue,
       COALESCE((SELECT COUNT(*) FROM tickets t WHERE t.event_id = e.id AND t.status = 'checked_in'), 0)::int AS checked_in_count
     FROM events e
     LEFT JOIN categories c ON c.id = e.category_id
     WHERE e.organizer_id = $1
     ORDER BY e.created_at DESC`,
    [req.user.id]
  );

  const eventIds = rows.map((r) => r.id);
  let ticketTypesByEvent = new Map();
  if (eventIds.length) {
    const ttRes = await query(
      `SELECT * FROM ticket_types WHERE event_id = ANY($1::uuid[]) ORDER BY price ASC`,
      [eventIds]
    );
    for (const tt of ttRes.rows) {
      if (!ticketTypesByEvent.has(tt.event_id)) ticketTypesByEvent.set(tt.event_id, []);
      ticketTypesByEvent.get(tt.event_id).push(tt);
    }
  }

  res.json({
    success: true,
    data: {
      events: rows.map((e) => ({
        ...e,
        ticket_types: ticketTypesByEvent.get(e.id) || [],
      })),
    },
  });
});

export const toggleOrganizerEventStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const { rows } = await query('SELECT * FROM events WHERE id = $1', [id]);
  if (!rows.length) throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');

  const event = rows[0];
  if (event.organizer_id !== req.user.id && req.user.role !== 'admin') {
    throw new AppError('Forbidden', 403, 'FORBIDDEN');
  }

  const allowed = ['draft', 'pending_approval', 'published', 'cancelled'];
  if (!allowed.includes(status)) {
    throw new AppError('Invalid event status', 400, 'VALIDATION_ERROR');
  }

  let nextStatus = status;
  if (status === 'published' && !event.approved_at && req.user.role !== 'admin') {
    nextStatus = 'pending_approval';
  }

  const { rows: updated } = await query(
    `UPDATE events SET status = $1 WHERE id = $2 RETURNING *`,
    [nextStatus, id]
  );

  await recordAuditLog({
    actorId: req.user.id,
    action: 'event.status_change',
    entityType: 'event',
    entityId: id,
    details: { from: event.status, to: nextStatus },
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message:
      nextStatus === 'pending_approval' && status === 'published'
        ? 'Event submitted for admin approval before publishing'
        : `Event status updated to ${nextStatus}`,
    data: { event: updated[0] },
  });
});

export const getOrganizerAnalytics = asyncHandler(async (req, res) => {
  const organizerId = req.user.id;

  const [monthlyRes, popularEventsRes, categoryRes, attendanceRes] = await Promise.all([
    query(
      `SELECT
         TO_CHAR(DATE_TRUNC('month', b.created_at), 'Mon YYYY') AS month,
         DATE_TRUNC('month', b.created_at) AS month_sort,
         COUNT(DISTINCT b.id)::int AS bookings,
         COALESCE(SUM(bi.quantity), 0)::int AS tickets_sold,
         COALESCE(SUM(b.total_amount), 0)::float AS revenue
       FROM bookings b
       JOIN events e ON e.id = b.event_id
       LEFT JOIN booking_items bi ON bi.booking_id = b.id
       WHERE e.organizer_id = $1 AND b.status = 'confirmed'
       GROUP BY DATE_TRUNC('month', b.created_at)
       ORDER BY month_sort ASC
       LIMIT 12`,
      [organizerId]
    ),
    query(
      `SELECT
         e.id,
         e.title,
         COALESCE(SUM(tt.quantity_sold), 0)::int AS tickets_sold,
         COALESCE(SUM(tt.quantity_total), 0)::int AS capacity,
         COALESCE((SELECT SUM(b.total_amount) FROM bookings b WHERE b.event_id = e.id AND b.status = 'confirmed'), 0)::float AS revenue,
         COALESCE((SELECT COUNT(*) FROM tickets t WHERE t.event_id = e.id AND t.status = 'checked_in'), 0)::int AS checked_in
       FROM events e
       LEFT JOIN ticket_types tt ON tt.event_id = e.id
       WHERE e.organizer_id = $1
       GROUP BY e.id, e.title
       ORDER BY tickets_sold DESC
       LIMIT 8`,
      [organizerId]
    ),
    query(
      `SELECT
         COALESCE(c.name, 'Uncategorized') AS name,
         COALESCE(c.color, '#6366f1') AS color,
         COUNT(DISTINCT e.id)::int AS events_count,
         COALESCE(SUM(tt.quantity_sold), 0)::int AS tickets_sold
       FROM events e
       LEFT JOIN categories c ON c.id = e.category_id
       LEFT JOIN ticket_types tt ON tt.event_id = e.id
       WHERE e.organizer_id = $1
       GROUP BY c.name, c.color`,
      [organizerId]
    ),
    query(
      `SELECT
         COUNT(*) FILTER (WHERE t.status = 'checked_in')::int AS checked_in,
         COUNT(*) FILTER (WHERE t.status = 'valid')::int AS pending_check_in,
         COUNT(*) FILTER (WHERE t.status = 'cancelled')::int AS cancelled
       FROM tickets t
       JOIN events e ON e.id = t.event_id
       WHERE e.organizer_id = $1`,
      [organizerId]
    ),
  ]);

  res.json({
    success: true,
    data: {
      monthlyTrends: monthlyRes.rows,
      popularEvents: popularEventsRes.rows,
      categoryDistribution: categoryRes.rows,
      attendanceBreakdown: attendanceRes.rows[0] || {
        checked_in: 0,
        pending_check_in: 0,
        cancelled: 0,
      },
    },
  });
});

export const getOrganizerAttendees = asyncHandler(async (req, res) => {
  const { eventId, search, status } = req.query;
  const conditions = ['e.organizer_id = $1'];
  const params = [req.user.id];

  if (eventId) {
    params.push(eventId);
    conditions.push(`t.event_id = $${params.length}`);
  }
  if (status) {
    params.push(status);
    conditions.push(`t.status = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    const idx = params.length;
    conditions.push(
      `(t.holder_name ILIKE $${idx} OR t.holder_email ILIKE $${idx} OR t.ticket_code ILIKE $${idx} OR b.booking_reference ILIKE $${idx})`
    );
  }

  const { rows } = await query(
    `SELECT
       t.id AS ticket_id,
       t.ticket_code,
       t.holder_name,
       t.holder_email,
       t.status AS ticket_status,
       t.checked_in_at,
       t.created_at,
       tt.name AS ticket_type_name,
       tt.price AS ticket_price,
       b.booking_reference,
       b.status AS booking_status,
       e.id AS event_id,
       e.title AS event_title
     FROM tickets t
     JOIN events e ON e.id = t.event_id
     JOIN ticket_types tt ON tt.id = t.ticket_type_id
     JOIN bookings b ON b.id = t.booking_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY t.created_at DESC
     LIMIT 200`,
    params
  );

  res.json({
    success: true,
    data: { attendees: rows },
  });
});

export const checkInTicket = asyncHandler(async (req, res) => {
  const { qr_payload, event_id, scan_method, gate } = req.body;

  const parsed = parseQrTicketCode(qr_payload);
  if (!parsed) {
    throw new AppError('Invalid QR code or ticket code format', 400, 'INVALID_QR_FORMAT');
  }

  if (scan_method === 'qr_camera' && !parsed.isSigned) {
    throw new AppError('Unsigned ticket QR code rejected', 400, 'INVALID_QR_SIGNATURE');
  }

  const checkInResult = await withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT
         t.*,
         e.title AS event_title,
         e.organizer_id,
         e.status AS event_status,
         tt.name AS ticket_type_name,
         b.booking_reference,
         b.status AS booking_status
       FROM tickets t
       JOIN events e ON e.id = t.event_id
       JOIN ticket_types tt ON tt.id = t.ticket_type_id
       JOIN bookings b ON b.id = t.booking_id
       WHERE t.ticket_code = $1
       FOR UPDATE OF t`,
      [parsed.ticketCode]
    );

    if (!rows.length) {
      throw new AppError('Ticket not found', 404, 'TICKET_NOT_FOUND');
    }

    const ticket = rows[0];

    if (ticket.organizer_id !== req.user.id && req.user.role !== 'admin') {
      throw new AppError(
        'You are not authorized to check in tickets for this event',
        403,
        'EVENT_OWNERSHIP_MISMATCH'
      );
    }

    if (event_id && ticket.event_id !== event_id) {
      throw new AppError(
        `Ticket belongs to "${ticket.event_title}", not the selected event`,
        400,
        'WRONG_EVENT_TICKET'
      );
    }

    if (parsed.isSigned && !verifyTicketSignature(parsed.raw, ticket.ticket_code, ticket.token_hash)) {
      throw new AppError('Ticket cryptographic signature verification failed', 400, 'INVALID_QR_SIGNATURE');
    }

    if (ticket.event_status === 'cancelled') {
      throw new AppError('This event has been cancelled', 400, 'EVENT_CANCELLED');
    }

    if (ticket.booking_status !== 'confirmed' || ticket.status === 'cancelled') {
      throw new AppError('This ticket has been cancelled or is not confirmed', 400, 'TICKET_CANCELLED');
    }

    if (ticket.status === 'checked_in') {
      throw new AppError(
        `Ticket ${ticket.ticket_code} was already checked in at ${new Date(ticket.checked_in_at).toLocaleString()}`,
        409,
        'DUPLICATE_CHECK_IN',
        { checked_in_at: ticket.checked_in_at, holder_name: ticket.holder_name }
      );
    }

    // Atomic conditional update to prevent race-condition duplicate check-ins
    const { rows: updatedTicket } = await client.query(
      `UPDATE tickets
       SET status = 'checked_in', checked_in_at = NOW()
       WHERE id = $1 AND status = 'valid'
       RETURNING *`,
      [ticket.id]
    );

    if (!updatedTicket.length) {
      throw new AppError('Ticket already checked in', 409, 'DUPLICATE_CHECK_IN');
    }

    const { rows: checkInRows } = await client.query(
      `INSERT INTO check_ins (ticket_id, event_id, scanned_by, scan_method, gate)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [ticket.id, ticket.event_id, req.user.id, scan_method, gate]
    );

    await recordAuditLog({
      actorId: req.user.id,
      action: 'ticket.check_in',
      entityType: 'ticket',
      entityId: ticket.id,
      details: { ticket_code: ticket.ticket_code, event_id: ticket.event_id, scan_method, gate },
      ipAddress: req.ip,
      client,
    });

    return {
      ticket: updatedTicket[0],
      checkIn: checkInRows[0],
      meta: {
        event_title: ticket.event_title,
        ticket_type_name: ticket.ticket_type_name,
        booking_reference: ticket.booking_reference,
      },
    };
  });

  res.json({
    success: true,
    message: `Checked in ${checkInResult.ticket.holder_name} (${checkInResult.meta.ticket_type_name})`,
    data: checkInResult,
  });
});
