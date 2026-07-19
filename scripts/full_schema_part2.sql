-- ============================================================
-- NawbaTak — FULL DATABASE SCHEMA (Part 2: RLS + Functions + Views + Triggers)
-- Run this SECOND after Part 1
-- ============================================================

-- ══════════════════════════════════════════
-- ENABLE RLS ON ALL TABLES
-- ══════════════════════════════════════════
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.barbers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.queue_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.license_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salon_creation_errors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;

-- ══════════════════════════════════════════
-- HELPER FUNCTIONS
-- ══════════════════════════════════════════
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS user_role LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_salon_owner(salon_uuid uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT EXISTS (SELECT 1 FROM public.salons WHERE id = salon_uuid AND owner_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.is_barber_for_salon(salon_uuid uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.barbers
    WHERE salon_id = salon_uuid AND profile_id = auth.uid() AND is_active = true
  );
$$;

-- ══════════════════════════════════════════
-- RLS: profiles
-- ══════════════════════════════════════════
CREATE POLICY "profiles: users read own" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles: admin reads all" ON public.profiles FOR SELECT USING (public.get_my_role() = 'admin');
CREATE POLICY "profiles: users insert as customer" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id AND role = 'customer');
CREATE POLICY "profiles: admin inserts any" ON public.profiles FOR INSERT WITH CHECK (public.get_my_role() = 'admin');
CREATE POLICY "profiles: users update no role change" ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()));
CREATE POLICY "profiles: admin updates any" ON public.profiles FOR UPDATE USING (public.get_my_role() = 'admin');

-- ══════════════════════════════════════════
-- RLS: salons
-- ══════════════════════════════════════════
CREATE POLICY "salons: public read active" ON public.salons FOR SELECT USING (is_active = true);
CREATE POLICY "salons: owner reads own" ON public.salons FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "salons: owner inserts" ON public.salons FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "salons: owner updates own" ON public.salons FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "salons: admin full" ON public.salons FOR ALL USING (public.get_my_role() = 'admin') WITH CHECK (public.get_my_role() = 'admin');

-- ══════════════════════════════════════════
-- RLS: barbers
-- ══════════════════════════════════════════
CREATE POLICY "barbers: public read" ON public.barbers FOR SELECT USING (true);
CREATE POLICY "barbers: owner manages" ON public.barbers FOR ALL
  USING (public.is_salon_owner(salon_id)) WITH CHECK (public.is_salon_owner(salon_id));

-- ══════════════════════════════════════════
-- RLS: services
-- ══════════════════════════════════════════
CREATE POLICY "services: public read" ON public.services FOR SELECT USING (true);
CREATE POLICY "services: owner reads all" ON public.services FOR SELECT USING (public.is_salon_owner(salon_id));
CREATE POLICY "services: owner manages" ON public.services FOR ALL
  USING (public.is_salon_owner(salon_id)) WITH CHECK (public.is_salon_owner(salon_id));

-- ══════════════════════════════════════════
-- RLS: queue_entries
-- ══════════════════════════════════════════
CREATE POLICY "queue: customer reads own" ON public.queue_entries FOR SELECT USING (auth.uid() = customer_id);
CREATE POLICY "queue: barber/owner reads" ON public.queue_entries FOR SELECT
  USING (public.is_salon_owner(salon_id) OR public.is_barber_for_salon(salon_id));
CREATE POLICY "queue: customer inserts own" ON public.queue_entries FOR INSERT WITH CHECK (auth.uid() = customer_id);
CREATE POLICY "queue: anon walk-in" ON public.queue_entries FOR INSERT WITH CHECK (customer_id IS NULL);
CREATE POLICY "queue: customer cancels own" ON public.queue_entries FOR UPDATE
  USING (auth.uid() = customer_id AND status = 'waiting')
  WITH CHECK (customer_id = auth.uid() AND status = 'cancelled'
    AND salon_id = (SELECT q.salon_id FROM public.queue_entries q WHERE q.id = queue_entries.id)
    AND queue_date = (SELECT q.queue_date FROM public.queue_entries q WHERE q.id = queue_entries.id));
