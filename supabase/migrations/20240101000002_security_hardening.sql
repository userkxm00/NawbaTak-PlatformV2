-- ============================================================
-- NawbaTak — Security hardening
-- ============================================================
-- 1. Prevent self-service role escalation on profiles
-- 2. Remove public queue_entries read (exposes customer PII)
--    Replace with a sanitized aggregate view
-- ============================================================

-- ──────────────────────────────────────────
-- FIX 1: profiles — prevent role self-escalation
-- ──────────────────────────────────────────

-- Drop the permissive update policy
drop policy if exists "profiles: users update own row" on public.profiles;

-- Drop the permissive insert policy
drop policy if exists "profiles: users insert own row" on public.profiles;

-- Recreate INSERT: force role to 'customer'; only admin can create non-customer rows
create policy "profiles: users insert own row as customer"
  on public.profiles for insert
  with check (
    auth.uid() = id
    and role = 'customer'
  );

-- Admin can insert profiles with any role (e.g. seeding a barber account)
create policy "profiles: admin inserts any"
  on public.profiles for insert
  with check (public.get_my_role() = 'admin');

-- Recreate UPDATE: users can update personal fields but cannot change their own role
-- WITH CHECK ensures the role in the NEW row matches the existing role
create policy "profiles: users update own fields (no role change)"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    -- Role must not change (compare with current row value via a stable subquery)
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- Admin can update any profile including role changes
create policy "profiles: admin updates any"
  on public.profiles for update
  using (public.get_my_role() = 'admin');

-- ──────────────────────────────────────────
-- FIX 2: queue_entries — remove PII-leaking public read policy
-- ──────────────────────────────────────────

drop policy if exists "queue_entries: public reads today's waiting queue" on public.queue_entries;

-- ──────────────────────────────────────────
-- CREATE sanitized view: queue_salon_summary
-- Exposes only aggregate/non-PII data for public salon display
-- (e.g. "7 people waiting") without exposing customer names or phones
-- ──────────────────────────────────────────

create or replace view public.queue_salon_summary
with (security_invoker = true)
as
  select
    salon_id,
    queue_date,
    count(*) filter (where status = 'waiting') as waiting_count,
    count(*) filter (where status = 'in_progress') as in_progress_count,
    min(position) filter (where status = 'waiting') as min_position
  from public.queue_entries
  where queue_date = current_date
  group by salon_id, queue_date;

-- Grant public read on the sanitized summary view (no PII exposed)
grant select on public.queue_salon_summary to anon, authenticated;
