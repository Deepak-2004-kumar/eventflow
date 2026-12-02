import { query, withTransaction } from '../config/db.js';
import { uploadBannerImage } from '../config/supabase.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { slugify } from '../utils/slug.js';
import { recordAuditLog } from '../services/auditService.js';
import { createNotification } from '../services/notificationService.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const getCategories = asyncHandler(async (_req, res) => {
  const { rows } = await query(
    `SELECT c.*,
       COUNT(e.id) FILTER (WHERE e.status = 'published')::int AS event_count
     FROM categories c
     LEFT JOIN events e ON e.category_id = c.id
     WHERE c.is_active = TRUE
     GROUP BY c.id
     ORDER BY c.name ASC`
  );

  res.json({
    success: true,
    data: { categories: rows },
  });
});

export const listEvents = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    city,
    dateFrom,
    dateTo,
    priceType,
    minPrice,
    maxPrice,
    featured,
    sort,
    page,
    limit,
  } = req.query;

  const conditions = [`e.status = 'published'`];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    const idx = params.length;
    conditions.push(`(e.title ILIKE $${idx} OR e.description ILIKE $${idx} OR e.venue ILIKE $${idx} OR e.city ILIKE $${idx})`);
  }

  if (category) {
    params.push(category);
    const idx = params.length;
    if (UUID_REGEX.test(category)) {
      conditions.push(`e.category_id = $${idx}`);
    } else {
      conditions.push(`c.slug = $${idx}`);
    }
  }

  if (city) {
    params.push(`%${city}%`);
    conditions.push(`e.city ILIKE $${params.length}`);
  }

  if (dateFrom) {
    params.push(dateFrom);
    conditions.push(`e.start_time >= $${params.length}`);
  }

  if (dateTo) {
    params.push(dateTo);
    conditions.push(`e.start_time <= $${params.length}`);
  }

  if (featured === 'true') {
    conditions.push(`e.is_featured = TRUE`);
  }

  if (priceType === 'free') {
    conditions.push(`EXISTS (SELECT 1 FROM ticket_types tt WHERE tt.event_id = e.id AND tt.is_active = TRUE AND tt.price = 0)`);
  } else if (priceType === 'paid') {
    conditions.push(`EXISTS (SELECT 1 FROM ticket_types tt WHERE tt.event_id = e.id AND tt.is_active = TRUE AND tt.price > 0)`);
  }

  if (minPrice !== undefined) {
    params.push(minPrice);
    conditions.push(`EXISTS (SELECT 1 FROM ticket_types tt WHERE tt.event_id = e.id AND tt.is_active = TRUE AND tt.price >= $${params.length})`);
  }

  if (maxPrice !== undefined) {
    params.push(maxPrice);
    conditions.push(`EXISTS (SELECT 1 FROM ticket_types tt WHERE tt.event_id = e.id AND tt.is_active = TRUE AND tt.price <= $${params.length})`);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const orderMap = {
    date_asc: 'e.start_time ASC',
    date_desc: 'e.start_time DESC',
    popular: 'tickets_sold DESC, e.start_time ASC',
    price_asc: 'min_price ASC NULLS LAST, e.start_time ASC',
    price_desc: 'min_price DESC NULLS LAST, e.start_time ASC',
  };
  const orderBy = orderMap[sort] || 'e.start_time ASC';

  const offset = (page - 1) * limit;

  const countSql = `
    SELECT COUNT(*)::int AS total
    FROM events e
    LEFT JOIN categories c ON c.id = e.category_id
    ${whereClause}
  `;
  const countRes = await query(countSql, params);
  const total = countRes.rows[0]?.total || 0;

  params.push(limit, offset);
  const limitIdx = params.length - 1;
  const offsetIdx = params.length;

  const listSql = `
    SELECT
      e.*,
      c.name AS category_name,
      c.slug AS category_slug,
      c.color AS category_color,
      p.full_name AS organizer_name,
      p.organization_name AS organizer_org,
      COALESCE((SELECT MIN(tt.price) FROM ticket_types tt WHERE tt.event_id = e.id AND tt.is_active = TRUE), 0)::float AS min_price,
      COALESCE((SELECT MAX(tt.price) FROM ticket_types tt WHERE tt.event_id = e.id AND tt.is_active = TRUE), 0)::float AS max_price,
      COALESCE((SELECT SUM(tt.quantity_sold) FROM ticket_types tt WHERE tt.event_id = e.id), 0)::int AS tickets_sold,
      COALESCE((SELECT SUM(tt.quantity_total - tt.quantity_sold) FROM ticket_types tt WHERE tt.event_id = e.id AND tt.is_active = TRUE), 0)::int AS tickets_available,
      COALESCE((SELECT AVG(r.rating) FROM reviews r WHERE r.event_id = e.id), 0)::float AS avg_rating,
      COALESCE((SELECT COUNT(*) FROM reviews r WHERE r.event_id = e.id), 0)::int AS review_count
    FROM events e
    LEFT JOIN categories c ON c.id = e.category_id
    JOIN profiles p ON p.id = e.organizer_id
    ${whereClause}
    ORDER BY ${orderBy}
    LIMIT $${limitIdx} OFFSET $${offsetIdx}
  `;

  const { rows } = await query(listSql, params);

  let favoriteSet = new Set();
  if (req.user) {
    const favRes = await query('SELECT event_id FROM favorites WHERE user_id = $1', [req.user.id]);
    favoriteSet = new Set(favRes.rows.map((r) => r.event_id));
  }

  const events = rows.map((row) => ({
    ...row,
    is_favorited: favoriteSet.has(row.id),
  }));

  res.json({
    success: true,
    data: {
      events,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
});

export const getEventById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const lookupCol = UUID_REGEX.test(id) ? 'e.id' : 'e.slug';

  const { rows } = await query(
    `SELECT
       e.*,
       c.name AS category_name,
       c.slug AS category_slug,
       c.color AS category_color,
       p.full_name AS organizer_name,
       p.organization_name AS organizer_org,
       p.bio AS organizer_bio,
       p.avatar_url AS organizer_avatar
     FROM events e
     LEFT JOIN categories c ON c.id = e.category_id
     JOIN profiles p ON p.id = e.organizer_id
     WHERE ${lookupCol} = $1`,
    [id]
  );

  if (!rows.length) {
    throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
  }

  const event = rows[0];
  const isOwner = req.user && (req.user.id === event.organizer_id || req.user.role === 'admin');
  if (event.status !== 'published' && event.status !== 'completed' && !isOwner) {
    throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
  }

  const [ticketsRes, reviewsRes, favRes] = await Promise.all([
    query(
      `SELECT *, (quantity_total - quantity_sold)::int AS quantity_available
       FROM ticket_types WHERE event_id = $1 ORDER BY price ASC`,
      [event.id]
    ),
    query(
      `SELECT r.*, p.full_name AS reviewer_name, p.avatar_url AS reviewer_avatar
       FROM reviews r JOIN profiles p ON p.id = r.user_id
       WHERE r.event_id = $1 ORDER BY r.created_at DESC LIMIT 20`,
      [event.id]
    ),
    req.user
      ? query('SELECT 1 FROM favorites WHERE user_id = $1 AND event_id = $2', [req.user.id, event.id])
      : Promise.resolve({ rows: [] }),
  ]);

  res.json({
    success: true,
    data: {
      event: {
        ...event,
        is_favorited: favRes.rows.length > 0,
        ticket_types: ticketsRes.rows,
        reviews: reviewsRes.rows,
      },
    },
  });
});

