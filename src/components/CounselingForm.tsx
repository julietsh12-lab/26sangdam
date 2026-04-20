import { useState, useEffect, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { StudentRecord } from "@/lib/excelParser";
import { counselingSchema } from "@/lib/validation";
import { z } from "zod";
import { Calendar, Link as LinkIcon, StickyNote, Search } from "lucide-react";
interface CounselingFormProps {
  students: StudentRecord[];
}
const COUNSELING_FIELDS = ["진학", "진로", "학업"];
const COUNSELING_TYPES = ["학생온라인상담", "학부모대면상담", "학생대면상담", "학부모유선상담", "담임상담", "학부모온라인상담"];
export function CounselingForm({
  students: propStudents
}: CounselingFormProps) {
  const {
    toast
  } = useToast();
  const [loading, setLoading] = useState(false);
  const [dbStudents, setDbStudents] = useState<StudentRecord[]>([]);

  // DB에서 학생 목록 로드
  useEffect(() => {
    const fetchDbStudents = async () => {
      const { data, error } = await supabase
        .from('student_records')
        .select('student_name, new_grade, new_class, new_number')
        .order('new_grade')
        .order('new_class')
        .order('new_number');
      if (data && !error) {
        const records: StudentRecord[] = data.map(r => {
          const studentId = `${r.new_grade}${String(r.new_class).padStart(2, '0')}${String(r.new_number ?? 0).padStart(2, '0')}`;
          return {
            studentId,
            studentName: r.student_name,
            combined: `${studentId} ${r.student_name}`,
          };
        });
        setDbStudents(records);
      }
    };
    fetchDbStudents();
  }, []);

  // prop 학생이 있으면 우선 사용, 없으면 DB 학생 사용
  const students = propStudents.length > 0 ? propStudents : dbStudents;

  // 폼 상태
  const [selectedStudent, setSelectedStudent] = useState("");
  const [studentSearchQuery, setStudentSearchQuery] = useState("");
  const [manualStudentId, setManualStudentId] = useState("");
  const [manualStudentName, setManualStudentName] = useState("");
  const [counselingDate, setCounselingDate] = useState(new Date().toISOString().split("T")[0]);
  const [selectedFields, setSelectedFields] = useState<string[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [counselingContent, setCounselingContent] = useState("");
  const [studentDocuments, setStudentDocuments] = useState<any[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);

  // 학번 입력 시 DB에서 이름 자동 조회
  const handleManualStudentIdChange = useCallback(async (value: string) => {
    setManualStudentId(value);
    const trimmed = value.trim();
    if (trimmed.length >= 5) {
      // DB에서 학생 조회
      const match = dbStudents.find(s => s.studentId === trimmed);
      if (match) {
        setManualStudentName(match.studentName);
      } else {
        // DB에서 직접 조회 시도
        const grade = parseInt(trimmed.charAt(0));
        const cls = parseInt(trimmed.substring(1, 3));
        const num = parseInt(trimmed.substring(3, 5));
        const { data } = await supabase
          .from('student_records')
          .select('student_name')
          .eq('new_grade', grade)
          .eq('new_class', cls)
          .eq('new_number', num)
          .maybeSingle();
        if (data) {
          setManualStudentName(data.student_name);
        }
      }
    }
  }, [dbStudents]);

  // 학생 검색 필터링
  const filteredStudents = students.filter(student => student.combined.toLowerCase().includes(studentSearchQuery.toLowerCase()));

  // 학생 선택 시 자료 조회
  const fetchStudentDocuments = async (studentId: string) => {
    setLoadingDocs(true);
    try {
      const {
        data,
        error
      } = await supabase.from('student_documents').select('*').eq('student_id', studentId).order('uploaded_at', {
        ascending: false
      });
      if (error) throw error;
      setStudentDocuments(data || []);
    } catch (error) {
      console.error('자료 조회 오류:', error);
    } finally {
      setLoadingDocs(false);
    }
  };

  // 학생 선택 시 자료 자동 조회
  const handleStudentChange = (value: string) => {
    setSelectedStudent(value);
    const student = students.find(s => s.combined === value);
    if (student) {
      fetchStudentDocuments(student.studentId);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 유효성 검사
    let studentId = "";
    let studentName = "";
    if (students.length > 0) {
      // 명렬표가 있는 경우
      if (!selectedStudent) {
        toast({
          title: "학생을 선택해주세요",
          variant: "destructive"
        });
        return;
      }
      const student = students.find(s => s.combined === selectedStudent);
      if (!student) return;
      studentId = student.studentId;
      studentName = student.studentName;
    } else {
      // 명렬표가 없는 경우
      studentId = manualStudentId.trim();
      studentName = manualStudentName.trim();
    }
    setLoading(true);
    try {
      // Validate input using zod schema
      const validated = counselingSchema.parse({
        studentId,
        studentName,
        counselingDate,
        counselingField: selectedFields.join(', '),
        counselingTypes: selectedTypes,
        counselingContent: counselingContent.trim()
      });
      const {
        error
      } = await supabase.from("counseling_records").insert({
        student_id: validated.studentId,
        student_name: validated.studentName,
        counseling_date: validated.counselingDate,
        counseling_field: validated.counselingField,
        counseling_types: validated.counselingTypes,
        counseling_content: validated.counselingContent,
        student_photo_url: students.find(s => s.studentId === validated.studentId)?.photoUrl || null
      });
      if (error) throw error;
      toast({
        title: "상담 기록 저장 완료",
        description: `${validated.studentName} 학생의 상담 내역이 저장되었습니다.`
      });

      // 폼 초기화
      setSelectedStudent("");
      setManualStudentId("");
      setManualStudentName("");
      setSelectedFields([]);
      setSelectedTypes([]);
      setCounselingContent("");
      setCounselingDate(new Date().toISOString().split("T")[0]);
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          title: "입력 오류",
          description: error.errors[0].message,
          variant: "destructive"
        });
      } else {
        console.error("저장 실패:", error);
        toast({
          title: "저장 실패",
          description: "상담 기록 저장 중 오류가 발생했습니다.",
          variant: "destructive"
        });
      }
    } finally {
      setLoading(false);
    }
  };
  return <Card className="p-6 shadow-medium">
      <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
        <Calendar className="w-5 h-5 text-primary" />
        상담 일지 작성
      </h3>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 학생 선택 */}
        <div className="space-y-2">
          <Label htmlFor="student">학생 정보</Label>
          {students.length > 0 ? <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input placeholder="학생 검색 (학번 또는 이름)..." value={studentSearchQuery} onChange={e => setStudentSearchQuery(e.target.value)} className="pl-9" />
              </div>
              {studentSearchQuery && <div className="text-xs text-muted-foreground">
                  {filteredStudents.length}명의 학생이 검색되었습니다
                </div>}
              <Select value={selectedStudent} onValueChange={handleStudentChange}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="학생을 선택하세요" />
                </SelectTrigger>
                <SelectContent className="bg-background z-50 max-h-[300px]">
                  {filteredStudents.length === 0 ? <div className="p-4 text-sm text-muted-foreground text-center">
                      검색 결과가 없습니다
                    </div> : filteredStudents.map(student => <SelectItem key={student.combined} value={student.combined}>
                        {student.combined}
                      </SelectItem>)}
                </SelectContent>
              </Select>
              {selectedStudent && <Badge variant="secondary" className="mt-2">
                  선택된 학생: {selectedStudent}
                </Badge>}
            </div> : <div className="space-y-2">
              <p className="text-sm text-muted-foreground mb-2">
                💡 학생 자료 관리 탭에서 명렬표를 업로드하면 드롭다운으로 선택할 수 있습니다
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Input placeholder="학번 (예: 30101)" value={manualStudentId} onChange={e => handleManualStudentIdChange(e.target.value)} />
                </div>
                <div>
                  <Input placeholder="이름 (예: 홍길동)" value={manualStudentName} onChange={e => setManualStudentName(e.target.value)} />
                </div>
              </div>
            </div>}
        </div>

        {/* 학생 자료 표시 */}
        {selectedStudent && studentDocuments.length > 0 && <Card className="p-4 bg-accent/10 border-accent/30">
            <Label className="text-sm font-semibold mb-3 block flex items-center gap-2">
              <LinkIcon className="w-4 h-4" />
              학생 메모/링크
            </Label>
            {loadingDocs ? <p className="text-sm text-muted-foreground">로딩 중...</p> : <div className="space-y-2 max-h-60 overflow-y-auto">
                {studentDocuments.map(doc => <div key={doc.id} className="p-3 border border-border rounded-lg hover:bg-accent/20 transition-colors cursor-pointer" onClick={() => window.open(doc.document_url, '_blank')}>
                    <p className="text-sm font-medium">{doc.document_title}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(doc.uploaded_at).toLocaleDateString('ko-KR')}
                    </p>
                  </div>)}
              </div>}
          </Card>}

        {/* 상담일자 */}
        <div className="space-y-2">
          <Label htmlFor="date">상담일자</Label>
          <Input id="date" type="date" value={counselingDate} onChange={e => setCounselingDate(e.target.value)} />
        </div>

        {/* 상담분야 (복수선택) */}
        <div className="space-y-2">
          <Label>상담분야 (복수선택 가능)</Label>
          <div className="flex flex-wrap gap-2">
            {COUNSELING_FIELDS.map(field => {
              const isSelected = selectedFields.includes(field);
              return (
                <Badge
                  key={field}
                  variant={isSelected ? "default" : "outline"}
                  className={`cursor-pointer text-sm px-4 py-2 transition-colors ${isSelected ? '' : 'hover:bg-accent/20'}`}
                  onClick={() => {
                    setSelectedFields(prev =>
                      isSelected ? prev.filter(f => f !== field) : [...prev, field]
                    );
                  }}
                >
                  {field}
                </Badge>
              );
            })}
          </div>
          {selectedFields.length > 0 && (
            <p className="text-xs text-muted-foreground">선택: {selectedFields.join(', ')}</p>
          )}
        </div>

        {/* 상담유형 */}
        <div className="space-y-2">
          <Label htmlFor="type">상담유형</Label>
          <Select value={selectedTypes[0] || ""} onValueChange={value => setSelectedTypes([value])}>
            <SelectTrigger>
              <SelectValue placeholder="상담유형을 선택하세요" />
            </SelectTrigger>
            <SelectContent className="bg-background z-50">
              {COUNSELING_TYPES.map(type => <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* 상담내용 */}
        <div className="space-y-2">
          <Label htmlFor="content">상담내용</Label>
          <Textarea id="content" placeholder="상담 내용을 입력하세요..." value={counselingContent} onChange={e => setCounselingContent(e.target.value)} rows={8} className="resize-none" />
        </div>

        <Button type="submit" size="lg" disabled={loading} className="w-full bg-gradient-to-r from-primary via-accent to-secondary hover:opacity-90 transition-opacity shadow-soft hover:shadow-medium">
          {loading ? "저장 중..." : "상담 기록 저장"}
        </Button>
      </form>
    </Card>;
}