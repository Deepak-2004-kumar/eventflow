import { query, withTransaction } from '../config/db.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { slugify } from '../utils/slug.js';
import { recordAuditLog } from '../services/auditService.js';
import { createNotification } from '../services/notificationService.js';

export const getAdminDashboard = asyncHandler(async (_req, res) => {
  const [
    countsRes,
    monthlyRes,
    categoryRes,
    statusRes,
    userGrowthRes,
    eventGrowthRes,
    recentUsersRes,
    pendingEventsRes,
    recentLogsRes,
  ] = await Promise.all([
    query(`
      SELECT
        (SELECT COUNT(*)::int FROM profiles) AS total_users,
        (SELECT COUNT(*)::int FROM profiles WHERE role = 'organizer') AS total_organizers,
        (SELECT COUNT(*)::int FROM events) AS total_events,
        (SELECT COUNT(*)::int FROM events WHERE status = 'pending_approval') AS pending_events,
        (SELECT COUNT(*)::int FROM bookings WHERE status = 'confirmed') AS total_bookings,
        (SELECT COALESCE(SUM(quantity_sold), 0)::int FROM ticket_types) AS total_tickets_sold,
        (SELECT COALESCE(SUM(total_amount), 0)::float FROM bookings WHERE status = 'confirmed') AS platform_revenue,
        (SELECT COUNT(*)::int FROM organizer_applications WHERE status = 'pending') AS pending_organizer_apps
    `),
    query(`
      SELECT
        TO_CHAR(DATE_TRUNC('month', created_at), 'Mon YYYY') AS month,
        DATE_TRUNC('month', created_at) AS month_sort,
        COUNT(*)::int AS bookings,
        COALESCE(SUM(total_amount), 0)::float AS revenue
      FROM bookings
      WHERE status = 'confirmed'
      GROUP BY DATE_TRUNC('month', created_at)
      ORDER BY month_sort ASC
      LIMIT 12
    `),
    query(`
      SELECT
        c.name,
        c.color,
        COUNT(DISTINCT e.id)::int AS events_count,
        COALESCE(SUM(tt.quantity_sold), 0)::int AS tickets_sold
      FROM categories c
      LEFT JOIN events e ON e.category_id = c.id
      LEFT JOIN ticket_types tt ON tt.event_id = e.id
      GROUP BY c.id, c.name, c.color
      ORDER BY events_count DESC
    `),
    query(`
      SELECT status, COUNT(*)::int AS count
      FROM events
      GROUP BY status
    `),
    query(`
      SELECT
        TO_CHAR(DATE_TRUNC('month', created_at), 'Mon YYYY') AS month,
        DATE_TRUNC('month', created_at) AS month_sort,
        COUNT(*)::int AS users
      FROM profiles
      GROUP BY DATE_TRUNC('month', created_at)
      ORDER BY month_sort ASC
      LIMIT 12
    `),
    query(`
      SELECT
        TO_CHAR(DATE_TRUNC('month', created_at), 'Mon YYYY') AS month,
        DATE_TRUNC('month', created_at) AS month_sort,
        COUNT(*)::int AS events
      FROM events
      GROUP BY DATE_TRUNC('month', created_at)
      ORDER BY month_sort ASC
      LIMIT 12
    `),
    query(`
      SELECT id, full_name, email, role, status, created_at
      FROM profiles
      ORDER BY created_at DESC
      LIMIT 6
    `),
    query(`
      SELECT e.id, e.title, e.city, e.start_time, e.status, p.full_name AS organizer_name
      FROM events e
      JOIN profiles p ON p.id = e.organizer_id
      WHERE e.status = 'pending_approval'
      ORDER BY e.created_at DESC
      LIMIT 6
    `),
    query(`
      SELECT al.id, al.action, al.entity_type, al.created_at, p.full_name AS actor_name
      FROM audit_logs al
      LEFT JOIN profiles p ON p.id = al.actor_id
      ORDER BY al.created_at DESC
      LIMIT 8
    `),
  ]);

  res.json({
    success: true,
    data: {
      kpis: countsRes.rows[0],
      monthlyTrends: monthlyRes.rows,
      categoryDistribution: categoryRes.rows,
      eventStatusBreakdown: statusRes.rows,
      userGrowth: userGrowthRes.rows,
      eventGrowth: eventGrowthRes.rows,
      recentUsers: recentUsersRes.rows,
      pendingEventsList: pendingEventsRes.rows,
      recentLogs: recentLogsRes.rows,
    },
  });
});

