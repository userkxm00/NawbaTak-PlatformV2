
import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function check() {
  const email = process.argv[2];
  if (!email) {
    console.error("Please provide an email address as a command-line argument.");
    process.exit(1);
  }
  
  console.log(`Checking status for provided email...`);

  // Check if there's any user with this email using the admin API
  const { data: { users }, error: uError } = await supabase.auth.admin.listUsers();
  
  if (uError) {
    console.error("Error listing users:", uError.message);
  } else {
    const user = users.find(u => u.email === email);
    if (user) {
      console.log("User found. Status:", {
        confirmed: !!user.email_confirmed_at,
        last_sign_in: user.last_sign_in_at ? "Available" : "Never"
      });
    } else {
      console.log("User NOT found in Auth.");
    }
  }
}

check();
