-- License keys table for NawbaTak SaaS licensing system
CREATE TABLE IF NOT EXISTS license_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  plan TEXT NOT NULL DEFAULT 'basic',
  duration_days INTEGER,
  is_lifetime BOOLEAN NOT NULL DEFAULT false,
  max_uses INTEGER NOT NULL DEFAULT 1,
  used_count INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  payment_id TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE license_keys ENABLE ROW LEVEL SECURITY;

-- Admin: full control
CREATE POLICY "admin_manage_license_keys" ON license_keys
  FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Authenticated users: read active keys (for validation after signup)
CREATE POLICY "auth_read_valid_license_keys" ON license_keys
  FOR SELECT TO authenticated
  USING (is_active = true);

-- Anon users: read active keys (for validation before signup)
CREATE POLICY "anon_validate_license_keys" ON license_keys
  FOR SELECT TO anon
  USING (is_active = true AND used_count < max_uses);

-- platform_settings table (if not already exists)
CREATE TABLE IF NOT EXISTS platform_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT 'null',
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE platform_settings ENABLE ROW LEVEL SECURITY;

-- Admin: manage all settings
CREATE POLICY "admin_manage_platform_settings" ON platform_settings
  FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Everyone: read settings (for public pages: buy-license, login)
CREATE POLICY "public_read_platform_settings" ON platform_settings
  FOR SELECT USING (true);