export const getAdminUsers = asyncHandler(async (req, res) => {
  const { search, role, status } = req.query;
  const conditions = [];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(full_name ILIKE $${params.length} OR email ILIKE $${params.length} OR organization_name ILIKE $${params.length})`);
  }
  if (role) {
    params.push(role);
    conditions.push(`role = $${params.length}`);
  }
  if (status) {
    params.push(status);
    conditions.push(`status = $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await query(
    `SELECT id, email, full_name, role, status, organization_name, city, email_verified, created_at
     FROM profiles ${where} ORDER BY created_at DESC LIMIT 200`,
    params
  );

  res.json({ success: true, data: { users: rows } });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, role } = req.body;

  if (id === req.user.id && status === 'suspended') {
    throw new AppError('You cannot suspend your own administrator account', 400, 'SELF_ACTION_BLOCKED');
  }

  const { rows } = await query(
    `UPDATE profiles
     SET status = COALESCE($1, status),
         role = COALESCE($2, role)
     WHERE id = $3
     RETURNING id, email, full_name, role, status, organization_name, city, created_at`,
    [status ?? null, role ?? null, id]
  );

  if (!rows.length) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  await recordAuditLog({
    actorId: req.user.id,
    action: 'admin.user_update',
    entityType: 'profile',
    entityId: id,
    details: { status, role },
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message: 'User updated successfully',
    data: { user: rows[0] },
  });
});

export const getAdminEvents = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const conditions = [];
  const params = [];

  if (status) {
    params.push(status);
    conditions.push(`e.status = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(e.title ILIKE $${params.length} OR e.city ILIKE $${params.length} OR p.full_name ILIKE $${params.length})`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await query(
    `SELECT
       e.*,
       c.name AS category_name,
       p.full_name AS organizer_name,
       p.email AS organizer_email,
       p.organization_name AS organizer_org,
       COALESCE((SELECT SUM(tt.quantity_sold) FROM ticket_types tt WHERE tt.event_id = e.id), 0)::int AS tickets_sold,
       COALESCE((SELECT SUM(tt.quantity_total) FROM ticket_types tt WHERE tt.event_id = e.id), 0)::int AS total_capacity
     FROM events e
     LEFT JOIN categories c ON c.id = e.category_id
     JOIN profiles p ON p.id = e.organizer_id
     ${where}
     ORDER BY
       CASE WHEN e.status = 'pending_approval' THEN 0 ELSE 1 END,
       e.created_at DESC
     LIMIT 200`,
    params
  );

  res.json({ success: true, data: { events: rows } });
});

export const approveOrModerateEvent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, rejection_reason, is_featured } = req.body;

  const { rows: existingRows } = await query('SELECT * FROM events WHERE id = $1', [id]);
  if (!existingRows.length) {
    throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
  }

  const existing = existingRows[0];
  const isApproving = status === 'published';

  const { rows } = await query(
    `UPDATE events
     SET status = $1,
         rejection_reason = $2,
         is_featured = COALESCE($3, is_featured),
         approved_by = CASE WHEN $4 THEN $5 ELSE approved_by END,
         approved_at = CASE WHEN $4 THEN NOW() ELSE approved_at END
     WHERE id = $6
     RETURNING *`,
    [
      status,
      rejection_reason ?? null,
      is_featured !== undefined ? Boolean(is_featured) : null,
      isApproving,
      req.user.id,
      id,
    ]
  );

  await createNotification({
    userId: existing.organizer_id,
    type: isApproving ? 'event_approved' : 'event_moderated',
    title: isApproving ? `Event Approved: ${existing.title}` : `Event Status Updated: ${existing.title}`,
    message: isApproving
      ? `"${existing.title}" is now live and visible to attendees.`
      : `"${existing.title}" status changed to ${status}.${rejection_reason ? ` Note: ${rejection_reason}` : ''}`,
    link: '/organizer/events',
  });

  await recordAuditLog({
    actorId: req.user.id,
    action: 'admin.event_moderate',
    entityType: 'event',
    entityId: id,
    details: { status, rejection_reason, is_featured },
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message: `Event updated to ${status}`,
    data: { event: rows[0] },
  });
});

export const getAdminBookings = asyncHandler(async (_req, res) => {
  const { rows } = await query(
    `SELECT b.*, e.title AS event_title, p.full_name AS customer_name,
       COALESCE((SELECT SUM(bi.quantity) FROM booking_items bi WHERE bi.booking_id = b.id), 0)::int AS ticket_count
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     JOIN profiles p ON p.id = b.user_id
     ORDER BY b.created_at DESC
     LIMIT 200`
  );
  res.json({ success: true, data: { bookings: rows } });
});

