-- EventFlow Seed Data
-- Demo password for all seeded accounts: EventFlow@2026!

-- Categories
INSERT INTO categories (id, name, slug, description, icon, color) VALUES
  ('11111111-1111-4111-8111-111111111101', 'Technology & AI', 'technology-ai', 'Developer summits, AI conferences, hackathons, and product launches', 'Cpu', '#6366f1'),
  ('11111111-1111-4111-8111-111111111102', 'Music & Festivals', 'music-festivals', 'Live concerts, indie showcases, electronic nights, and cultural festivals', 'Music', '#8b5cf6'),
  ('11111111-1111-4111-8111-111111111103', 'Business & Leadership', 'business-leadership', 'Executive forums, startup pitch nights, and SaaS growth conferences', 'Briefcase', '#0ea5e9'),
  ('11111111-1111-4111-8111-111111111104', 'Design & Creative', 'design-creative', 'UI/UX workshops, brand summits, photography exhibitions, and design systems', 'Palette', '#ec4899'),
  ('11111111-1111-4111-8111-111111111105', 'Health & Wellness', 'health-wellness', 'Mindfulness retreats, marathon expos, and fitness community meetups', 'HeartPulse', '#10b981'),
  ('11111111-1111-4111-8111-111111111106', 'Food & Culture', 'food-culture', 'Culinary pop-ups, wine tastings, and street food night markets', 'Utensils', '#f59e0b')
ON CONFLICT (slug) DO NOTHING;

-- Demo Profiles (Password: EventFlow@2026!)
INSERT INTO profiles (id, email, password_hash, full_name, role, status, organization_name, city, bio, email_verified) VALUES
  ('22222222-2222-4222-8222-222222222201', 'admin@eventflow.io', '$2b$10$Fmod2zKvp0KlTu4p0HBBv.4.O5UMLuxlRaqzD3JMjw4U862kjC3Zm', 'Elena Vance', 'admin', 'active', 'EventFlow Platform', 'San Francisco', 'Platform Trust & Operations Administrator.', TRUE),
  ('22222222-2222-4222-8222-222222222202', 'organizer@eventflow.io', '$2b$10$Fmod2zKvp0KlTu4p0HBBv.4.O5UMLuxlRaqzD3JMjw4U862kjC3Zm', 'Marcus Sterling', 'organizer', 'active', 'Apex Horizon Events', 'New York', 'Curating flagship technology conferences and creative summits across North America.', TRUE),
  ('22222222-2222-4222-8222-222222222203', 'organizer2@eventflow.io', '$2b$10$Fmod2zKvp0KlTu4p0HBBv.4.O5UMLuxlRaqzD3JMjw4U862kjC3Zm', 'Aria Chen', 'organizer', 'active', 'Pulse Live Collective', 'Austin', 'Independent music, art, and experiential culture producer.', TRUE),
  ('22222222-2222-4222-8222-222222222204', 'attendee@eventflow.io', '$2b$10$Fmod2zKvp0KlTu4p0HBBv.4.O5UMLuxlRaqzD3JMjw4U862kjC3Zm', 'Jordan Rivera', 'attendee', 'active', NULL, 'San Francisco', 'Product engineer and live music enthusiast.', TRUE)
ON CONFLICT (email) DO NOTHING;

