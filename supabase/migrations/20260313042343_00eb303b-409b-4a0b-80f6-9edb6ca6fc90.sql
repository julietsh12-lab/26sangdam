
-- Teachers can only view their own class records
CREATE POLICY "Teachers can view own class records" ON public.counseling_records
FOR SELECT TO authenticated
USING (
  has_role(auth.uid(), 'teacher'::app_role) AND
  student_id LIKE '3' || lpad(get_user_class_number(auth.uid())::text, 2, '0') || '%'
);
