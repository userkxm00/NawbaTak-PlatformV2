-- Error log table for salon creation failures
-- Stores anonymized failure events for monitoring slug collision trends
CREATE TABLE IF NOT EXISTS salon_creation_errors (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  error_code  TEXT,
  error_msg   TEXT,
  name_hash   TEXT NOT NULL,
  attempt     INTEGER NOT NULL DEFAULT 1,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE salon_creation_errors ENABLE ROW LEVEL SECURITY;

-- Authenticated users can insert (mobile app writes with user session)
CREATE POLICY "auth_insert_salon_errors" ON salon_creation_errors
  FOR INSERT TO authenticated WITH CHECK (true);

-- Only admins can read the logs
CREATE POLICY "admin_read_salon_errors" ON salon_creation_errors
  FOR SELECT
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