-- Sample Events
INSERT INTO events (
  id, organizer_id, category_id, title, slug, short_description, description,
  banner_url, venue, address, city, country, is_online, start_time, end_time,
  status, is_featured, max_capacity, approved_by, approved_at
) VALUES
  (
    '33333333-3333-4333-8333-333333333301',
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111101',
    'Global AI & Cloud Summit 2027',
    'global-ai-cloud-summit-2027',
    'Two days of applied AI engineering, distributed systems architecture, and live workshops.',
    'Join 1,500+ engineers, founders, and AI researchers at the Moscone West Convention Center for keynotes, deep-dive technical workshops, and hands-on architecture clinics covering agentic systems, cloud-native security, and production scale.',
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1400&q=80',
    'Moscone West Center',
    '800 Howard St',
    'San Francisco',
    'USA',
    FALSE,
    NOW() + INTERVAL '18 days',
    NOW() + INTERVAL '19 days',
    'published',
    TRUE,
    500,
    '22222222-2222-4222-8222-222222222201',
    NOW() - INTERVAL '5 days'
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111102',
    'Neon Horizon Electronic & Indie Night',
    'neon-horizon-electronic-indie-night',
    'An immersive audio-visual live showcase featuring synthwave, house, and indie electronic acts.',
    'Experience spatial sound design and generative stage visuals inside Austin''s premier warehouse venue. Doors open at 7:00 PM with three curated stages and artisan craft beverages.',
    'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1400&q=80',
    'The Concourse Project',
    '8509 Burleson Rd',
    'Austin',
    'USA',
    FALSE,
    NOW() + INTERVAL '25 days',
    NOW() + INTERVAL '25 days' + INTERVAL '6 hours',
    'published',
    TRUE,
    400,
    '22222222-2222-4222-8222-222222222201',
    NOW() - INTERVAL '4 days'
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111104',
    'Design Systems & Craft Live',
    'design-systems-craft-live',
    'Practical sessions on typography, tokens, accessibility, and motion systems for modern teams.',
    'Led by principal product designers and design engineers from top SaaS companies. Includes portfolio reviews, component architecture sessions, and networking brunch.',
    'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1400&q=80',
    'Spring Studios',
    '50 Varick St',
    'New York',
    'USA',
    FALSE,
    NOW() + INTERVAL '32 days',
    NOW() + INTERVAL '32 days' + INTERVAL '8 hours',
    'published',
    TRUE,
    250,
    '22222222-2222-4222-8222-222222222201',
    NOW() - INTERVAL '3 days'
  ),
  (
    '33333333-3333-4333-8333-333333333304',
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111103',
    'SaaS Founders & Operators Forum',
    'saas-founders-operators-forum',
    'Candid playbooks on enterprise go-to-market, pricing, and sustainable ARR growth.',
    'A focused community gathering for B2B founders, product leaders, and operators. Zero fluff—only real benchmarks, interactive roundtables, and curated 1:1 intros.',
    'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1400&q=80',
    'Virtual & Chicago Hub',
    '222 W Merchandise Mart Plaza',
    'Chicago',
    'USA',
    TRUE,
    NOW() + INTERVAL '40 days',
    NOW() + INTERVAL '40 days' + INTERVAL '5 hours',
    'published',
    FALSE,
    300,
    '22222222-2222-4222-8222-222222222201',
    NOW() - INTERVAL '2 days'
  ),
  (
    '33333333-3333-4333-8333-333333333305',
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111106',
    'Midnight Street Food & Vinyl Market',
    'midnight-street-food-vinyl-market',
    '30+ local chefs, natural wine bars, and crate-digging vinyl sets under string lights.',
    'Free community entry with optional VIP tasting passes. Celebrate Austin''s culinary makers and independent record labels in an open-air courtyard.',
    'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1400&q=80',
    'Eastside Courtyard',
    '1204 E 6th St',
    'Austin',
    'USA',
    FALSE,
    NOW() + INTERVAL '10 days',
    NOW() + INTERVAL '10 days' + INTERVAL '5 hours',
    'published',
    FALSE,
    600,
    '22222222-2222-4222-8222-222222222201',
    NOW() - INTERVAL '2 days'
  ),
  (
    '33333333-3333-4333-8333-333333333306',
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111105',
    'Sunrise Rooftop Mobility & Mindfulness',
    'sunrise-rooftop-mobility-mindfulness',
    'Guided breathwork, mobility flow, and cold-pressed refreshments overlooking the skyline.',
    'Pending admin review: A morning wellness reset led by certified movement coaches.',
    'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=1400&q=80',
    'Skyline Terrace',
    '400 Mercer St',
    'Seattle',
    'USA',
    FALSE,
    NOW() + INTERVAL '45 days',
    NOW() + INTERVAL '45 days' + INTERVAL '3 hours',
    'pending_approval',
    FALSE,
    120,
    NULL,
    NULL
  ),
  (
    '33333333-3333-4333-8333-333333333307',
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111101',
    'Full-Stack Security Bootcamp',
    'full-stack-security-bootcamp',
    'Hands-on OWASP API hardening, JWT rotation, and PostgreSQL concurrency workshop.',
    'Completed edition of our flagship engineering security workshop.',
    'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1400&q=80',
    'TechHub Auditorium',
    '100 Main St',
    'San Francisco',
    'USA',
    FALSE,
    NOW() - INTERVAL '30 days',
    NOW() - INTERVAL '30 days' + INTERVAL '6 hours',
    'completed',
    FALSE,
    150,
    '22222222-2222-4222-8222-222222222201',
    NOW() - INTERVAL '60 days'
  )