CREATE POLICY "queue: barber/owner manages" ON public.queue_entries FOR UPDATE
  USING (public.is_salon_owner(salon_id) OR public.is_barber_for_salon(salon_id));
CREATE POLICY "queue: admin reads all" ON public.queue_entries FOR SELECT USING (public.get_my_role() = 'admin');

-- ══════════════════════════════════════════
-- RLS: appointments
-- ══════════════════════════════════════════
CREATE POLICY "appt: customer reads own" ON public.appointments FOR SELECT USING (auth.uid() = customer_id);
CREATE POLICY "appt: barber/owner reads" ON public.appointments FOR SELECT
  USING (public.is_salon_owner(salon_id) OR public.is_barber_for_salon(salon_id));
CREATE POLICY "appt: admin reads all" ON public.appointments FOR SELECT USING (public.get_my_role() = 'admin');
CREATE POLICY "appt: customer inserts own" ON public.appointments FOR INSERT WITH CHECK (auth.uid() = customer_id);
CREATE POLICY "appt: customer cancels pending" ON public.appointments FOR UPDATE
  USING (auth.uid() = customer_id AND status = 'pending')
  WITH CHECK (customer_id = auth.uid() AND status = 'cancelled'
    AND salon_id = (SELECT a.salon_id FROM public.appointments a WHERE a.id = appointments.id)
    AND barber_id = (SELECT a.barber_id FROM public.appointments a WHERE a.id = appointments.id)
    AND appointment_datetime = (SELECT a.appointment_datetime FROM public.appointments a WHERE a.id = appointments.id));
CREATE POLICY "appt: barber/owner manages" ON public.appointments FOR UPDATE
  USING (public.is_salon_owner(salon_id) OR public.is_barber_for_salon(salon_id));

-- ══════════════════════════════════════════
-- RLS: reviews
-- ══════════════════════════════════════════
CREATE POLICY "reviews: public read" ON public.reviews FOR SELECT USING (true);
CREATE POLICY "reviews: customer creates" ON public.reviews FOR INSERT WITH CHECK (auth.uid() = customer_id);
CREATE POLICY "reviews: owner replies" ON public.reviews FOR UPDATE USING (public.is_salon_owner(salon_id));

-- ══════════════════════════════════════════
-- RLS: notifications
-- ══════════════════════════════════════════
CREATE POLICY "notif: user reads own" ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "notif: user marks read" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "notif: admin inserts" ON public.notifications FOR INSERT WITH CHECK (public.get_my_role() = 'admin');
CREATE POLICY "notif: admin reads" ON public.notifications FOR SELECT USING (public.get_my_role() = 'admin');

-- ══════════════════════════════════════════
-- RLS: subscriptions
-- ══════════════════════════════════════════
CREATE POLICY "subs: owner reads own" ON public.subscriptions FOR SELECT USING (public.is_salon_owner(salon_id));
CREATE POLICY "subs: admin full" ON public.subscriptions FOR ALL
  USING (public.get_my_role() = 'admin') WITH CHECK (public.get_my_role() = 'admin');

-- ══════════════════════════════════════════
-- RLS: platform_settings
-- ══════════════════════════════════════════
CREATE POLICY "settings: public reads" ON public.platform_settings FOR SELECT USING (true);
CREATE POLICY "settings: admin manages" ON public.platform_settings FOR ALL
  USING (public.get_my_role() = 'admin') WITH CHECK (public.get_my_role() = 'admin');

-- ══════════════════════════════════════════
-- RLS: license_keys
-- ══════════════════════════════════════════
CREATE POLICY "license: admin manages" ON public.license_keys FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
-- Auth users can only look up a specific key they already know
CREATE POLICY "license: auth validates by key" ON public.license_keys
  FOR SELECT TO authenticated
  USING (is_active = true AND key = current_setting('request.headers', true)::json->>'x-license-key');
-- Anon can NOT browse license keys at all — validation goes through apply_license_to_salon RPC
GRANT SELECT ON license_keys TO authenticated;

