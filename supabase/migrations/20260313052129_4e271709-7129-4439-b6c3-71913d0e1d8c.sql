
-- Student profiles table for 진학희망학교, 희망직업 etc.
CREATE TABLE public.student_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id text NOT NULL,
  student_name text NOT NULL,
  desired_schools text[] DEFAULT '{}',
  desired_job_student text DEFAULT '',
  desired_job_parent text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(student_id)
);

ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;

-- Counselors and admins full access
CREATE POLICY "Counselors and admins full access on student_profiles"
ON public.student_profiles
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'counselor') OR has_role(auth.uid(), 'admin'))
WITH CHECK (has_role(auth.uid(), 'counselor') OR has_role(auth.uid(), 'admin'));

-- Teachers can view own class
CREATE POLICY "Teachers view own class student_profiles"
ON public.student_profiles
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'teacher') 
  AND student_id LIKE ('3' || lpad(get_user_class_number(auth.uid())::text, 2, '0') || '%')
);