export const getAdminCategories = asyncHandler(async (_req, res) => {
  const { rows } = await query(
    `SELECT c.*, COUNT(e.id)::int AS event_count
     FROM categories c
     LEFT JOIN events e ON e.category_id = c.id
     GROUP BY c.id
     ORDER BY c.name ASC`
  );
  res.json({ success: true, data: { categories: rows } });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, icon, color, is_active } = req.body;
  const slug = slugify(name).replace(/-[a-f0-9]{6}$/, '');

  const { rows } = await query(
    `INSERT INTO categories (name, slug, description, icon, color, is_active)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [name, slug, description || null, icon || 'Sparkles', color || '#6366f1', is_active !== false]
  );

  await recordAuditLog({
    actorId: req.user.id,
    action: 'admin.category_create',
    entityType: 'category',
    entityId: rows[0].id,
    details: { name },
    ipAddress: req.ip,
  });

  res.status(201).json({ success: true, data: { category: rows[0] } });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, description, icon, color, is_active } = req.body;
  const { rows } = await query(
    `UPDATE categories
     SET name = COALESCE($1, name),
         description = COALESCE($2, description),
         icon = COALESCE($3, icon),
         color = COALESCE($4, color),
         is_active = COALESCE($5, is_active)
     WHERE id = $6
     RETURNING *`,
    [name ?? null, description ?? null, icon ?? null, color ?? null, is_active ?? null, id]
  );
  if (!rows.length) throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
  res.json({ success: true, data: { category: rows[0] } });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rowCount } = await query('DELETE FROM categories WHERE id = $1', [id]);
  if (!rowCount) throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
  res.json({ success: true, message: 'Category removed' });
});

export const getOrganizerApplications = asyncHandler(async (_req, res) => {
  const { rows } = await query(
    `SELECT oa.*, p.full_name, p.email, p.city
     FROM organizer_applications oa
     JOIN profiles p ON p.id = oa.user_id
     ORDER BY
       CASE WHEN oa.status = 'pending' THEN 0 ELSE 1 END,
       oa.created_at DESC`
  );
  res.json({ success: true, data: { applications: rows } });
});

export const reviewOrganizerApplication = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, review_notes } = req.body;

  const updated = await withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM organizer_applications WHERE id = $1 FOR UPDATE',
      [id]
    );
    if (!rows.length) throw new AppError('Application not found', 404, 'APPLICATION_NOT_FOUND');
    const appRecord = rows[0];

    const { rows: updatedApps } = await client.query(
      `UPDATE organizer_applications
       SET status = $1, review_notes = $2, reviewed_by = $3, reviewed_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [status, review_notes || null, req.user.id, id]
    );

    if (status === 'approved') {
      await client.query(
        `UPDATE profiles
         SET role = 'organizer',
             organization_name = COALESCE(organization_name, $1)
         WHERE id = $2`,
        [appRecord.organization_name, appRecord.user_id]
      );
    }

    await recordAuditLog({
      actorId: req.user.id,
      action: 'admin.organizer_application_review',
      entityType: 'organizer_application',
      entityId: id,
      details: { status, user_id: appRecord.user_id },
      ipAddress: req.ip,
      client,
    });

    return updatedApps[0];
  });

  await createNotification({
    userId: updated.user_id,
    type: 'organizer_application',
    title:
      status === 'approved'
        ? 'Organizer Application Approved!'
        : 'Organizer Application Update',
    message:
      status === 'approved'
        ? `Congratulations! "${updated.organization_name}" is approved. Your organizer dashboard is now unlocked.`
        : `Your organizer application was declined.${review_notes ? ` Notes: ${review_notes}` : ''}`,
    link: status === 'approved' ? '/organizer' : '/dashboard',
  });

  res.json({
    success: true,
    message: `Application ${status}`,
    data: { application: updated },
  });
});

export const getAuditLogs = asyncHandler(async (_req, res) => {
  const { rows } = await query(
    `SELECT al.*, p.full_name AS actor_name, p.email AS actor_email, p.role AS actor_role
     FROM audit_logs al
     LEFT JOIN profiles p ON p.id = al.actor_id
     ORDER BY al.created_at DESC
     LIMIT 150`
  );
  res.json({ success: true, data: { logs: rows } });
});
