-- ============================================================
-- NawbaTak — Initial Schema Migration
-- ============================================================
-- Creates all 9 tables with enums, foreign keys, RLS policies
-- ============================================================

-- ──────────────────────────────────────────
-- ENUMS
-- ──────────────────────────────────────────

create type user_role as enum ('customer', 'barber', 'admin');
create type language_code as enum ('ar', 'fr', 'en');
create type subscription_plan as enum ('trial', 'basic', 'pro', 'premium');
create type queue_status as enum ('waiting', 'in_progress', 'done', 'cancelled', 'no_show');
create type appointment_status as enum ('pending', 'confirmed', 'completed', 'cancelled', 'no_show');
create type booking_type as enum ('queue', 'appointment');
create type notification_type as enum ('queue_turn', 'appointment_reminder', 'booking_confirmed', 'promo');
create type notification_channel as enum ('whatsapp', 'sms', 'push', 'in_app');
create type subscription_status as enum ('active', 'expired', 'cancelled');
create type billing_cycle as enum ('monthly', 'yearly');

-- ──────────────────────────────────────────
-- TABLE: profiles (extends auth.users)
-- ──────────────────────────────────────────

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  phone       text unique,
  avatar_url  text,
  role        user_role not null default 'customer',
  language    language_code not null default 'ar',
  created_at  timestamptz not null default now()
);

-- ──────────────────────────────────────────
-- TABLE: salons
-- ──────────────────────────────────────────

create table public.salons (
  id                    uuid primary key default gen_random_uuid(),
  owner_id              uuid not null references public.profiles (id) on delete cascade,
  name                  text not null,
  name_ar               text,
  name_fr               text,
  slug                  text unique not null,
  description           text,
  city                  text,
  wilaya                text,
  address               text,
  lat                   numeric(9, 6),
  lng                   numeric(9, 6),
  cover_image           text,
  photos                text[] default '{}',
  working_hours         jsonb default '{}',
  is_active             boolean not null default true,
  subscription_plan     subscription_plan not null default 'trial',
  trial_ends_at         timestamptz,
  subscription_ends_at  timestamptz,
  rating                numeric(3, 2) not null default 0,
  total_reviews         int not null default 0,
  created_at            timestamptz not null default now()
);

create index salons_owner_id_idx on public.salons (owner_id);
create index salons_city_idx on public.salons (city);
create index salons_wilaya_idx on public.salons (wilaya);
create index salons_is_active_idx on public.salons (is_active);

-- ──────────────────────────────────────────
-- TABLE: barbers
-- ──────────────────────────────────────────

