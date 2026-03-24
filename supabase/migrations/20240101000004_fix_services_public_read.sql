-- Fix services public read: unrestricted (all services, not only active)
-- Per task spec: "services: public read; owner manages"
drop policy if exists "services: public read active" on public.services;

create policy "services: public read"
  on public.services for select
  using (true);
