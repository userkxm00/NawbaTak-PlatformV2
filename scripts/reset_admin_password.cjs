const { createClient } = require('c:/Users/user0/Desktop/NawbaTak-Platform (1)/NawbaTak-Platform/lib/db/node_modules/@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

function loadEnv() {
    const envPath = path.join(process.cwd(), '.env.local');
    if (!fs.existsSync(envPath)) return;
    const content = fs.readFileSync(envPath, 'utf8');
    content.split('\n').forEach(line => {
        const [key, ...value] = line.split('=');
        if (key && value.length) {
            process.env[key.trim()] = value.join('=').trim().replace(/^"(.*)"$/, '$1');
        }
    });
}

loadEnv();

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function resetPassword() {
  const email = 'admin@nawbatak.dz';
  const newPassword = process.argv[2];

  if (!newPassword) {
    console.log('Usage: node scripts/reset_admin_password.cjs <new_password>');
    return;
  }

  console.log(`Updating password for: ${email}...`);
  
  const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
  if (listError) { console.error(listError); return; }

  const user = users.find(u => u.email === email);
  if (!user) { console.error('User not found'); return; }

  const { error } = await supabase.auth.admin.updateUserById(user.id, { password: newPassword });

  if (error) {
    console.error('Error:', error);
  } else {
    console.log('Password updated successfully! 🎉');
  }
}

resetPassword();
