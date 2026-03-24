-- Safe server-side function to promote a customer to barber role.
-- Uses SECURITY DEFINER so it runs with the function owner's privileges,
-- bypassing the RLS policy that prevents self-role-changes.
CREATE OR REPLACE FUNCTION promote_self_to_barber()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE profiles
  SET role = 'barber'
  WHERE id = auth.uid()
    AND role = 'customer';
END;
$$;

GRANT EXECUTE ON FUNCTION promote_self_to_barber() TO authenticated;
