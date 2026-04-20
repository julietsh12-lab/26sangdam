
-- Add class_number to profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS class_number integer;

-- Function to get user's class number
CREATE OR REPLACE FUNCTION public.get_user_class_number(_user_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT class_number FROM public.profiles WHERE id = _user_id
$$;

-- Drop existing SELECT policy on counseling_records
DROP POLICY IF EXISTS "Authenticated counselors can view counseling records" ON public.counseling_records;

-- Recreate: counselors/admins see all
CREATE POLICY "Counselors and admins can view all records" ON public.counseling_records
FOR SELECT TO authenticated
USING (
  has_role(auth.uid(), 'counselor'::app_role) OR has_role(auth.uid(), 'admin'::app_role)
);
