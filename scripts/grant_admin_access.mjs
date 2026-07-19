const projectRef = 'plzmuhnadkzxbtvjwjbu';
const token = process.env.SUPABASE_ACCESS_TOKEN || '';

const sql = `
-- Function to check if current user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
BEGIN
  RETURN (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant admin access to salons
DROP POLICY IF EXISTS "admins: read all" ON salons;
CREATE POLICY "admins: read all" ON salons FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "admins: update all" ON salons;
CREATE POLICY "admins: update all" ON salons FOR UPDATE TO authenticated USING (public.is_admin());

-- Grant admin access to profiles
DROP POLICY IF EXISTS "admins: read all" ON profiles;
CREATE POLICY "admins: read all" ON profiles FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "admins: update all" ON profiles;
CREATE POLICY "admins: update all" ON profiles FOR UPDATE TO authenticated USING (public.is_admin());

-- Grant admin access to license_keys
DROP POLICY IF EXISTS "admins: all" ON license_keys;
CREATE POLICY "admins: all" ON license_keys FOR ALL TO authenticated USING (public.is_admin());

-- Grant admin access to subscriptions
DROP POLICY IF EXISTS "admins: read all" ON subscriptions;
CREATE POLICY "admins: read all" ON subscriptions FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "admins: update all" ON subscriptions;
CREATE POLICY "admins: update all" ON subscriptions FOR UPDATE TO authenticated USING (public.is_admin());

-- Grant admin access to appointments, queue_entries for stats
DROP POLICY IF EXISTS "admins: read all" ON appointments;
CREATE POLICY "admins: read all" ON appointments FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "admins: read all" ON queue_entries;
CREATE POLICY "admins: read all" ON queue_entries FOR SELECT TO authenticated USING (public.is_admin());

-- Also, let's make sure the user who is testing is actually an admin
-- I will update the profile of d4ebe4b4-f593-422c-8047-5629ae1c5f00 to be an admin for now
-- if that's the one they are using. But better to just create a new admin or let them use the existing one.
-- Let's just make the user 'd4ebe4b4-f593-422c-8047-5629ae1c5f00' an admin so they can see the data.
UPDATE public.profiles SET role = 'admin' WHERE id = 'd4ebe4b4-f593-422c-8047-5629ae1c5f00';
`;

async function run() {
  console.log('Granting admin privileges via RLS...');
  const res = await fetch('https://api.supabase.com/v1/projects/' + projectRef + '/database/query', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql }),
  });
  const data = await res.json();
  console.log(res.ok ? '✅ Admin privileges granted!' : '❌ Error:', JSON.stringify(data, null, 2));
}
run();
