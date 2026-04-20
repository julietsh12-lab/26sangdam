
CREATE TABLE public.student_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  old_grade integer NOT NULL,
  old_class integer NOT NULL,
  old_number integer,
  student_name text NOT NULL,
  new_grade integer NOT NULL,
  new_class integer NOT NULL,
  new_number integer,
  ranking integer,
  score integer,
  birth_date text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.student_records ENABLE ROW LEVEL SECURITY;

-- Counselors/admins can do everything
CREATE POLICY "Counselors and admins full access"
  ON public.student_records FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'counselor'::app_role) OR has_role(auth.uid(), 'admin'::app_role));

-- Teachers can only view their own class records
CREATE POLICY "Teachers view own class"
  ON public.student_records FOR SELECT
  TO authenticated
  USING (
    has_role(auth.uid(), 'teacher'::app_role) 
    AND new_class = get_user_class_number(auth.uid())
  );
