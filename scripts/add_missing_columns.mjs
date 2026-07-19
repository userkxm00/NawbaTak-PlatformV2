const projectRef = 'plzmuhnadkzxbtvjwjbu';
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!token) {
  console.error('❌ Error: SUPABASE_ACCESS_TOKEN environment variable is missing.');
  process.exit(1);
}

const sql = `
-- Add missing loyalty columns to salons
ALTER TABLE public.salons ADD COLUMN IF NOT EXISTS baladiya text;
ALTER TABLE public.salons ADD COLUMN IF NOT EXISTS loyalty_enabled boolean DEFAULT false;
ALTER TABLE public.salons ADD COLUMN IF NOT EXISTS points_per_service integer DEFAULT 1;
ALTER TABLE public.salons ADD COLUMN IF NOT EXISTS points_for_free_haircut integer DEFAULT 10;

-- Add missing loyalty_points to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS loyalty_points integer DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS onboarded boolean DEFAULT false;
`;

async function run() {
  console.log('Adding missing columns...');
  const res = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql }),
  });
  const data = await res.json();
  console.log(res.ok ? '✅ Columns added!' : '❌ Error:', JSON.stringify(data, null, 2));
}
run();
