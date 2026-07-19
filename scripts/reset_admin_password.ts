import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Manual env load because tsx/node might not pick it up automatically
const envPath = path.join(process.cwd(), '.env.local');
const envConfig = dotenv.parse(fs.readFileSync(envPath));
for (const k in envConfig) { process.env[k] = envConfig[k]; }

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

async function resetPassword() {
  const email = 'admin@nawbatak.dz';
  const newPassword = process.argv[2];

  if (!newPassword) {
    console.error('Usage: tsx scripts/reset_admin_password.ts <new_password>');
    return;
  }

  console.log(`Searching for user: ${email}...`);
  
  const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
  
  if (listError) {
    console.error('Error listing users:', listError);
    return;
  }

  const user = users.find(u => u.email === email);

  if (!user) {
    console.error(`User ${email} not found.`);
    return;
  }

  console.log(`Found user ID: ${user.id}. Updating password...`);

  const { data, error } = await supabase.auth.admin.updateUserById(
    user.id,
    { password: newPassword }
  );

  if (error) {
    console.error('Error updating password:', error);
  } else {
    console.log('Password updated successfully! 🎉');
  }
}

resetPassword();
