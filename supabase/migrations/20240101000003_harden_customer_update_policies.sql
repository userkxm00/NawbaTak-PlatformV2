-- ============================================================
-- NawbaTak — Harden customer cancellation policies
-- Add explicit WITH CHECK to enforce immutable fields and
-- only allow status transition to 'cancelled'
-- ============================================================

-- ──────────────────────────────────────────
-- queue_entries: customer cancels own
-- USING: row belongs to customer AND currently 'waiting'
-- WITH CHECK: result must be 'cancelled', customer/salon/date unchanged
-- ──────────────────────────────────────────

drop policy if exists "queue_entries: customer cancels own" on public.queue_entries;

create policy "queue_entries: customer cancels own"
  on public.queue_entries for update
  using (
    auth.uid() = customer_id
    and status = 'waiting'
  )
  with check (
    -- Ownership cannot change
    customer_id = auth.uid()
    -- Only allowed transition: waiting -> cancelled
    and status = 'cancelled'
    -- Immutable fields: salon and queue_date cannot change
    and salon_id = (
      select q.salon_id from public.queue_entries q where q.id = queue_entries.id
    )
    and queue_date = (
      select q.queue_date from public.queue_entries q where q.id = queue_entries.id
    )
  );

-- ──────────────────────────────────────────
-- appointments: customer cancels own pending
-- USING: row belongs to customer AND currently 'pending'
-- WITH CHECK: result must be 'cancelled', customer/salon/barber/time unchanged
-- ──────────────────────────────────────────

drop policy if exists "appointments: customer cancels own pending" on public.appointments;

create policy "appointments: customer cancels own pending"
  on public.appointments for update
  using (
    auth.uid() = customer_id
    and status = 'pending'
  )
  with check (
    -- Ownership cannot change
    customer_id = auth.uid()
    -- Only allowed transition: pending -> cancelled
    and status = 'cancelled'
    -- Immutable fields: salon, barber, and appointment time cannot change
    and salon_id = (
      select a.salon_id from public.appointments a where a.id = appointments.id
    )
    and barber_id = (
      select a.barber_id from public.appointments a where a.id = appointments.id
    )
    and appointment_datetime = (
      select a.appointment_datetime from public.appointments a where a.id = appointments.id
    )
  );
