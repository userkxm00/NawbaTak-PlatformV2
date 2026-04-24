-- Link salons to the license key that activated them
ALTER TABLE salons
  ADD COLUMN IF NOT EXISTS license_key_id UUID REFERENCES license_keys(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS salons_license_key_id_idx ON salons (license_key_id);
