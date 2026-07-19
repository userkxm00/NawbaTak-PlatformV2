-- Enable RLS
ALTER TABLE license_keys ENABLE ROW LEVEL SECURITY;

-- SECURITY: Remove old permissive policies that allowed browsing all keys
DROP POLICY IF EXISTS "Allow public read for license validation" ON license_keys;
DROP POLICY IF EXISTS "license: anon validates" ON license_keys;
DROP POLICY IF EXISTS "license: auth reads active" ON license_keys;

-- Auth users can only look up a key they already know (passed via header)
CREATE POLICY "license: auth validates by key"
ON license_keys
FOR SELECT
TO authenticated
USING (is_active = true AND key = current_setting('request.headers', true)::json->>'x-license-key');

-- Anon can NOT browse license keys — validation happens through apply_license_to_salon RPC (SECURITY DEFINER)
-- No anon policy needed. The RPC runs with elevated privileges.

GRANT SELECT ON license_keys TO authenticated;
-- Revoke anon access (was previously granted)
REVOKE ALL ON license_keys FROM anon;
