-- SECURITY FIX: Hardcode 'customer' role — never trust user metadata for role assignment.
-- Admin/barber roles must be granted through secure admin interface or promote_self_to_barber() RPC.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, phone, full_name, role)
  VALUES (
    new.id,
    new.phone,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'customer'::user_role
  )
  ON CONFLICT (id) DO UPDATE
  SET full_name = excluded.full_name;
  RETURN new;
END;
$$;
