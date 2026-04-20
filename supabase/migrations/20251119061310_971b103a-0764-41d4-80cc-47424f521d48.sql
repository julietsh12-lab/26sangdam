-- Create user roles enum and table
CREATE TYPE public.app_role AS ENUM ('counselor', 'admin');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Drop all existing "Anyone can" policies
DROP POLICY IF EXISTS "Anyone can view counseling records" ON public.counseling_records;
DROP POLICY IF EXISTS "Anyone can insert counseling records" ON public.counseling_records;
DROP POLICY IF EXISTS "Anyone can update counseling records" ON public.counseling_records;
DROP POLICY IF EXISTS "Anyone can delete counseling records" ON public.counseling_records;
DROP POLICY IF EXISTS "Anyone can view student documents" ON public.student_documents;
DROP POLICY IF EXISTS "Anyone can insert student documents" ON public.student_documents;
DROP POLICY IF EXISTS "Anyone can update student documents" ON public.student_documents;
DROP POLICY IF EXISTS "Anyone can delete student documents" ON public.student_documents;

-- Create authenticated-only policies for counseling_records
CREATE POLICY "Authenticated counselors can view counseling records"
ON public.counseling_records FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'counselor'::public.app_role) OR 
  public.has_role(auth.uid(), 'admin'::public.app_role)
);

CREATE POLICY "Authenticated counselors can insert counseling records"
ON public.counseling_records FOR INSERT
TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'counselor'::public.app_role) OR 
  public.has_role(auth.uid(), 'admin'::public.app_role)
);

CREATE POLICY "Authenticated counselors can update counseling records"
ON public.counseling_records FOR UPDATE
TO authenticated
USING (
  public.has_role(auth.uid(), 'counselor'::public.app_role) OR 
  public.has_role(auth.uid(), 'admin'::public.app_role)
);

CREATE POLICY "Authenticated counselors can delete counseling records"
ON public.counseling_records FOR DELETE
TO authenticated
USING (
  public.has_role(auth.uid(), 'counselor'::public.app_role) OR 
  public.has_role(auth.uid(), 'admin'::public.app_role)
);

-- Create authenticated-only policies for student_documents
CREATE POLICY "Authenticated counselors can view student documents"
ON public.student_documents FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'counselor'::public.app_role) OR 
  public.has_role(auth.uid(), 'admin'::public.app_role)
);

CREATE POLICY "Authenticated counselors can insert student documents"
ON public.student_documents FOR INSERT
TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'counselor'::public.app_role) OR 
  public.has_role(auth.uid(), 'admin'::public.app_role)
);

CREATE POLICY "Authenticated counselors can update student documents"
ON public.student_documents FOR UPDATE
TO authenticated
USING (
  public.has_role(auth.uid(), 'counselor'::public.app_role) OR 
  public.has_role(auth.uid(), 'admin'::public.app_role)
);

CREATE POLICY "Authenticated counselors can delete student documents"
ON public.student_documents FOR DELETE
TO authenticated
USING (
  public.has_role(auth.uid(), 'counselor'::public.app_role) OR 
  public.has_role(auth.uid(), 'admin'::public.app_role)
);

-- Make storage buckets private
UPDATE storage.buckets 
SET public = false 
WHERE id IN ('student-photos', 'student-documents');

-- Create storage policies for student-photos bucket
CREATE POLICY "Authenticated counselors can view student photos"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'student-photos' AND
  (public.has_role(auth.uid(), 'counselor'::public.app_role) OR 
   public.has_role(auth.uid(), 'admin'::public.app_role))
);

CREATE POLICY "Authenticated counselors can upload student photos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'student-photos' AND
  (public.has_role(auth.uid(), 'counselor'::public.app_role) OR 
   public.has_role(auth.uid(), 'admin'::public.app_role))
);

CREATE POLICY "Authenticated counselors can update student photos"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'student-photos' AND
  (public.has_role(auth.uid(), 'counselor'::public.app_role) OR 
   public.has_role(auth.uid(), 'admin'::public.app_role))
);

CREATE POLICY "Authenticated counselors can delete student photos"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'student-photos' AND
  (public.has_role(auth.uid(), 'counselor'::public.app_role) OR 
   public.has_role(auth.uid(), 'admin'::public.app_role))
);

-- Create storage policies for student-documents bucket
CREATE POLICY "Authenticated counselors can view student documents storage"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'student-documents' AND
  (public.has_role(auth.uid(), 'counselor'::public.app_role) OR 
   public.has_role(auth.uid(), 'admin'::public.app_role))
);

CREATE POLICY "Authenticated counselors can upload student documents storage"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'student-documents' AND
  (public.has_role(auth.uid(), 'counselor'::public.app_role) OR 
   public.has_role(auth.uid(), 'admin'::public.app_role))
);

CREATE POLICY "Authenticated counselors can update student documents storage"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'student-documents' AND
  (public.has_role(auth.uid(), 'counselor'::public.app_role) OR 
   public.has_role(auth.uid(), 'admin'::public.app_role))
);

CREATE POLICY "Authenticated counselors can delete student documents storage"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'student-documents' AND
  (public.has_role(auth.uid(), 'counselor'::public.app_role) OR 
   public.has_role(auth.uid(), 'admin'::public.app_role))
);

-- Policy for user_roles table
CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all roles"
ON public.user_roles FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Create profiles table for user information
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (id = auth.uid());

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (id = auth.uid());

-- Function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();