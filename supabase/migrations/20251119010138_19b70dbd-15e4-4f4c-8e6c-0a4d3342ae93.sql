-- 상담 기록 테이블 생성
CREATE TABLE IF NOT EXISTS public.counseling_records (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id TEXT NOT NULL,
  student_name TEXT NOT NULL,
  counseling_date DATE NOT NULL,
  counseling_field TEXT NOT NULL,
  counseling_types TEXT[] NOT NULL,
  counseling_content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 인덱스 생성 (검색 성능 향상)
CREATE INDEX idx_counseling_records_student_id ON public.counseling_records(student_id);
CREATE INDEX idx_counseling_records_student_name ON public.counseling_records(student_name);
CREATE INDEX idx_counseling_records_date ON public.counseling_records(counseling_date DESC);

-- RLS 활성화
ALTER TABLE public.counseling_records ENABLE ROW LEVEL SECURITY;

-- 공개 읽기 정책 (모든 사용자가 조회 가능)
CREATE POLICY "Anyone can view counseling records"
ON public.counseling_records
FOR SELECT
USING (true);

-- 공개 삽입 정책 (모든 사용자가 상담 기록 추가 가능)
CREATE POLICY "Anyone can insert counseling records"
ON public.counseling_records
FOR INSERT
WITH CHECK (true);

-- 공개 업데이트 정책 (모든 사용자가 수정 가능)
CREATE POLICY "Anyone can update counseling records"
ON public.counseling_records
FOR UPDATE
USING (true);

-- 공개 삭제 정책 (모든 사용자가 삭제 가능)
CREATE POLICY "Anyone can delete counseling records"
ON public.counseling_records
FOR DELETE
USING (true);