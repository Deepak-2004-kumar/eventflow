-- Migration 003: Row-Level Security (RLS) Policies for Supabase
-- Safely enables RLS on all tables and applies Supabase auth policies when Supabase's auth schema is present.

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizer_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE refresh_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE newsletter_subscribers ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'auth') THEN
    -- Public read for active categories and published events
    EXECUTE 'DROP POLICY IF EXISTS categories_public_read ON categories';
    EXECUTE 'CREATE POLICY categories_public_read ON categories FOR SELECT USING (is_active = TRUE)';

    EXECUTE 'DROP POLICY IF EXISTS events_public_read ON events';
    EXECUTE 'CREATE POLICY events_public_read ON events FOR SELECT USING (status = ''published'' OR organizer_id = auth.uid())';

    EXECUTE 'DROP POLICY IF EXISTS ticket_types_public_read ON ticket_types';
    EXECUTE 'CREATE POLICY ticket_types_public_read ON ticket_types FOR SELECT USING (
      EXISTS (SELECT 1 FROM events e WHERE e.id = ticket_types.event_id AND (e.status = ''published'' OR e.organizer_id = auth.uid()))
    )';

    EXECUTE 'DROP POLICY IF EXISTS profiles_self_read ON profiles';
    EXECUTE 'CREATE POLICY profiles_self_read ON profiles FOR SELECT USING (id = auth.uid())';

    EXECUTE 'DROP POLICY IF EXISTS bookings_owner_read ON bookings';
    EXECUTE 'CREATE POLICY bookings_owner_read ON bookings FOR SELECT USING (user_id = auth.uid())';

    EXECUTE 'DROP POLICY IF EXISTS tickets_owner_read ON tickets';
    EXECUTE 'CREATE POLICY tickets_owner_read ON tickets FOR SELECT USING (user_id = auth.uid())';

    EXECUTE 'DROP POLICY IF EXISTS favorites_owner_all ON favorites';
    EXECUTE 'CREATE POLICY favorites_owner_all ON favorites FOR ALL USING (user_id = auth.uid())';

    EXECUTE 'DROP POLICY IF EXISTS notifications_owner_all ON notifications';
    EXECUTE 'CREATE POLICY notifications_owner_all ON notifications FOR ALL USING (user_id = auth.uid())';
  END IF;
END $$;