export const createEvent = asyncHandler(async (req, res) => {
  let payload = req.body;
  // Support multipart form data where ticket_types may arrive as JSON string
  if (typeof payload.ticket_types === 'string') {
    try {
      payload = { ...payload, ticket_types: JSON.parse(payload.ticket_types) };
    } catch {
      throw new AppError('Invalid ticket_types JSON format', 400, 'VALIDATION_ERROR');
    }
  }

  let bannerUrl = payload.banner_url || null;
  if (req.file) {
    bannerUrl = await uploadBannerImage(req.file);
  }

  // Non-admin organizers submit new events to draft or pending_approval (never bypass moderation directly to published)
  let initialStatus = payload.status || 'pending_approval';
  if (req.user.role !== 'admin' && initialStatus === 'published') {
    initialStatus = 'pending_approval';
  }

  const event = await withTransaction(async (client) => {
    const slug = slugify(payload.title);
    const { rows } = await client.query(
      `INSERT INTO events (
         organizer_id, category_id, title, slug, short_description, description,
         banner_url, venue, address, city, country, is_online, online_url,
         start_time, end_time, status, max_capacity, cancellation_policy,
         approved_by, approved_at
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
       RETURNING *`,
      [
        req.user.id,
        payload.category_id,
        payload.title,
        slug,
        payload.short_description || null,
        payload.description,
        bannerUrl,
        payload.venue,
        payload.address || null,
        payload.city,
        payload.country || 'USA',
        Boolean(payload.is_online),
        payload.online_url || null,
        payload.start_time,
        payload.end_time,
        initialStatus,
        payload.max_capacity || null,
        payload.cancellation_policy || 'Free cancellation up to 24 hours before the event starts.',
        req.user.role === 'admin' && initialStatus === 'published' ? req.user.id : null,
        req.user.role === 'admin' && initialStatus === 'published' ? new Date().toISOString() : null,
      ]
    );

    const createdEvent = rows[0];
    const ticketTypes = [];

    for (const tt of payload.ticket_types) {
      const { rows: ttRows } = await client.query(
        `INSERT INTO ticket_types (event_id, name, description, price, quantity_total, max_per_order, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          createdEvent.id,
          tt.name,
          tt.description || null,
          tt.price,
          tt.quantity_total,
          tt.max_per_order || 10,
          tt.is_active !== false,
        ]
      );
      ticketTypes.push(ttRows[0]);
    }

    await recordAuditLog({
      actorId: req.user.id,
      action: 'event.create',
      entityType: 'event',
      entityId: createdEvent.id,
      details: { title: createdEvent.title, status: createdEvent.status },
      ipAddress: req.ip,
      client,
    });

    return { ...createdEvent, ticket_types: ticketTypes };
  });

  if (event.status === 'pending_approval') {
    const admins = await query(`SELECT id FROM profiles WHERE role = 'admin' AND status = 'active'`);
    for (const admin of admins.rows) {
      await createNotification({
        userId: admin.id,
        type: 'event_pending',
        title: 'New Event Awaiting Approval',
        message: `${req.user.full_name} submitted "${event.title}" for approval.`,
        link: '/admin/events',
      });
    }
  }

  res.status(201).json({
    success: true,
    message:
      event.status === 'pending_approval'
        ? 'Event created and submitted for admin approval'
        : 'Event created successfully',
    data: { event },
  });
});

export const updateEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const payload = req.body;

  let bannerUrl = payload.banner_url;
  if (req.file) {
    bannerUrl = await uploadBannerImage(req.file);
  }

  const updated = await withTransaction(async (client) => {
    const { rows: existingRows } = await client.query('SELECT * FROM events WHERE id = $1 FOR UPDATE', [id]);
    if (!existingRows.length) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    const existing = existingRows[0];
    if (existing.organizer_id !== req.user.id && req.user.role !== 'admin') {
      throw new AppError('You can only edit your own events', 403, 'FORBIDDEN');
    }

    let nextStatus = payload.status || existing.status;
    if (req.user.role !== 'admin' && nextStatus === 'published' && !existing.approved_at) {
      nextStatus = 'pending_approval';
    }

    const nextStart = payload.start_time || existing.start_time;
    const nextEnd = payload.end_time || existing.end_time;
    if (new Date(nextEnd) <= new Date(nextStart)) {
      throw new AppError('End time must be after start time', 400, 'VALIDATION_ERROR');
    }

    const { rows } = await client.query(
      `UPDATE events
       SET title = COALESCE($1, title),
           short_description = COALESCE($2, short_description),
           description = COALESCE($3, description),
           category_id = COALESCE($4, category_id),
           venue = COALESCE($5, venue),
           address = COALESCE($6, address),
           city = COALESCE($7, city),
           country = COALESCE($8, country),
           is_online = COALESCE($9, is_online),
           online_url = COALESCE($10, online_url),
           start_time = COALESCE($11, start_time),
           end_time = COALESCE($12, end_time),
           max_capacity = COALESCE($13, max_capacity),
           cancellation_policy = COALESCE($14, cancellation_policy),
           banner_url = COALESCE($15, banner_url),
           status = $16
       WHERE id = $17
       RETURNING *`,
      [
        payload.title ?? null,
        payload.short_description ?? null,
        payload.description ?? null,
        payload.category_id ?? null,
        payload.venue ?? null,
        payload.address ?? null,
        payload.city ?? null,
        payload.country ?? null,
        payload.is_online !== undefined ? Boolean(payload.is_online) : null,
        payload.online_url === '' ? null : (payload.online_url ?? null),
        payload.start_time ?? null,
        payload.end_time ?? null,
        payload.max_capacity ?? null,
        payload.cancellation_policy ?? null,
        bannerUrl ?? null,
        nextStatus,
        id,
      ]
    );

    if (Array.isArray(payload.ticket_types)) {
      for (const tt of payload.ticket_types) {
        if (tt.id) {
          const { rows: ttCheck } = await client.query(
            'SELECT quantity_sold FROM ticket_types WHERE id = $1 AND event_id = $2',
            [tt.id, id]
          );
          if (ttCheck.length) {
            if (tt.quantity_total < ttCheck[0].quantity_sold) {
              throw new AppError(
                `Ticket type "${tt.name}" total cannot be less than already sold (${ttCheck[0].quantity_sold})`,
                400,
                'INVALID_QUANTITY'
              );
            }
            await client.query(
              `UPDATE ticket_types
               SET name = $1, description = $2, price = $3, quantity_total = $4, max_per_order = $5, is_active = $6
               WHERE id = $7 AND event_id = $8`,
              [
                tt.name,
                tt.description || null,
                tt.price,
                tt.quantity_total,
                tt.max_per_order || 10,
                tt.is_active !== false,
                tt.id,
                id,
              ]
            );
          }
        } else {
          await client.query(
            `INSERT INTO ticket_types (event_id, name, description, price, quantity_total, max_per_order, is_active)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
              id,
              tt.name,
              tt.description || null,
              tt.price,
              tt.quantity_total,
              tt.max_per_order || 10,
              tt.is_active !== false,
            ]
          );
        }
      }
    }

    const { rows: ttRows } = await client.query(
      'SELECT * FROM ticket_types WHERE event_id = $1 ORDER BY price ASC',
      [id]
    );

    await recordAuditLog({
      actorId: req.user.id,
      action: 'event.update',
      entityType: 'event',
      entityId: id,
      details: { status: nextStatus },
      ipAddress: req.ip,
      client,
    });

    return { ...rows[0], ticket_types: ttRows };
  });

  res.json({
    success: true,
    message: 'Event updated successfully',
    data: { event: updated },
  });
});

