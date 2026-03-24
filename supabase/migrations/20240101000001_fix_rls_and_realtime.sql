-- ============================================================
-- NawbaTak — Fix RLS policies + enable Realtime
-- ============================================================
-- 1. Adds barber-level access policies for queue_entries and appointments
-- 2. Removes permissive service-role insert policies (service_role
--    bypasses RLS automatically — explicit WITH CHECK (true) policies
--    would allow any authenticated user to insert into sensitive tables)
-- 3. Adds Realtime publication for reproducibility
-- ============================================================

-- ──────────────────────────────────────────
-- HELPER: check if current user is an active barber for a salon
-- ──────────────────────────────────────────

create or replace function public.is_barber_for_salon(salon_uuid uuid)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.barbers
    where salon_id = salon_uuid
      and profile_id = auth.uid()
      and is_active = true
  );
$$;

-- ──────────────────────────────────────────
-- QUEUE ENTRIES: drop & recreate policies
-- ──────────────────────────────────────────

drop policy if exists "queue_entries: barber/owner reads salon queue" on public.queue_entries;
drop policy if exists "queue_entries: owner manages salon queue" on public.queue_entries;

-- Barber (by profile_id link) or salon owner can read their salon's queue
create policy "queue_entries: barber or owner reads salon queue"
  on public.queue_entries for select
  using (
    public.is_salon_owner(salon_id)
    or public.is_barber_for_salon(salon_id)
  );

-- Barber or owner can update queue entries (call next, mark done, no-show)
create policy "queue_entries: barber or owner manages queue"
  on public.queue_entries for update
  using (
    public.is_salon_owner(salon_id)
    or public.is_barber_for_salon(salon_id)
  );

-- ──────────────────────────────────────────
-- APPOINTMENTS: drop & recreate policies
-- ──────────────────────────────────────────

drop policy if exists "appointments: owner reads salon appointments" on public.appointments;
drop policy if exists "appointments: owner manages salon appointments" on public.appointments;

-- Barber or salon owner can read their salon's appointments
create policy "appointments: barber or owner reads salon appointments"
  on public.appointments for select
  using (
    public.is_salon_owner(salon_id)
    or public.is_barber_for_salon(salon_id)
  );

-- Barber or salon owner can update appointments (confirm, cancel, complete)
create policy "appointments: barber or owner manages salon appointments"
  on public.appointments for update
  using (
    public.is_salon_owner(salon_id)
    or public.is_barber_for_salon(salon_id)
  );

-- ──────────────────────────────────────────
-- NOTIFICATIONS: remove permissive insert policy
-- The service_role key bypasses RLS automatically.
-- Only service_role (supabaseAdmin) should create notifications.
-- A permissive WITH CHECK (true) policy allows any authenticated user to insert.
-- ──────────────────────────────────────────

drop policy if exists "notifications: service role inserts" on public.notifications;

-- ──────────────────────────────────────────
-- SUBSCRIPTIONS: remove permissive insert policy
-- Same reasoning — service_role bypasses RLS; authenticated users
-- should not be able to create subscription records directly.
-- ──────────────────────────────────────────

drop policy if exists "subscriptions: service role inserts" on public.subscriptions;

-- ──────────────────────────────────────────
-- REALTIME PUBLICATION
-- Enable change replication for key tables.
-- (Also applied via management API, included here for reproducibility)
-- ──────────────────────────────────────────

do $$
begin
  -- queue_entries: live position/status updates for customers and barbers
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'queue_entries'
  ) then
    alter publication supabase_realtime add table public.queue_entries;
  end if;

  -- notifications: instant in-app notification delivery
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;

  -- appointments: real-time status changes (confirmed, cancelled)
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'appointments'
  ) then
    alter publication supabase_realtime add table public.appointments;
  end if;
end;
$$;
