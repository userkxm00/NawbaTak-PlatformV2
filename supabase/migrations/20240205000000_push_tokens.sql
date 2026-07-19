-- Push notification tokens table
-- Stores Expo push tokens for each user/device pair
CREATE TABLE IF NOT EXISTS push_tokens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  expo_token  TEXT NOT NULL,
  platform    TEXT NOT NULL DEFAULT 'unknown', -- 'ios' | 'android' | 'web'
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, expo_token)
);

ALTER TABLE push_tokens ENABLE ROW LEVEL SECURITY;

-- Users can insert their own tokens
CREATE POLICY "users_insert_own_push_tokens" ON push_tokens
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Users can read their own tokens
CREATE POLICY "users_read_own_push_tokens" ON push_tokens
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- Users can delete their own tokens (logout / unregister)
CREATE POLICY "users_delete_own_push_tokens" ON push_tokens
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- Admins can read all tokens (for broadcast)
CREATE POLICY "admin_read_all_push_tokens" ON push_tokens
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