create table public.barbers (
  id         uuid primary key default gen_random_uuid(),
  salon_id   uuid not null references public.salons (id) on delete cascade,
  profile_id uuid references public.profiles (id) on delete set null,
  name       text not null,
  name_ar    text,
  photo_url  text,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

create index barbers_salon_id_idx on public.barbers (salon_id);

-- ──────────────────────────────────────────
-- TABLE: services
-- ──────────────────────────────────────────

create table public.services (
  id                uuid primary key default gen_random_uuid(),
  salon_id          uuid not null references public.salons (id) on delete cascade,
  name_ar           text not null,
  name_fr           text,
  name_en           text,
  price             numeric(10, 2) not null default 0,
  duration_minutes  int not null default 30,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now()
);

create index services_salon_id_idx on public.services (salon_id);

-- ──────────────────────────────────────────
-- TABLE: queue_entries
-- ──────────────────────────────────────────

create table public.queue_entries (
  id              uuid primary key default gen_random_uuid(),
  salon_id        uuid not null references public.salons (id) on delete cascade,
  barber_id       uuid references public.barbers (id) on delete set null,
  customer_id     uuid references public.profiles (id) on delete set null,
  customer_name   text,
  customer_phone  text,
  position        int not null default 1,
  status          queue_status not null default 'waiting',
  queue_date      date not null default current_date,
  joined_at       timestamptz not null default now(),
  called_at       timestamptz,
  completed_at    timestamptz
);

create index queue_entries_salon_id_idx on public.queue_entries (salon_id);
create index queue_entries_customer_id_idx on public.queue_entries (customer_id);
create index queue_entries_queue_date_idx on public.queue_entries (queue_date);
create index queue_entries_status_idx on public.queue_entries (status);

-- ──────────────────────────────────────────
-- TABLE: appointments
-- ──────────────────────────────────────────

create table public.appointments (
  id                    uuid primary key default gen_random_uuid(),
  salon_id              uuid not null references public.salons (id) on delete cascade,
  barber_id             uuid references public.barbers (id) on delete set null,
  customer_id           uuid references public.profiles (id) on delete set null,
  service_id            uuid references public.services (id) on delete set null,
  appointment_datetime  timestamptz not null,
  duration_minutes      int not null default 30,
  status                appointment_status not null default 'pending',
  notes                 text,
  created_at            timestamptz not null default now()
);

create index appointments_salon_id_idx on public.appointments (salon_id);
create index appointments_customer_id_idx on public.appointments (customer_id);
create index appointments_barber_id_idx on public.appointments (barber_id);
create index appointments_datetime_idx on public.appointments (appointment_datetime);

-- ──────────────────────────────────────────
-- TABLE: reviews
-- ──────────────────────────────────────────

create table public.reviews (
  id            uuid primary key default gen_random_uuid(),
  salon_id      uuid not null references public.salons (id) on delete cascade,
  barber_id     uuid references public.barbers (id) on delete set null,
  customer_id   uuid not null references public.profiles (id) on delete cascade,
  booking_type  booking_type not null,
  booking_id    uuid not null,
  rating        int not null check (rating between 1 and 5),
  comment       text,
  barber_reply  text,
  created_at    timestamptz not null default now(),
  unique (customer_id, booking_type, booking_id)
);

create index reviews_salon_id_idx on public.reviews (salon_id);
create index reviews_customer_id_idx on public.reviews (customer_id);

-- ──────────────────────────────────────────
-- TABLE: notifications
-- ──────────────────────────────────────────

create table public.notifications (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null references public.profiles (id) on delete cascade,
  type      notification_type not null,
  title     text not null,
  message   text not null,
  channel   notification_channel not null default 'in_app',
  is_read   boolean not null default false,
  sent_at   timestamptz not null default now()
);

create index notifications_user_id_idx on public.notifications (user_id);
create index notifications_is_read_idx on public.notifications (is_read);

-- ──────────────────────────────────────────
-- TABLE: subscriptions
-- ──────────────────────────────────────────

create table public.subscriptions (
  id                    uuid primary key default gen_random_uuid(),
  salon_id              uuid not null references public.salons (id) on delete cascade,
  plan                  subscription_plan not null,
  price_dzd             numeric(10, 2) not null,
  billing_cycle         billing_cycle not null,
  status                subscription_status not null default 'active',
  chargily_payment_id   text,
  started_at            timestamptz not null default now(),
  ends_at               timestamptz
);

create index subscriptions_salon_id_idx on public.subscriptions (salon_id);
create index subscriptions_status_idx on public.subscriptions (status);

-- ──────────────────────────────────────────
-- TABLE: platform_settings (admin config)
-- ──────────────────────────────────────────

create table public.platform_settings (
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz not null default now()
);

-- seed default pricing config
insert into public.platform_settings (key, value) values (
  'pricing',
  '{
    "basic":   {"monthly": 500,  "yearly": 5000},
    "pro":     {"monthly": 1200, "yearly": 12000},
    "premium": {"monthly": 2500, "yearly": 25000}
  }'::jsonb
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.salons enable row level security;
alter table public.barbers enable row level security;
alter table public.services enable row level security;
alter table public.queue_entries enable row level security;
alter table public.appointments enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.subscriptions enable row level security;
alter table public.platform_settings enable row level security;

-- ──────────────────────────────────────────
-- HELPER FUNCTION: get current user role
-- ──────────────────────────────────────────

create or replace function public.get_my_role()
returns user_role
language sql
security definer
stable
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_salon_owner(salon_uuid uuid)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.salons
    where id = salon_uuid and owner_id = auth.uid()
  );
$$;

-- ──────────────────────────────────────────
-- RLS: profiles
-- ──────────────────────────────────────────

create policy "profiles: users read own row"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles: admin reads all"
  on public.profiles for select
  using (public.get_my_role() = 'admin');

create policy "profiles: users update own row"
  on public.profiles for update
  using (auth.uid() = id);

create policy "profiles: users insert own row"
  on public.profiles for insert
  with check (auth.uid() = id);

-- ──────────────────────────────────────────
-- RLS: salons
-- ──────────────────────────────────────────

create policy "salons: public read active"
  on public.salons for select
  using (is_active = true);

create policy "salons: owner reads own (even inactive)"
  on public.salons for select
  using (auth.uid() = owner_id);

create policy "salons: admin reads all"
  on public.salons for select
  using (public.get_my_role() = 'admin');

create policy "salons: owner inserts"
  on public.salons for insert
  with check (auth.uid() = owner_id);

create policy "salons: owner updates own"
  on public.salons for update
  using (auth.uid() = owner_id);

create policy "salons: admin updates any"
  on public.salons for update
  using (public.get_my_role() = 'admin');

