const projectRef = 'plzmuhnadkzxbtvjwjbu';
const token = process.env.SUPABASE_ACCESS_TOKEN || '';

const sql = `
-- 1. Manual Open/Closed Toggle
ALTER TABLE public.salons ADD COLUMN IF NOT EXISTS is_open_manual BOOLEAN DEFAULT TRUE;

-- 2. Service & Product Images
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS image_url TEXT;

-- 3. Commission & Fees for Barbers
ALTER TABLE public.barbers ADD COLUMN IF NOT EXISTS commission_rate NUMERIC DEFAULT 0;
ALTER TABLE public.barbers ADD COLUMN IF NOT EXISTS monthly_fee NUMERIC DEFAULT 0;
`;

async function run() {
  console.log('Running schema updates for new features...');
  const res = await fetch('https://api.supabase.com/v1/projects/' + projectRef + '/database/query', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql }),
  });
  const data = await res.json();
  console.log(res.ok ? '✅ Schema updated!' : '❌ Error:', JSON.stringify(data, null, 2));
}
run();