ON CONFLICT (slug) DO NOTHING;

-- Ticket Types
INSERT INTO ticket_types (id, event_id, name, description, price, quantity_total, quantity_sold, max_per_order) VALUES
  ('44444444-4444-4444-8444-444444444401', '33333333-3333-4333-8333-333333333301', 'General Admission', 'Full 2-day conference & expo access', 199.00, 350, 24, 5),
  ('44444444-4444-4444-8444-444444444402', '33333333-3333-4333-8333-333333333301', 'VIP Executive Pass', 'Front-row seating, speaker lounge, and workshop recordings', 449.00, 100, 8, 4),
  ('44444444-4444-4444-8444-444444444403', '33333333-3333-4333-8333-333333333301', 'Student / Community', 'Discounted pass for students and open-source maintainers', 49.00, 50, 12, 2),

  ('44444444-4444-4444-8444-444444444404', '33333333-3333-4333-8333-333333333302', 'Early Bird Floor', 'General floor admission before 9 PM', 35.00, 250, 42, 6),
  ('44444444-4444-4444-8444-444444444405', '33333333-3333-4333-8333-333333333302', 'Backstage Balcony VIP', 'Elevated viewing deck & express entry lane', 95.00, 150, 15, 4),

  ('44444444-4444-4444-8444-444444444406', '33333333-3333-4333-8333-333333333303', 'Standard Summit Pass', 'All keynotes, panels, and catered lunch', 149.00, 200, 30, 5),
  ('44444444-4444-4444-8444-444444444407', '33333333-3333-4333-8333-333333333303', 'Workshop Bundle', 'Summit pass + 2 afternoon hands-on design labs', 249.00, 50, 10, 3),

  ('44444444-4444-4444-8444-444444444408', '33333333-3333-4333-8333-333333333304', 'Free Livestream', 'Live virtual access to main stage talks', 0.00, 200, 55, 2),
  ('44444444-4444-4444-8444-444444444409', '33333333-3333-4333-8333-333333333304', 'In-Person Operator Pass', 'Chicago hub attendance + roundtables', 129.00, 100, 18, 4),

  ('44444444-4444-4444-8444-444444444410', '33333333-3333-4333-8333-333333333305', 'Free Community Entry', 'General courtyard admission', 0.00, 500, 110, 4),
  ('44444444-4444-4444-8444-444444444411', '33333333-3333-4333-8333-333333333305', 'Chef Tasting Passport', '5 signature tasting plates + welcome drink', 45.00, 100, 22, 4),

  ('44444444-4444-4444-8444-444444444412', '33333333-3333-4333-8333-333333333306', 'Rooftop Flow Pass', 'Morning session + smoothie bar', 29.00, 120, 0, 4),
  ('44444444-4444-4444-8444-444444444413', '33333333-3333-4333-8333-333333333307', 'Workshop Seat', 'Full-day hands-on lab', 99.00, 150, 120, 4)
ON CONFLICT DO NOTHING;

-- Sample Bookings & Tickets for Jordan Rivera (demo attendee) so dashboards & charts have real data immediately
INSERT INTO bookings (
  id, booking_reference, user_id, event_id, status, payment_status, payment_provider,
  payment_intent_id, total_amount, attendee_name, attendee_email, confirmed_at, created_at
) VALUES
  (
    '55555555-5555-4555-8555-555555555501',
    'EF-2026-884101',
    '22222222-2222-4222-8222-222222222204',
    '33333333-3333-4333-8333-333333333301',
    'confirmed',
    'paid',
    'sandbox',
    'pi_sandbox_seed_01',
    199.00,
    'Jordan Rivera',
    'attendee@eventflow.io',
    NOW() - INTERVAL '3 days',
    NOW() - INTERVAL '3 days'
  ),
  (
    '55555555-5555-4555-8555-555555555502',
    'EF-2026-884102',
    '22222222-2222-4222-8222-222222222204',
    '33333333-3333-4333-8333-333333333307',
    'confirmed',
    'paid',
    'sandbox',
    'pi_sandbox_seed_02',
    99.00,
    'Jordan Rivera',
    'attendee@eventflow.io',
    NOW() - INTERVAL '35 days',
    NOW() - INTERVAL '35 days'
  )