export const deleteEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await withTransaction(async (client) => {
    const { rows } = await client.query('SELECT * FROM events WHERE id = $1 FOR UPDATE', [id]);
    if (!rows.length) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    const event = rows[0];
    if (event.organizer_id !== req.user.id && req.user.role !== 'admin') {
      throw new AppError('You can only manage your own events', 403, 'FORBIDDEN');
    }

    const { rows: bookings } = await client.query(
      `SELECT DISTINCT user_id FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
      [id]
    );

    if (bookings.length > 0) {
      // Preserve booking history by cancelling event instead of hard-deleting
      await client.query(`UPDATE events SET status = 'cancelled' WHERE id = $1`, [id]);
      await client.query(
        `UPDATE tickets SET status = 'cancelled' WHERE event_id = $1 AND status = 'valid'`,
        [id]
      );
      await recordAuditLog({
        actorId: req.user.id,
        action: 'event.cancel',
        entityType: 'event',
        entityId: id,
        ipAddress: req.ip,
        client,
      });
      return { action: 'cancelled', affectedUsers: bookings.map((b) => b.user_id), event };
    }

    await client.query('DELETE FROM events WHERE id = $1', [id]);
    await recordAuditLog({
      actorId: req.user.id,
      action: 'event.delete',
      entityType: 'event',
      entityId: id,
      ipAddress: req.ip,
      client,
    });
    return { action: 'deleted', affectedUsers: [], event };
  });

  for (const userId of result.affectedUsers) {
    await createNotification({
      userId,
      type: 'event_cancelled',
      title: `Event Cancelled: ${result.event.title}`,
      message: `${result.event.title} has been cancelled by the organizer. Check your bookings for refund details.`,
      link: '/dashboard/bookings',
    });
  }

  res.json({
    success: true,
    message:
      result.action === 'cancelled'
        ? 'Event has active bookings and has been marked as cancelled; attendees notified.'
        : 'Event deleted permanently',
    data: { action: result.action },
  });
});

export const toggleFavorite = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const eventRes = await query('SELECT id FROM events WHERE id = $1', [id]);
  if (!eventRes.rows.length) {
    throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
  }

  const existing = await query('SELECT id FROM favorites WHERE user_id = $1 AND event_id = $2', [
    req.user.id,
    id,
  ]);

  let favorited = false;
  if (existing.rows.length) {
    await query('DELETE FROM favorites WHERE user_id = $1 AND event_id = $2', [req.user.id, id]);
    favorited = false;
  } else {
    await query('INSERT INTO favorites (user_id, event_id) VALUES ($1, $2)', [req.user.id, id]);
    favorited = true;
  }

  res.json({
    success: true,
    data: { favorited },
  });
});

export const getMyFavorites = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT e.*, c.name AS category_name, c.color AS category_color,
       COALESCE((SELECT MIN(tt.price) FROM ticket_types tt WHERE tt.event_id = e.id AND tt.is_active = TRUE), 0)::float AS min_price,
       TRUE AS is_favorited
     FROM favorites f
     JOIN events e ON e.id = f.event_id
     LEFT JOIN categories c ON c.id = e.category_id
     WHERE f.user_id = $1
     ORDER BY f.created_at DESC`,
    [req.user.id]
  );

  res.json({
    success: true,
    data: { events: rows },
  });
});

export const addReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rating, comment } = req.body;

  const eventCheck = await query('SELECT id FROM events WHERE id = $1', [id]);
  if (!eventCheck.rows.length) {
    throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
  }

  const { rows } = await query(
    `INSERT INTO reviews (event_id, user_id, rating, comment)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (event_id, user_id)
     DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, updated_at = NOW()
     RETURNING *`,
    [id, req.user.id, rating, comment || null]
  );

  res.status(201).json({
    success: true,
    message: 'Review saved',
    data: { review: rows[0] },
  });
});
