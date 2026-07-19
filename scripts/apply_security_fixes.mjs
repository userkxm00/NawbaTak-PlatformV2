const projectRef = 'plzmuhnadkzxbtvjwjbu';
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!token) {
  console.error('❌ Error: SUPABASE_ACCESS_TOKEN environment variable is missing.');
  process.exit(1);
}

const sql = `
-- Fix 1: Remove old permissive license key policies
DROP POLICY IF EXISTS "Allow public read for license validation" ON license_keys;
DROP POLICY IF EXISTS "license: anon validates" ON license_keys;
DROP POLICY IF EXISTS "license: auth reads active" ON license_keys;
DROP POLICY IF EXISTS "license: auth validates by key" ON license_keys;

-- Create secure policy: auth users can only look up a key they already know
CREATE POLICY "license: auth validates by key" ON public.license_keys
  FOR SELECT TO authenticated
  USING (is_active = true AND key = current_setting('request.headers', true)::json->>'x-license-key');

-- Revoke anon access
REVOKE ALL ON license_keys FROM anon;
GRANT SELECT ON license_keys TO authenticated;

-- Fix 2: Hardcode customer role in trigger (prevent privilege escalation)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, phone, full_name, role)
  VALUES (
    new.id, new.phone,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'customer'::user_role
  ) ON CONFLICT (id) DO UPDATE SET full_name = excluded.full_name;
  RETURN new;
END;
$$;
`;

async function run() {
  console.log('Applying security fixes to Supabase...');
  const res = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: sql }),
  });
  const data = await res.json();
  if (res.ok) {
    console.log('✅ Security fixes applied successfully!');
    console.log(JSON.stringify(data, null, 2));
  } else {
    console.error('❌ Error:', JSON.stringify(data, null, 2));
  }
}

run();