ON CONFLICT (booking_reference) DO NOTHING;

INSERT INTO booking_items (id, booking_id, ticket_type_id, quantity, unit_price, subtotal) VALUES
  ('66666666-6666-4666-8666-666666666601', '55555555-5555-4555-8555-555555555501', '44444444-4444-4444-8444-444444444401', 1, 199.00, 199.00),
  ('66666666-6666-4666-8666-666666666602', '55555555-5555-4555-8555-555555555502', '44444444-4444-4444-8444-444444444413', 1, 99.00, 99.00)
ON CONFLICT DO NOTHING;

-- Sample Tickets (token_hash corresponds to SHA-256 of raw secret tokens)
-- Seeded demo token 1 raw: ef_seed_token_demo_upcoming_001 -> sha256
INSERT INTO tickets (
  id, ticket_code, token_hash, booking_id, booking_item_id, event_id, ticket_type_id,
  user_id, holder_name, holder_email, status, checked_in_at
) VALUES
  (
    '77777777-7777-4777-8777-777777777701',
    'EF-TKT-SEED01',
    'b4f3d58e9b5c341d73c0f8f7be7e6a8f131284e01c8b3f6f420f8892c3aa1101',
    '55555555-5555-4555-8555-555555555501',
    '66666666-6666-4666-8666-666666666601',
    '33333333-3333-4333-8333-333333333301',
    '44444444-4444-4444-8444-444444444401',
    '22222222-2222-4222-8222-222222222204',
    'Jordan Rivera',
    'attendee@eventflow.io',
    'valid',
    NULL
  ),
  (
    '77777777-7777-4777-8777-777777777702',
    'EF-TKT-SEED02',
    'c5e4e69fa6d352e84d1a9f8cf8f8b9a0242395f12d9c4a7a531a99a3d4bb2202',
    '55555555-5555-4555-8555-555555555502',
    '66666666-6666-4666-8666-666666666602',
    '33333333-3333-4333-8333-333333333307',
    '44444444-4444-4444-8444-444444444413',
    '22222222-2222-4222-8222-222222222204',
    'Jordan Rivera',
    'attendee@eventflow.io',
    'checked_in',
    NOW() - INTERVAL '30 days'
  )
ON CONFLICT (ticket_code) DO NOTHING;

INSERT INTO check_ins (id, ticket_id, event_id, scanned_by, scan_method, gate, checked_in_at) VALUES
  ('88888888-8888-4888-8888-888888888801', '77777777-7777-4777-8777-777777777702', '33333333-3333-4333-8333-333333333307', '22222222-2222-4222-8222-222222222202', 'qr_camera', 'North Gate', NOW() - INTERVAL '30 days')
ON CONFLICT (ticket_id) DO NOTHING;

INSERT INTO favorites (user_id, event_id) VALUES
  ('22222222-2222-4222-8222-222222222204', '33333333-3333-4333-8333-333333333302'),
  ('22222222-2222-4222-8222-222222222204', '33333333-3333-4333-8333-333333333303')
ON CONFLICT (user_id, event_id) DO NOTHING;

INSERT INTO reviews (event_id, user_id, rating, comment) VALUES
  ('33333333-3333-4333-8333-333333333307', '22222222-2222-4222-8222-222222222204', 5, 'Outstanding hands-on security labs and super fast QR check-in at the door!')
ON CONFLICT (event_id, user_id) DO NOTHING;

INSERT INTO notifications (user_id, type, title, message, link) VALUES
  ('22222222-2222-4222-8222-222222222204', 'booking_confirmed', 'Booking Confirmed: Global AI & Cloud Summit 2027', 'Your booking EF-2026-884101 is confirmed and your digital QR ticket is ready.', '/dashboard/tickets'),
  ('22222222-2222-4222-8222-222222222202', 'new_booking', 'New Ticket Sold', 'Jordan Rivera booked 1x General Admission for Global AI & Cloud Summit 2027.', '/organizer/bookings'),
  ('22222222-2222-4222-8222-222222222201', 'event_pending', 'Event Awaiting Approval', 'Sunrise Rooftop Mobility & Mindfulness was submitted for moderation review.', '/admin/events')
ON CONFLICT DO NOTHING;