-- ──────────────────────────────────────────
-- RLS: barbers
-- ──────────────────────────────────────────

create policy "barbers: public read"
  on public.barbers for select
  using (true);

create policy "barbers: owner manages own salon barbers"
  on public.barbers for all
  using (public.is_salon_owner(salon_id))
  with check (public.is_salon_owner(salon_id));

-- ──────────────────────────────────────────
-- RLS: services
-- ──────────────────────────────────────────

create policy "services: public read active"
  on public.services for select
  using (is_active = true);

create policy "services: owner reads all in own salon"
  on public.services for select
  using (public.is_salon_owner(salon_id));

create policy "services: owner manages own salon services"
  on public.services for all
  using (public.is_salon_owner(salon_id))
  with check (public.is_salon_owner(salon_id));

-- ──────────────────────────────────────────
-- RLS: queue_entries
-- ──────────────────────────────────────────

create policy "queue_entries: customer reads own"
  on public.queue_entries for select
  using (auth.uid() = customer_id);

create policy "queue_entries: barber/owner reads salon queue"
  on public.queue_entries for select
  using (public.is_salon_owner(salon_id));

create policy "queue_entries: public reads today's waiting queue"
  on public.queue_entries for select
  using (
    status = 'waiting'
    and queue_date = current_date
  );

create policy "queue_entries: customer inserts own"
  on public.queue_entries for insert
  with check (auth.uid() = customer_id);

create policy "queue_entries: anonymous can insert walk-in"
  on public.queue_entries for insert
  with check (customer_id is null);

create policy "queue_entries: customer cancels own"
  on public.queue_entries for update
  using (auth.uid() = customer_id and status = 'waiting');

create policy "queue_entries: owner manages salon queue"
  on public.queue_entries for update
  using (public.is_salon_owner(salon_id));

-- ──────────────────────────────────────────
-- RLS: appointments
-- ──────────────────────────────────────────

create policy "appointments: customer reads own"
  on public.appointments for select
  using (auth.uid() = customer_id);

create policy "appointments: owner reads salon appointments"
  on public.appointments for select
  using (public.is_salon_owner(salon_id));

create policy "appointments: admin reads all"
  on public.appointments for select
  using (public.get_my_role() = 'admin');

create policy "appointments: customer inserts own"
  on public.appointments for insert
  with check (auth.uid() = customer_id);

create policy "appointments: customer cancels own pending"
  on public.appointments for update
  using (auth.uid() = customer_id and status = 'pending');

create policy "appointments: owner manages salon appointments"
  on public.appointments for update
  using (public.is_salon_owner(salon_id));

-- ──────────────────────────────────────────
-- RLS: reviews
-- ──────────────────────────────────────────

create policy "reviews: public read"
  on public.reviews for select
  using (true);

create policy "reviews: customer creates"
  on public.reviews for insert
  with check (auth.uid() = customer_id);

create policy "reviews: owner replies to reviews"
  on public.reviews for update
  using (public.is_salon_owner(salon_id));

-- ──────────────────────────────────────────
-- RLS: notifications
-- ──────────────────────────────────────────

create policy "notifications: user reads own"
  on public.notifications for select
  using (auth.uid() = user_id);

create policy "notifications: user marks own as read"
  on public.notifications for update
  using (auth.uid() = user_id);

create policy "notifications: service role inserts"
  on public.notifications for insert
  with check (true);

-- ──────────────────────────────────────────
-- RLS: subscriptions
-- ──────────────────────────────────────────

create policy "subscriptions: owner reads own"
  on public.subscriptions for select
  using (public.is_salon_owner(salon_id));

create policy "subscriptions: admin reads all"
  on public.subscriptions for select
  using (public.get_my_role() = 'admin');

create policy "subscriptions: admin manages all"
  on public.subscriptions for all
  using (public.get_my_role() = 'admin')
  with check (public.get_my_role() = 'admin');

create policy "subscriptions: service role inserts"
  on public.subscriptions for insert
  with check (true);

-- ──────────────────────────────────────────
-- RLS: platform_settings
-- ──────────────────────────────────────────

create policy "platform_settings: public reads"
  on public.platform_settings for select
  using (true);

create policy "platform_settings: admin manages"
  on public.platform_settings for all
  using (public.get_my_role() = 'admin')
  with check (public.get_my_role() = 'admin');

-- ──────────────────────────────────────────
-- AUTO-CREATE PROFILE ON SIGN UP
-- ──────────────────────────────────────────

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, phone, full_name)
  values (
    new.id,
    new.phone,
    coalesce(new.raw_user_meta_data->>'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
