const fs = require('fs');
const path = require('path');

// Simple manual .env parser
function loadEnv() {
    const envPath = path.join(process.cwd(), '.env');
    const content = fs.readFileSync(envPath, 'utf8');
    content.split('\n').forEach(line => {
        const [key, ...value] = line.split('=');
        if (key && value.length) {
            process.env[key.trim()] = value.join('=').trim().replace(/^"(.*)"$/, '$1');
        }
    });
}

loadEnv();

async function run() {
    const projectRef = process.env.SUPABASE_PROJECT_REF;
    const accessToken = process.env.SUPABASE_ACCESS_TOKEN;

    if (!projectRef || !accessToken) {
        console.error('Missing projectRef or accessToken');
        return;
    }

    const sqlPath = path.join(process.cwd(), 'scripts', 'create_missing_tables.sql');
    const query = fs.readFileSync(sqlPath, 'utf8');

    console.log(`Running SQL migration for project ${projectRef}...`);

    try {
        const response = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/query`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ query })
        });

        const data = await response.json();
        if (!response.ok) {
            console.error('Migration failed:', data);
        } else {
            console.log('Migration successful!', data);
        }
    } catch (err) {
        console.error('Request failed:', err);
    }
}

run();
