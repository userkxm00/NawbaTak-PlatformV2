-- Grant admin role full access to all tables needed by the super admin panel.
-- All policies use get_my_role() which is already defined with SECURITY DEFINER.

-- salons: admins can read/update any salon
DROP POLICY IF EXISTS "admin full access salons" ON salons;
CREATE POLICY "admin full access salons" ON salons FOR ALL TO authenticated
  USING (get_my_role() = 'admin')
  WITH CHECK (get_my_role() = 'admin');

-- profiles: admins can read all profiles
DROP POLICY IF EXISTS "admin read all profiles" ON profiles;
CREATE POLICY "admin read all profiles" ON profiles FOR SELECT TO authenticated
  USING (get_my_role() = 'admin');

-- subscriptions: admins can read/update all subscriptions
DROP POLICY IF EXISTS "admin full access subscriptions" ON subscriptions;
CREATE POLICY "admin full access subscriptions" ON subscriptions FOR ALL TO authenticated
  USING (get_my_role() = 'admin')
  WITH CHECK (get_my_role() = 'admin');

-- notifications: admins can insert notifications for any user
DROP POLICY IF EXISTS "admin insert notifications" ON notifications;
CREATE POLICY "admin insert notifications" ON notifications FOR INSERT TO authenticated
  WITH CHECK (get_my_role() = 'admin');

DROP POLICY IF EXISTS "admin read notifications" ON notifications;
CREATE POLICY "admin read notifications" ON notifications FOR SELECT TO authenticated
  USING (get_my_role() = 'admin');

-- platform_settings: admins can read/write
DROP POLICY IF EXISTS "admin full access platform_settings" ON platform_settings;
CREATE POLICY "admin full access platform_settings" ON platform_settings FOR ALL TO authenticated
  USING (get_my_role() = 'admin')
  WITH CHECK (get_my_role() = 'admin');

-- appointments: admins can read all (for stats)
DROP POLICY IF EXISTS "admin read all appointments" ON appointments;
CREATE POLICY "admin read all appointments" ON appointments FOR SELECT TO authenticated
  USING (get_my_role() = 'admin');

-- queue_entries: admins can read all (for stats)
DROP POLICY IF EXISTS "admin read all queue_entries" ON queue_entries;
CREATE POLICY "admin read all queue_entries" ON queue_entries FOR SELECT TO authenticated
  USING (get_my_role() = 'admin');
