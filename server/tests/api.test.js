import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { initDb, closeDb, resetEmbeddedDbForTests, query } from '../config/db.js';

describe('EventFlow Full-Stack API Integration Tests', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await initDb();
  });

  beforeEach(async () => {
    await resetEmbeddedDbForTests();
  });

  afterAll(async () => {
    await closeDb();
  });

  it('registers, logs in, refreshes with rotation, detects reuse, and revokes on logout', async () => {
    const agent = request.agent(app);

    // Register attendee
    const regRes = await agent.post('/api/auth/register').send({
      email: 'newuser@eventflow.io',
      password: 'Password123',
      full_name: 'Taylor Swift',
      role: 'attendee',
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.user.role).toBe('attendee');
    const cookies = regRes.headers['set-cookie'];
    expect(cookies.some((c) => c.includes('ef_access_token') && c.includes('HttpOnly'))).toBe(true);
    expect(cookies.some((c) => c.includes('ef_refresh_token') && c.includes('HttpOnly'))).toBe(true);

    // /me works
    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('newuser@eventflow.io');

    // Refresh token rotation
    const refreshCookie = cookies.find((c) => c.startsWith('ef_refresh_token='));
    const refRes = await agent.post('/api/auth/refresh');
    expect(refRes.status).toBe(200);

    // Reusing the OLD rotated refresh token must fail (reuse detection)
    const reuseRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [refreshCookie]);
    expect(reuseRes.status).toBe(401);

    // Logout revokes tokens
    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);
    const afterLogoutMe = await agent.get('/api/auth/me');
    expect(afterLogoutMe.status).toBe(401);
  });

  it('enforces RBAC across attendee, organizer, and admin endpoints', async () => {
    const attendeeAgent = request.agent(app);
    await attendeeAgent.post('/api/auth/login').send({
      email: 'attendee@eventflow.io',
      password: 'EventFlow@2026!',
    });

    const orgDashAttempt = await attendeeAgent.get('/api/organizer/dashboard');
    expect(orgDashAttempt.status).toBe(403);

    const adminDashAttempt = await attendeeAgent.get('/api/admin/dashboard');
    expect(adminDashAttempt.status).toBe(403);

    const organizerAgent = request.agent(app);
    await organizerAgent.post('/api/auth/login').send({
      email: 'organizer@eventflow.io',
      password: 'EventFlow@2026!',
    });

    const orgAdminAttempt = await organizerAgent.get('/api/admin/dashboard');
    expect(orgAdminAttempt.status).toBe(403);

    const orgDash = await organizerAgent.get('/api/organizer/dashboard');
    expect(orgDash.status).toBe(200);
    expect(orgDash.body.data.kpis.total_events).toBeGreaterThan(0);
  });

  it('supports event creation, admin moderation approval, editing, and public discovery', async () => {
    const organizerAgent = request.agent(app);
    await organizerAgent.post('/api/auth/login').send({
      email: 'organizer@eventflow.io',
      password: 'EventFlow@2026!',
    });

    const categoriesRes = await request(app).get('/api/events/categories');
    const categoryId = categoriesRes.body.data.categories[0].id;

    const start = new Date(Date.now() + 7 * 86400_000).toISOString();
    const end = new Date(Date.now() + 7 * 86400_000 + 3600_000).toISOString();

    const createRes = await organizerAgent.post('/api/events').send({
      title: 'Zero Trust Security Workshop',
      description: 'Deep dive into API security, JWT cookie rotation, and PostgreSQL row locking.',
      category_id: categoryId,
      venue: 'Apex Hall',
      city: 'Seattle',
      start_time: start,
      end_time: end,
      status: 'published', // Organizer cannot self-publish unapproved event
      ticket_types: [
        { name: 'Standard Pass', price: 25, quantity_total: 10, max_per_order: 5 },
      ],
    });

    expect(createRes.status).toBe(201);
    const createdEvent = createRes.body.data.event;
    expect(createdEvent.status).toBe('pending_approval');

    // Public discovery hides pending_approval events
    const publicSearchBefore = await request(app).get('/api/events?search=Zero+Trust+Security');
    expect(publicSearchBefore.body.data.events.length).toBe(0);

    // Admin approves the event
    const adminAgent = request.agent(app);
    await adminAgent.post('/api/auth/login').send({
      email: 'admin@eventflow.io',
      password: 'EventFlow@2026!',
    });

    const approveRes = await adminAgent
      .patch(`/api/admin/events/${createdEvent.id}/approve`)
      .send({ status: 'published', is_featured: true });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.event.status).toBe('published');

    // Now public discovery finds it
    const publicSearchAfter = await request(app).get('/api/events?search=Zero+Trust+Security');
    expect(publicSearchAfter.body.data.events.length).toBe(1);

    // Organizer edits their own event
    const editRes = await organizerAgent.put(`/api/events/${createdEvent.id}`).send({
      city: 'Portland',
    });
    expect(editRes.status).toBe(200);
    expect(editRes.body.data.event.city).toBe('Portland');
  });

  it('prevents overselling under concurrent booking requests and verifies payment + idempotency', async () => {
    const organizerAgent = request.agent(app);
    await organizerAgent.post('/api/auth/login').send({
      email: 'organizer@eventflow.io',
      password: 'EventFlow@2026!',
    });

    const adminAgent = request.agent(app);
    await adminAgent.post('/api/auth/login').send({
      email: 'admin@eventflow.io',
      password: 'EventFlow@2026!',
    });

    const catId = (await request(app).get('/api/events/categories')).body.data.categories[0].id;
    const start = new Date(Date.now() + 10 * 86400_000).toISOString();
    const end = new Date(Date.now() + 10 * 86400_000 + 3600_000).toISOString();

    const evRes = await organizerAgent.post('/api/events').send({
      title: 'Limited Capacity VIP Drops',
      description: 'Ultra-limited 2 seat exclusive founder roundtable with high concurrency.',
      category_id: catId,
      venue: 'Vault Room',
      city: 'New York',
      start_time: start,
      end_time: end,
      ticket_types: [{ name: 'Limited Seat', price: 50, quantity_total: 2, max_per_order: 2 }],
    });
    const event = evRes.body.data.event;
    await adminAgent
      .patch(`/api/admin/events/${event.id}/approve`)
      .send({ status: 'published' });

    const ticketTypeId = event.ticket_types[0].id;

    const attendee1 = request.agent(app);
    await attendee1.post('/api/auth/login').send({
      email: 'attendee@eventflow.io',
      password: 'EventFlow@2026!',
    });

    const attendee2 = request.agent(app);
    await attendee2.post('/api/auth/register').send({
      email: 'concurrent2@eventflow.io',
      password: 'Password123',
      full_name: 'Concurrent User Two',
    });

    // Fire two simultaneous requests each requesting 2 tickets when only 2 exist
    const [r1, r2] = await Promise.all([
      attendee1.post('/api/bookings').send({
        event_id: event.id,
        items: [{ ticket_type_id: ticketTypeId, quantity: 2 }],
        attendee_name: 'Jordan Rivera',
        attendee_email: 'attendee@eventflow.io',
        idempotency_key: 'idem-concurrent-1',
      }),
      attendee2.post('/api/bookings').send({
        event_id: event.id,
        items: [{ ticket_type_id: ticketTypeId, quantity: 2 }],
        attendee_name: 'Concurrent User Two',
        attendee_email: 'concurrent2@eventflow.io',
        idempotency_key: 'idem-concurrent-2',
      }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 409]);

    const winnerAgent = r1.status === 201 ? attendee1 : attendee2;
    const winnerBody = r1.status === 201 ? r1.body.data : r2.body.data;

    // Idempotency check returns existing booking without double-reserving
    const idemReplay = await winnerAgent.post('/api/bookings').send({
      event_id: event.id,
      items: [{ ticket_type_id: ticketTypeId, quantity: 2 }],
      attendee_name: 'Winner',
      attendee_email: 'winner@eventflow.io',
      idempotency_key: r1.status === 201 ? 'idem-concurrent-1' : 'idem-concurrent-2',
    });
    expect(idemReplay.status).toBe(200);
    expect(idemReplay.body.data.booking.id).toBe(winnerBody.booking.id);

    // Tampered payment confirmation must fail
    const badPay = await winnerAgent
      .post(`/api/bookings/${winnerBody.booking.id}/confirm-payment`)
      .send({
        payment_intent_id: winnerBody.paymentIntent.intentId,
        client_secret: 'tampered_secret_12345',
      });
    expect(badPay.status).toBe(402);

    // Valid server-signed confirmation succeeds & generates 2 QR tickets
    const goodPay = await winnerAgent
      .post(`/api/bookings/${winnerBody.booking.id}/confirm-payment`)
      .send({
        payment_intent_id: winnerBody.paymentIntent.intentId,
        client_secret: winnerBody.paymentIntent.clientSecret,
        card_last4: '4242',
      });
    expect(goodPay.status).toBe(200);
    expect(goodPay.body.data.tickets.length).toBe(2);

    const qrPayload = goodPay.body.data.tickets[0].qr_payload;
    expect(qrPayload.startsWith('EF1:EF-TKT-')).toBe(true);

    // Check-in by owning organizer succeeds once, blocks duplicate scan
    const scan1 = await organizerAgent.post('/api/organizer/check-in').send({
      qr_payload: qrPayload,
      event_id: event.id,
      scan_method: 'qr_camera',
    });
    expect(scan1.status).toBe(200);

    const scan2 = await organizerAgent.post('/api/organizer/check-in').send({
      qr_payload: qrPayload,
      event_id: event.id,
      scan_method: 'qr_camera',
    });
    expect(scan2.status).toBe(409);

    // Different organizer cannot scan this organizer's ticket
    const otherOrg = request.agent(app);
    await otherOrg.post('/api/auth/login').send({
      email: 'organizer2@eventflow.io',
      password: 'EventFlow@2026!',
    });
    const wrongOrgScan = await otherOrg.post('/api/organizer/check-in').send({
      qr_payload: goodPay.body.data.tickets[1].qr_payload,
      scan_method: 'qr_camera',
    });
    expect(wrongOrgScan.status).toBe(403);
  });

  it('cancels un-checked-in booking and restores inventory', async () => {
    const attendee = request.agent(app);
    await attendee.post('/api/auth/login').send({
      email: 'attendee@eventflow.io',
      password: 'EventFlow@2026!',
    });

    // Free livestream ticket from seeded event 33333333-...-04
    const ticketTypeId = '44444444-4444-4444-8444-444444444408';
    const eventId = '33333333-3333-4333-8333-333333333304';

    const beforeRes = await query('SELECT quantity_sold FROM ticket_types WHERE id = $1', [
      ticketTypeId,
    ]);
    const soldBefore = beforeRes.rows[0].quantity_sold;

    const bookRes = await attendee.post('/api/bookings').send({
      event_id: eventId,
      items: [{ ticket_type_id: ticketTypeId, quantity: 2 }],
      attendee_name: 'Jordan Rivera',
      attendee_email: 'attendee@eventflow.io',
    });
    expect(bookRes.status).toBe(201);
    expect(bookRes.body.data.booking.status).toBe('confirmed');
    expect(bookRes.body.data.tickets.length).toBe(2);

    const cancelRes = await attendee.post(
      `/api/bookings/${bookRes.body.data.booking.id}/cancel`
    );
    expect(cancelRes.status).toBe(200);

    const afterRes = await query('SELECT quantity_sold FROM ticket_types WHERE id = $1', [
      ticketTypeId,
    ]);
    expect(afterRes.rows[0].quantity_sold).toBe(soldBefore);
  });

  it('supports forgot/reset password, organizer analytics, and admin management endpoints', async () => {
    const forgotRes = await request(app).post('/api/auth/forgot-password').send({
      email: 'attendee@eventflow.io',
    });
    expect(forgotRes.status).toBe(200);
    expect(forgotRes.body.devResetToken).toBeTruthy();

    const resetRes = await request(app).post('/api/auth/reset-password').send({
      token: forgotRes.body.devResetToken,
      password: 'NewPassword99',
    });
    expect(resetRes.status).toBe(200);

    const loginNew = await request(app).post('/api/auth/login').send({
      email: 'attendee@eventflow.io',
      password: 'NewPassword99',
    });
    expect(loginNew.status).toBe(200);

    const organizerAgent = request.agent(app);
    await organizerAgent.post('/api/auth/login').send({
      email: 'organizer@eventflow.io',
      password: 'EventFlow@2026!',
    });
    const analyticsRes = await organizerAgent.get('/api/organizer/analytics');
    expect(analyticsRes.status).toBe(200);
    expect(Array.isArray(analyticsRes.body.data.monthlyTrends)).toBe(true);
    expect(Array.isArray(analyticsRes.body.data.popularEvents)).toBe(true);

    const adminAgent = request.agent(app);
    await adminAgent.post('/api/auth/login').send({
      email: 'admin@eventflow.io',
      password: 'EventFlow@2026!',
    });
    const adminDash = await adminAgent.get('/api/admin/dashboard');
    expect(adminDash.status).toBe(200);
    expect(adminDash.body.data.kpis.total_users).toBeGreaterThanOrEqual(4);
  });
});
