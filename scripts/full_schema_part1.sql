-- ============================================================
-- NawbaTak — FULL DATABASE SCHEMA (Part 1: Tables + Indexes)
-- Run this FIRST in SQL Editor on a fresh Supabase project
-- ============================================================

-- ENUMS
CREATE TYPE user_role AS ENUM ('customer', 'barber', 'admin');
CREATE TYPE language_code AS ENUM ('ar', 'fr', 'en');
CREATE TYPE subscription_plan AS ENUM ('trial', 'basic', 'pro', 'premium');
CREATE TYPE queue_status AS ENUM ('waiting', 'in_progress', 'done', 'cancelled', 'no_show');
CREATE TYPE appointment_status AS ENUM ('pending', 'confirmed', 'completed', 'cancelled', 'no_show');
CREATE TYPE booking_type AS ENUM ('queue', 'appointment');
CREATE TYPE notification_type AS ENUM ('queue_turn', 'appointment_reminder', 'booking_confirmed', 'promo');
CREATE TYPE notification_channel AS ENUM ('whatsapp', 'sms', 'push', 'in_app');
CREATE TYPE subscription_status AS ENUM ('active', 'expired', 'cancelled');
CREATE TYPE billing_cycle AS ENUM ('monthly', 'yearly');

-- 1. profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  phone text UNIQUE,
  avatar_url text,
  role user_role NOT NULL DEFAULT 'customer',
  language language_code NOT NULL DEFAULT 'ar',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. license_keys
CREATE TABLE public.license_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  plan text NOT NULL DEFAULT 'basic',
  duration_days integer,
  is_lifetime boolean NOT NULL DEFAULT false,
  max_uses integer NOT NULL DEFAULT 1,
  used_count integer NOT NULL DEFAULT 0,
  notes text,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  payment_id text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- 3. salons
CREATE TABLE public.salons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  name_ar text,
  name_fr text,
  slug text UNIQUE NOT NULL,
  description text,
  city text,
  wilaya text,
  address text,
  lat numeric(9,6),
  lng numeric(9,6),
  cover_image text,
  photos text[] DEFAULT '{}',
  working_hours jsonb DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  subscription_plan subscription_plan NOT NULL DEFAULT 'trial',
  trial_ends_at timestamptz,
  subscription_ends_at timestamptz,
  rating numeric(3,2) NOT NULL DEFAULT 0,
  total_reviews int NOT NULL DEFAULT 0,
  license_key_id uuid REFERENCES license_keys(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX salons_owner_id_idx ON public.salons(owner_id);
CREATE INDEX salons_city_idx ON public.salons(city);
CREATE INDEX salons_wilaya_idx ON public.salons(wilaya);
CREATE INDEX salons_is_active_idx ON public.salons(is_active);
CREATE INDEX salons_license_key_id_idx ON public.salons(license_key_id);

-- 4. barbers
CREATE TABLE public.barbers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES public.salons(id) ON DELETE CASCADE,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  name text NOT NULL,
  name_ar text,
  photo_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX barbers_salon_id_idx ON public.barbers(salon_id);

-- 5. services
CREATE TABLE public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES public.salons(id) ON DELETE CASCADE,
  name_ar text NOT NULL,
  name_fr text,
  name_en text,
  price numeric(10,2) NOT NULL DEFAULT 0,
  duration_minutes int NOT NULL DEFAULT 30,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX services_salon_id_idx ON public.services(salon_id);

-- 6. queue_entries
CREATE TABLE public.queue_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES public.salons(id) ON DELETE CASCADE,
  barber_id uuid REFERENCES public.barbers(id) ON DELETE SET NULL,
  customer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  customer_name text,
  customer_phone text,
  position int NOT NULL DEFAULT 1,
  status queue_status NOT NULL DEFAULT 'waiting',
  queue_date date NOT NULL DEFAULT current_date,
  joined_at timestamptz NOT NULL DEFAULT now(),
  called_at timestamptz,
  completed_at timestamptz
);
CREATE INDEX queue_entries_salon_id_idx ON public.queue_entries(salon_id);
CREATE INDEX queue_entries_customer_id_idx ON public.queue_entries(customer_id);
CREATE INDEX queue_entries_queue_date_idx ON public.queue_entries(queue_date);
CREATE INDEX queue_entries_status_idx ON public.queue_entries(status);

-- 7. appointments
CREATE TABLE public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES public.salons(id) ON DELETE CASCADE,
  barber_id uuid REFERENCES public.barbers(id) ON DELETE SET NULL,
  customer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  service_id uuid REFERENCES public.services(id) ON DELETE SET NULL,
  appointment_datetime timestamptz NOT NULL,
  duration_minutes int NOT NULL DEFAULT 30,
  status appointment_status NOT NULL DEFAULT 'pending',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX appointments_salon_id_idx ON public.appointments(salon_id);
CREATE INDEX appointments_customer_id_idx ON public.appointments(customer_id);
CREATE INDEX appointments_barber_id_idx ON public.appointments(barber_id);
CREATE INDEX appointments_datetime_idx ON public.appointments(appointment_datetime);

-- 8. reviews
CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES public.salons(id) ON DELETE CASCADE,
  barber_id uuid REFERENCES public.barbers(id) ON DELETE SET NULL,
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  booking_type booking_type NOT NULL,
  booking_id uuid NOT NULL,
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  barber_reply text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (customer_id, booking_type, booking_id)
);
CREATE INDEX reviews_salon_id_idx ON public.reviews(salon_id);
CREATE INDEX reviews_customer_id_idx ON public.reviews(customer_id);

-- 9. notifications
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  channel notification_channel NOT NULL DEFAULT 'in_app',
  is_read boolean NOT NULL DEFAULT false,
  sent_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_id_idx ON public.notifications(user_id);
CREATE INDEX notifications_is_read_idx ON public.notifications(is_read);

-- 10. subscriptions
CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES public.salons(id) ON DELETE CASCADE,
  plan subscription_plan NOT NULL,
  price_dzd numeric(10,2) NOT NULL,
  billing_cycle billing_cycle NOT NULL,
  status subscription_status NOT NULL DEFAULT 'active',
  chargily_payment_id text,
  started_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz
);
CREATE INDEX subscriptions_salon_id_idx ON public.subscriptions(salon_id);
CREATE INDEX subscriptions_status_idx ON public.subscriptions(status);

-- 11. platform_settings
CREATE TABLE public.platform_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 12. push_tokens
CREATE TABLE public.push_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  expo_token text NOT NULL,
  platform text NOT NULL DEFAULT 'unknown',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, expo_token)
);

-- 13. salon_creation_errors
CREATE TABLE public.salon_creation_errors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  error_code text,
  error_msg text,
  name_hash text NOT NULL,
  attempt integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 14. products
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES public.salons(id) ON DELETE CASCADE,
  name text NOT NULL,
  name_ar text,
  price integer NOT NULL DEFAULT 0,
  stock integer NOT NULL DEFAULT 0,
  photo_url text,
  category text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 15. sales
CREATE TABLE public.sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES public.salons(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  total_amount integer NOT NULL DEFAULT 0,
  payment_method text NOT NULL DEFAULT 'cash',
  created_at timestamptz DEFAULT now()
);

-- SEED: pricing config
INSERT INTO public.platform_settings (key, value) VALUES (
  'pricing',
  '{"basic":{"monthly":500,"yearly":5000},"pro":{"monthly":1200,"yearly":12000},"premium":{"monthly":2500,"yearly":25000}}'::jsonb
) ON CONFLICT (key) DO NOTHING;
