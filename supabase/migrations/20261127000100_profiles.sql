-- PlantWISE: My Profile
-- Add personal profile fields and secure update permissions.

BEGIN;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS first_name TEXT,
  ADD COLUMN IF NOT EXISTS last_name TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT;

ALTER TABLE public.profiles
  ENABLE ROW LEVEL SECURITY;

REVOKE UPDATE ON TABLE public.profiles
FROM PUBLIC, anon, authenticated;

REVOKE UPDATE (id, role, created_at)
ON TABLE public.profiles
FROM PUBLIC, anon, authenticated;

GRANT UPDATE (first_name, last_name, phone, display_name)
ON TABLE public.profiles
TO authenticated;

DROP POLICY IF EXISTS "Users can update own profile"
ON public.profiles;

CREATE POLICY "Users can update own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

COMMIT;
