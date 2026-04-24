-- RPC: apply_license_to_salon
-- Validates a license key, atomically increments its usage count,
-- and applies the subscription plan/dates to the salon.
-- SECURITY DEFINER ensures the used_count increment is trusted server-side.
CREATE OR REPLACE FUNCTION apply_license_to_salon(p_salon_id UUID, p_key TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_key RECORD;
  v_ends_at TIMESTAMPTZ;
BEGIN
  -- Verify the calling user owns this salon
  IF NOT EXISTS (
    SELECT 1 FROM salons WHERE id = p_salon_id AND owner_id = auth.uid()
  ) THEN
    RETURN jsonb_build_object('success', false, 'error', 'غير مصرح');
  END IF;

  -- Lock the key row and validate it
  SELECT * INTO v_key
  FROM license_keys
  WHERE key = upper(trim(p_key))
    AND is_active = true
    AND used_count < max_uses
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'مفتاح الترخيص غير صالح أو منتهي');
  END IF;

  -- Calculate subscription end date
  IF v_key.is_lifetime THEN
    v_ends_at := NULL;
  ELSIF v_key.duration_days IS NOT NULL THEN
    v_ends_at := NOW() + (v_key.duration_days || ' days')::INTERVAL;
  ELSE
    v_ends_at := NULL;
  END IF;

  -- Atomically increment used_count
  UPDATE license_keys
  SET used_count = used_count + 1
  WHERE id = v_key.id;

  -- Apply license to the salon
  UPDATE salons
  SET
    license_key_id      = v_key.id,
    subscription_plan   = v_key.plan::subscription_plan,
    trial_ends_at       = NULL,
    subscription_ends_at = v_ends_at
  WHERE id = p_salon_id;

  RETURN jsonb_build_object(
    'success',  true,
    'plan',     v_key.plan,
    'ends_at',  v_ends_at,
    'lifetime', v_key.is_lifetime
  );
END;
$$;
