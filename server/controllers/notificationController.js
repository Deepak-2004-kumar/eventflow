import { z } from 'zod';
import { query } from '../config/db.js';
import { asyncHandler, AppError } from '../utils/errors.js';

export const getMyNotifications = asyncHandler(async (req, res) => {
  const [listRes, unreadRes] = await Promise.all([
    query(
      `SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 40`,
      [req.user.id]
    ),
    query(
      `SELECT COUNT(*)::int AS unread_count FROM notifications WHERE user_id = $1 AND is_read = FALSE`,
      [req.user.id]
    ),
  ]);

  res.json({
    success: true,
    data: {
      notifications: listRes.rows,
      unreadCount: unreadRes.rows[0]?.unread_count || 0,
    },
  });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rows } = await query(
    `UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2 RETURNING *`,
    [id, req.user.id]
  );
  if (!rows.length) {
    throw new AppError('Notification not found', 404, 'NOT_FOUND');
  }
  res.json({ success: true, data: { notification: rows[0] } });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await query(`UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE`, [
    req.user.id,
  ]);
  res.json({ success: true, message: 'All notifications marked as read' });
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const schema = z.object({ email: z.string().trim().email('Valid email required').toLowerCase() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    throw new AppError('Please provide a valid email address', 400, 'VALIDATION_ERROR');
  }

  await query(
    `INSERT INTO newsletter_subscribers (email) VALUES ($1) ON CONFLICT (email) DO NOTHING`,
    [parsed.data.email]
  );

  res.status(201).json({
    success: true,
    message: 'Subscribed to EventFlow weekly dispatches!',
  });
});

export const getPublicStats = asyncHandler(async (_req, res) => {
  const { rows } = await query(`
    SELECT
      (SELECT COUNT(*)::int FROM events WHERE status IN ('published', 'completed')) AS total_events,
      (SELECT COALESCE(SUM(quantity_sold), 0)::int FROM ticket_types) AS tickets_booked,
      (SELECT COUNT(*)::int FROM profiles WHERE role = 'organizer') AS active_organizers,
      (SELECT COUNT(DISTINCT city)::int FROM events WHERE status IN ('published', 'completed')) AS cities_covered,
      (SELECT COUNT(DISTINCT user_id)::int FROM bookings WHERE status = 'confirmed') AS confirmed_attendees,
      (SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 5.0)::float FROM reviews) AS avg_rating
  `);
  res.json({
    success: true,
    data: { stats: rows[0] },
  });
});