-- ══════════════════════════════════════════
-- RLS: push_tokens
-- ══════════════════════════════════════════
CREATE POLICY "push: user inserts own" ON public.push_tokens FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "push: user reads own" ON public.push_tokens FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "push: user deletes own" ON public.push_tokens FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "push: admin reads all" ON public.push_tokens FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- ══════════════════════════════════════════
-- RLS: salon_creation_errors
-- ══════════════════════════════════════════
CREATE POLICY "errors: auth inserts" ON public.salon_creation_errors FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "errors: admin reads" ON public.salon_creation_errors FOR SELECT
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- ══════════════════════════════════════════
-- RLS: products
-- ══════════════════════════════════════════
CREATE POLICY "products: barbers manage" ON public.products FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM salons s WHERE s.id = products.salon_id AND s.owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM barbers b WHERE b.salon_id = products.salon_id AND b.profile_id = auth.uid()));
CREATE POLICY "products: public read" ON public.products FOR SELECT TO authenticated USING (true);

-- ══════════════════════════════════════════
-- RLS: sales
-- ══════════════════════════════════════════
CREATE POLICY "sales: barbers manage" ON public.sales FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM salons s WHERE s.id = sales.salon_id AND s.owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM barbers b WHERE b.salon_id = sales.salon_id AND b.profile_id = auth.uid()));

-- ══════════════════════════════════════════
-- VIEW: queue_salon_summary (sanitized, no PII)
-- ══════════════════════════════════════════
CREATE OR REPLACE VIEW public.queue_salon_summary WITH (security_invoker = true) AS
  SELECT salon_id, queue_date,
    count(*) FILTER (WHERE status = 'waiting') AS waiting_count,
    count(*) FILTER (WHERE status = 'in_progress') AS in_progress_count,
    min(position) FILTER (WHERE status = 'waiting') AS min_position
  FROM public.queue_entries
  WHERE queue_date = current_date
  GROUP BY salon_id, queue_date;
GRANT SELECT ON public.queue_salon_summary TO anon, authenticated;

-- ══════════════════════════════════════════
-- RPC: promote_self_to_barber
-- ══════════════════════════════════════════
CREATE OR REPLACE FUNCTION promote_self_to_barber()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE profiles SET role = 'barber' WHERE id = auth.uid() AND role = 'customer';
END;
$$;
GRANT EXECUTE ON FUNCTION promote_self_to_barber() TO authenticated;

-- ══════════════════════════════════════════
-- RPC: advance_queue
-- ══════════════════════════════════════════
CREATE OR REPLACE FUNCTION advance_queue(p_salon_id uuid, p_current_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_next_id uuid; v_idx int := 1; v_entry record;
BEGIN
  UPDATE queue_entries SET status = 'done', completed_at = now()
  WHERE id = p_current_id AND salon_id = p_salon_id;

  SELECT id INTO v_next_id FROM queue_entries
  WHERE salon_id = p_salon_id AND status = 'waiting' ORDER BY position ASC LIMIT 1;

  IF v_next_id IS NOT NULL THEN
    UPDATE queue_entries SET status = 'in_progress', called_at = now() WHERE id = v_next_id;
  END IF;

  FOR v_entry IN SELECT id FROM queue_entries WHERE salon_id = p_salon_id AND status = 'waiting' ORDER BY position ASC
  LOOP
    UPDATE queue_entries SET position = v_idx WHERE id = v_entry.id;
    v_idx := v_idx + 1;
  END LOOP;
END;
$$;
GRANT EXECUTE ON FUNCTION advance_queue(uuid, uuid) TO authenticated;

-- ══════════════════════════════════════════
-- RPC: apply_license_to_salon
-- ══════════════════════════════════════════
CREATE OR REPLACE FUNCTION apply_license_to_salon(p_salon_id uuid, p_key text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_key RECORD; v_ends_at timestamptz;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM salons WHERE id = p_salon_id AND owner_id = auth.uid()) THEN
    RETURN jsonb_build_object('success', false, 'error', 'غير مصرح');
  END IF;

  SELECT * INTO v_key FROM license_keys
  WHERE key = upper(trim(p_key)) AND is_active = true AND used_count < max_uses FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'مفتاح غير صالح');
  END IF;

  IF v_key.is_lifetime THEN v_ends_at := NULL;
  ELSIF v_key.duration_days IS NOT NULL THEN v_ends_at := NOW() + (v_key.duration_days || ' days')::INTERVAL;
  ELSE v_ends_at := NULL;
  END IF;

  UPDATE license_keys SET used_count = used_count + 1 WHERE id = v_key.id;
  UPDATE salons SET license_key_id = v_key.id, subscription_plan = v_key.plan::subscription_plan,
    trial_ends_at = NULL, subscription_ends_at = v_ends_at WHERE id = p_salon_id;

  RETURN jsonb_build_object('success', true, 'plan', v_key.plan, 'ends_at', v_ends_at, 'lifetime', v_key.is_lifetime);
