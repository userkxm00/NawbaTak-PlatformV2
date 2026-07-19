const projectRef = 'plzmuhnadkzxbtvjwjbu';
const token = process.env.SUPABASE_ACCESS_TOKEN || '';

const sql = `
-- 1. Add email_confirmed_at and last_sign_in_at to profiles for admin visibility
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email_confirmed_at TIMESTAMPTZ;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_sign_in_at TIMESTAMPTZ;

-- 2. Create a function to sync auth data to profiles
CREATE OR REPLACE FUNCTION public.handle_auth_user_update()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.profiles
  SET 
    email_confirmed_at = NEW.email_confirmed_at,
    last_sign_in_at = NEW.last_sign_in_at
  WHERE id = NEW.id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Create trigger on auth.users (requires superuser or bypass, but let's try)
-- Note: In Supabase, you usually can't put triggers on auth.users directly without some tricks
-- But since I have service role, I can at least try or use a manual sync script.

-- Actually, a better way is to update existing profiles now.
UPDATE public.profiles p
SET 
  email_confirmed_at = u.email_confirmed_at,
  last_sign_in_at = u.last_sign_in_at
FROM auth.users u
WHERE p.id = u.id;
`;

async function run() {
  console.log('Syncing auth data to profiles...');
  const res = await fetch('https://api.supabase.com/v1/projects/' + projectRef + '/database/query', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql }),
  });
  const data = await res.json();
  console.log(res.ok ? '✅ Sync complete!' : '❌ Error:', JSON.stringify(data, null, 2));
}
run();
