-- Update handle_new_user to support role from metadata
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, phone, full_name, role)
  values (
    new.id,
    new.phone,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce((new.raw_user_meta_data->>'role')::user_role, 'customer'::user_role)
  )
  on conflict (id) do update
  set 
    full_name = excluded.full_name,
    role = excluded.role;
  return new;
end;
$$;