END;
$$;

-- ══════════════════════════════════════════
-- TRIGGER: auto-create profile on signup
-- ══════════════════════════════════════════
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- SECURITY: Always hardcode 'customer' role. Never trust user metadata for role assignment.
  -- Admin/barber roles must be granted through secure admin interface or promote_self_to_barber() RPC.
  INSERT INTO public.profiles (id, phone, full_name, role)
  VALUES (
    new.id, new.phone,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'customer'::user_role
  ) ON CONFLICT (id) DO UPDATE SET full_name = excluded.full_name;
  RETURN new;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ══════════════════════════════════════════
-- REALTIME
-- ══════════════════════════════════════════
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND tablename='queue_entries') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.queue_entries;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND tablename='notifications') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND tablename='appointments') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.appointments;
  END IF;
END;
$$;

-- ══════════════════════════════════════════
-- GRANTS
-- ══════════════════════════════════════════
GRANT ALL ON public.products TO authenticated;
GRANT ALL ON public.sales TO authenticated;
GRANT ALL ON public.products TO service_role;
GRANT ALL ON public.sales TO service_role;

-- ══════════════════════════════════════════
-- ADMIN ACCOUNT AUTO-CREATION
-- ══════════════════════════════════════════
-- Creates the super admin user (admin@nawbatak.dz)
-- ⚠️ IMPORTANT: Change the password after first login!
-- ⚠️ Run this ONLY ONCE on a fresh database
-- ══════════════════════════════════════════

DO $$
DECLARE
  v_admin_id uuid;
  v_random_pass text;
BEGIN
  SELECT id INTO v_admin_id FROM auth.users WHERE email = 'admin@nawbatak.dz';

  IF v_admin_id IS NULL THEN
    -- Generate a random 24-char password (no hardcoded secrets in source)
    v_random_pass := encode(gen_random_bytes(18), 'base64');

    INSERT INTO auth.users (
      id, instance_id, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, role, aud,
      created_at, updated_at, confirmation_token, recovery_token
    ) VALUES (
      gen_random_uuid(), '00000000-0000-0000-0000-000000000000',
      'admin@nawbatak.dz', crypt(v_random_pass, gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Super Admin"}'::jsonb,
      'authenticated', 'authenticated', now(), now(), '', ''
    ) RETURNING id INTO v_admin_id;

    INSERT INTO public.profiles (id, full_name, role, language)
    VALUES (v_admin_id, 'Super Admin', 'admin', 'ar')
    ON CONFLICT (id) DO UPDATE SET role = 'admin';

    -- Password shown ONCE in SQL output — copy it immediately then reset via dashboard
    RAISE NOTICE '✅ Admin created: admin@nawbatak.dz | temp password: %', v_random_pass;
    RAISE NOTICE '⚠️ CHANGE THIS PASSWORD IMMEDIATELY via /admin/settings or Supabase dashboard!';
  ELSE
    UPDATE public.profiles SET role = 'admin' WHERE id = v_admin_id;
    RAISE NOTICE '⚠️ Admin already exists, role confirmed';
  END IF;
END;
$$;

-- ✅ DONE! Database fully configured.
-- 15 tables, 50+ RLS policies, 7 RPCs, 1 view, 1 trigger, realtime on 3 tables
-- 🔐 Admin: admin@nawbatak.dz (temp password shown in RAISE NOTICE output — copy it!)
