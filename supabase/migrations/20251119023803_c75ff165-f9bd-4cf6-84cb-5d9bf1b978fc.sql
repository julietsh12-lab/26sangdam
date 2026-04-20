-- 학생 자료 테이블 생성
CREATE TABLE public.student_documents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id TEXT NOT NULL,
  student_name TEXT NOT NULL,
  document_title TEXT NOT NULL,
  document_url TEXT NOT NULL,
  document_type TEXT NOT NULL DEFAULT 'pdf',
  uploaded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- RLS 활성화
ALTER TABLE public.student_documents ENABLE ROW LEVEL SECURITY;

-- RLS 정책: 모두가 조회 가능
CREATE POLICY "Anyone can view student documents"
ON public.student_documents
FOR SELECT
USING (true);

-- RLS 정책: 모두가 삽입 가능
CREATE POLICY "Anyone can insert student documents"
ON public.student_documents
FOR INSERT
WITH CHECK (true);

-- RLS 정책: 모두가 업데이트 가능
CREATE POLICY "Anyone can update student documents"
ON public.student_documents
FOR UPDATE
USING (true);

-- RLS 정책: 모두가 삭제 가능
CREATE POLICY "Anyone can delete student documents"
ON public.student_documents
FOR DELETE
USING (true);

-- 인덱스 생성 (검색 성능 향상)
CREATE INDEX idx_student_documents_student_id ON public.student_documents(student_id);
CREATE INDEX idx_student_documents_student_name ON public.student_documents(student_name);