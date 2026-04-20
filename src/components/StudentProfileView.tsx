import { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Search, User, School, Briefcase, Trophy, Plus, Edit, X, Upload, Download } from "lucide-react";
import * as XLSX from "xlsx";

interface StudentProfile {
  id: string;
  student_id: string;
  student_name: string;
  desired_schools: string[];
  desired_job_student: string;
  desired_job_parent: string;
}

interface RankingRecord {
  student_id_key: string;
  ranking: number | null;
  new_class: number;
  new_number: number | null;
}

interface StudentProfileViewProps {
  classNumber?: number | null;
  isTeacher?: boolean;
  userRole?: string | null;
}

export function StudentProfileView({ classNumber, isTeacher, userRole }: StudentProfileViewProps) {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [searched, setSearched] = useState(false);
  const [profiles, setProfiles] = useState<StudentProfile[]>([]);
  const [rankings, setRankings] = useState<RankingRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<{ studentId: string; studentName: string } | null>(null);
  const [editSchools, setEditSchools] = useState<string[]>([""]);
  const [editJobStudent, setEditJobStudent] = useState("");
  const [editJobParent, setEditJobParent] = useState("");
  const [saving, setSaving] = useState(false);
  const [allStudents, setAllStudents] = useState<{ student_id: string; student_name: string; new_class: number; new_number: number | null }[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isCounselorOrAdmin = userRole === "counselor" || userRole === "admin";

  useEffect(() => {
    fetchData();
  }, [classNumber, isTeacher]);

  const fetchData = async () => {
    setLoading(true);
    // Fetch rankings
    let rankQuery = supabase
      .from("student_records")
      .select("student_name, new_class, new_number, ranking")
      .eq("new_grade", 3)
      .order("new_class")
      .order("new_number");

    if (isTeacher && classNumber) {
      rankQuery = rankQuery.eq("new_class", classNumber);
    }

    const { data: rankData } = await rankQuery;
    if (rankData) {
      setRankings(rankData.map(r => ({
        student_id_key: `3${String(r.new_class).padStart(2, '0')}${String(r.new_number || 0).padStart(2, '0')}`,
        ranking: r.ranking,
        new_class: r.new_class,
        new_number: r.new_number,
      })));
      setAllStudents(rankData.map(r => ({
        student_id: `3${String(r.new_class).padStart(2, '0')}${String(r.new_number || 0).padStart(2, '0')}`,
        student_name: r.student_name,
        new_class: r.new_class,
        new_number: r.new_number,
      })));
    }

    // Fetch profiles
    const { data: profileData } = await supabase
      .from("student_profiles")
      .select("*");

    if (profileData) {
      setProfiles(profileData as StudentProfile[]);
    }
    setLoading(false);
  };

  const handleSearch = () => {
    if (search.trim()) setSearched(true);
  };

  const handleClear = () => {
    setSearch("");
    setSearched(false);
  };

  // Merge student data with profiles
  const getMergedData = () => {
    if (!searched) return [];
    return allStudents
      .filter(s => s.student_name.includes(search.trim()) || s.student_id.includes(search.trim()) || String(s.new_number).includes(search.trim()))
      .map(s => {
        const profile = profiles.find(p => p.student_id === s.student_id);
        const rank = rankings.find(r => r.student_id_key === s.student_id);
        return {
          ...s,
          ranking: rank?.ranking || null,
          desired_schools: profile?.desired_schools || [],
          desired_job_student: profile?.desired_job_student || "",
          desired_job_parent: profile?.desired_job_parent || "",
        };
      });
  };

  const mergedData = getMergedData();

  const grouped = mergedData.reduce((acc, r) => {
    const key = r.new_class;
    if (!acc[key]) acc[key] = [];
    acc[key].push(r);
    return acc;
  }, {} as Record<number, typeof mergedData>);

  const openEditDialog = (studentId: string, studentName: string) => {
    const profile = profiles.find(p => p.student_id === studentId);
    setEditingStudent({ studentId, studentName });
    setEditSchools(profile?.desired_schools?.length ? [...profile.desired_schools] : [""]);
    setEditJobStudent(profile?.desired_job_student || "");
    setEditJobParent(profile?.desired_job_parent || "");
    setEditDialogOpen(true);
  };

  const openAddDialog = () => {
    setEditingStudent(null);
    setSelectedStudentId("");
    setEditSchools([""]);
    setEditJobStudent("");
    setEditJobParent("");
    setEditDialogOpen(true);
  };

  const addSchoolField = () => {
    if (editSchools.length < 3) {
      setEditSchools([...editSchools, ""]);
    }
  };

  const removeSchoolField = (index: number) => {
    setEditSchools(editSchools.filter((_, i) => i !== index));
  };

  const updateSchool = (index: number, value: string) => {
    const updated = [...editSchools];
    updated[index] = value;
    setEditSchools(updated);
  };

  const handleSave = async () => {
    const studentId = editingStudent?.studentId || selectedStudentId;
    const studentName = editingStudent?.studentName || allStudents.find(s => s.student_id === selectedStudentId)?.student_name;
    
    if (!studentId || !studentName) {
      toast({ title: "학생을 선택해주세요.", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      const schools = editSchools.filter(s => s.trim() !== "");
      const existing = profiles.find(p => p.student_id === studentId);

      if (existing) {
        const { error } = await supabase
          .from("student_profiles")
          .update({
            desired_schools: schools,
            desired_job_student: editJobStudent.trim(),
            desired_job_parent: editJobParent.trim(),
            updated_at: new Date().toISOString(),
          })
          .eq("student_id", studentId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("student_profiles")
          .insert({
            student_id: studentId,
            student_name: studentName,
            desired_schools: schools,
            desired_job_student: editJobStudent.trim(),
            desired_job_parent: editJobParent.trim(),
          });
        if (error) throw error;
      }

      toast({ title: "저장 완료", description: `${studentName} 학생 정보가 저장되었습니다.` });
      setEditDialogOpen(false);
      fetchData();
    } catch (error: any) {
      toast({ title: "저장 실패", description: error.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProfile = async (studentId: string, studentName: string) => {
    if (!confirm(`${studentName} 학생의 종합 정보를 삭제하시겠습니까?`)) return;
    try {
      const { error } = await supabase
        .from("student_profiles")
        .delete()
        .eq("student_id", studentId);
      if (error) throw error;
      toast({ title: "삭제 완료", description: `${studentName} 학생 정보가 삭제되었습니다.` });
      fetchData();
    } catch (error: any) {
      toast({ title: "삭제 실패", description: error.message, variant: "destructive" });
    }
  };

  const handleDownloadTemplate = () => {
    // allStudents 데이터를 기반으로 양식 생성
    const templateData = allStudents
      .sort((a, b) => a.new_class - b.new_class || (a.new_number || 0) - (b.new_number || 0))
      .map(s => {
        const profile = profiles.find(p => p.student_id === s.student_id);
        return {
          '학번': s.student_id,
          '이름': s.student_name,
          '희망학교1': profile?.desired_schools?.[0] || '',
          '희망학교2': profile?.desired_schools?.[1] || '',
          '희망학교3': profile?.desired_schools?.[2] || '',
          '희망직업(본인)': profile?.desired_job_student || '',
          '희망직업(부모)': profile?.desired_job_parent || '',
        };
      });

    // 학생이 없으면 빈 양식 제공
    if (templateData.length === 0) {
      templateData.push({
        '학번': '30101',
        '이름': '홍길동',
        '희망학교1': '해운대고',
        '희망학교2': '',
        '희망학교3': '',
        '희망직업(본인)': '교사',
        '희망직업(부모)': '공무원',
      });
    }

    const ws = XLSX.utils.json_to_sheet(templateData);
    // 컬럼 너비 설정
    ws['!cols'] = [
      { wch: 10 }, { wch: 10 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '학생종합정보');
    XLSX.writeFile(wb, '학생종합정보_양식.xlsx');

    toast({ title: "양식 다운로드 완료", description: "엑셀 파일을 작성 후 업로드해주세요." });
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet) as any[];

      if (rows.length === 0) {
        toast({ title: "빈 파일입니다.", variant: "destructive" });
        return;
      }

      // Helper: find column value by partial key match
      const findCol = (row: any, ...keywords: string[]): string => {
        for (const key of Object.keys(row)) {
          if (keywords.every(kw => key.includes(kw))) return String(row[key] || '').trim();
        }
        return '';
      };

      // Detect format: 학번/이름 or 학년/반/번호/성명
      const firstRow = rows[0];
      const keys = Object.keys(firstRow);
      const hasGradeFormat = keys.some(k => k.includes('학년')) && keys.some(k => k.includes('반'));

      const profiles: { student_id: string; student_name: string; desired_schools: string[]; desired_job_student: string; desired_job_parent: string }[] = [];

      for (const row of rows) {
        let studentId: string;
        let studentName: string;

        if (hasGradeFormat) {
          const grade = findCol(row, '학년');
          const cls = findCol(row, '반').padStart(2, '0');
          const num = findCol(row, '번호').padStart(2, '0');
          studentName = findCol(row, '성명') || findCol(row, '이름');
          studentId = `${grade}${cls}${num}`;
        } else {
          studentId = findCol(row, '학번');
          studentName = findCol(row, '이름') || findCol(row, '성명');
        }

        if (!studentId || !studentName) continue;

        // Flexible school column matching: "희망학교1", "희망학교1(필수)", etc.
        const schools = [
          findCol(row, '희망학교1') || findCol(row, '희망', '1'),
          findCol(row, '희망학교2') || findCol(row, '희망', '2'),
          findCol(row, '희망학교3') || findCol(row, '희망', '3'),
        ].filter(Boolean);

        // Flexible job column matching
        const jobStudent = findCol(row, '희망직업', '본인') || findCol(row, '직업', '본인');
        const jobParent = findCol(row, '희망직업', '부모') || findCol(row, '직업', '부모');

        profiles.push({
          student_id: studentId,
          student_name: studentName,
          desired_schools: schools,
          desired_job_student: jobStudent,
          desired_job_parent: jobParent,
        });
      }

      if (profiles.length === 0) {
        toast({ title: "유효한 데이터가 없습니다.", variant: "destructive" });
        return;
      }

      // Upsert each profile
      let successCount = 0;
      for (const p of profiles) {
        const existing = (await supabase.from("student_profiles").select("id").eq("student_id", p.student_id).maybeSingle()).data;
        
        if (existing) {
          const { error } = await supabase.from("student_profiles").update({
            student_name: p.student_name,
            desired_schools: p.desired_schools,
            desired_job_student: p.desired_job_student,
            desired_job_parent: p.desired_job_parent,
            updated_at: new Date().toISOString(),
          }).eq("student_id", p.student_id);
          if (!error) successCount++;
        } else {
          const { error } = await supabase.from("student_profiles").insert(p);
          if (!error) successCount++;
        }
      }

      toast({ title: "업로드 완료", description: `${successCount}명의 학생 정보가 저장되었습니다.` });
      setUploadDialogOpen(false);
      fetchData();
    } catch (error: any) {
      toast({ title: "업로드 실패", description: error.message, variant: "destructive" });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <Card className="p-4 md:p-6 bg-white/60 backdrop-blur-lg border border-white/20 shadow-soft">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <User className="h-5 w-5 text-primary" />
          {isTeacher ? `3학년 ${classNumber}반 학생 종합 정보` : "학생 종합 정보"}
        </h3>
        {isCounselorOrAdmin && (
          <div className="flex gap-2">
            <Button onClick={handleDownloadTemplate} size="sm" variant="outline" className="gap-1">
              <Download className="h-4 w-4" /> 양식 다운로드
            </Button>
            <Button onClick={() => setUploadDialogOpen(true)} size="sm" variant="outline" className="gap-1">
              <Upload className="h-4 w-4" /> 엑셀 업로드
            </Button>
            <Button onClick={openAddDialog} size="sm" variant="outline" className="gap-1">
              <Plus className="h-4 w-4" /> 정보 입력
            </Button>
          </div>
        )}
      </div>

      <div className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="이름 또는 번호로 검색..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); if (!e.target.value.trim()) setSearched(false); }}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="pl-9 bg-white/80"
          />
        </div>
        <Button onClick={handleSearch} size="sm" className="shrink-0">검색</Button>
        {searched && (
          <Button onClick={handleClear} variant="outline" size="sm" className="shrink-0">초기화</Button>
        )}
      </div>

      {loading ? (
        <p className="text-center text-muted-foreground py-8">로딩 중...</p>
      ) : !searched ? (
        <p className="text-center text-muted-foreground py-8">이름 또는 번호를 입력하고 검색 버튼을 눌러주세요.</p>
      ) : mergedData.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">검색 결과가 없습니다.</p>
      ) : (
        Object.entries(grouped)
          .sort(([a], [b]) => Number(a) - Number(b))
          .map(([cls, students]) => (
            <div key={cls} className="mb-6 last:mb-0">
              {!isTeacher && (
                <h4 className="font-semibold text-sm text-muted-foreground mb-2 px-1">
                  3학년 {cls}반
                </h4>
              )}
              <div className="space-y-3">
                {students
                  .sort((a, b) => (a.new_number || 0) - (b.new_number || 0))
                  .map((s) => (
                    <Card key={s.student_id} className="p-4 bg-white/50 border border-border/30 hover:bg-white/70 transition-colors">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-muted-foreground">{s.new_number}번</span>
                          <span className="font-semibold">{s.student_name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {s.ranking && (
                            <Badge variant="secondary" className="flex items-center gap-1">
                              <Trophy className="h-3 w-3 text-amber-500" />
                              석차 {s.ranking}
                            </Badge>
                          )}
                          {isCounselorOrAdmin && (
                            <div className="flex gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEditDialog(s.student_id, s.student_name)}
                                className="h-7 w-7 p-0"
                              >
                                <Edit className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteProfile(s.student_id, s.student_name)}
                                className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                              >
                                <X className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                        <div className="flex items-start gap-2">
                          <School className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                          <div>
                            <p className="text-muted-foreground text-xs mb-1">진학희망학교</p>
                            {s.desired_schools.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {s.desired_schools.map((school, i) => (
                                  <Badge key={i} variant="outline" className="text-xs">{school}</Badge>
                                ))}
                              </div>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <Briefcase className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                          <div>
                            <p className="text-muted-foreground text-xs mb-1">희망직업 (본인)</p>
                            <span>{s.desired_job_student || "—"}</span>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <Briefcase className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
                          <div>
                            <p className="text-muted-foreground text-xs mb-1">희망직업 (부모)</p>
                            <span>{s.desired_job_parent || "—"}</span>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
              </div>
            </div>
          ))
      )}

      {/* Edit/Add Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingStudent ? `${editingStudent.studentName} 학생 정보 수정` : "학생 정보 입력"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            {!editingStudent && (
              <div className="space-y-2">
                <Label>학생 선택</Label>
                <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
                  <SelectTrigger>
                    <SelectValue placeholder="학생을 선택하세요" />
                  </SelectTrigger>
                  <SelectContent className="bg-background max-h-[300px]">
                    {allStudents.map(s => (
                      <SelectItem key={s.student_id} value={s.student_id}>
                        {s.new_class}반 {s.new_number}번 {s.student_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <School className="h-4 w-4" /> 진학희망학교 (최대 3개)
              </Label>
              {editSchools.map((school, i) => (
                <div key={i} className="flex gap-2">
                  <Input
                    value={school}
                    onChange={(e) => updateSchool(i, e.target.value)}
                    placeholder={`희망학교 ${i + 1}`}
                    className="flex-1"
                  />
                  {editSchools.length > 1 && (
                    <Button variant="ghost" size="sm" onClick={() => removeSchoolField(i)} className="h-10 w-10 p-0 shrink-0">
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
              {editSchools.length < 3 && (
                <Button variant="outline" size="sm" onClick={addSchoolField} className="gap-1">
                  <Plus className="h-3 w-3" /> 학교 추가
                </Button>
              )}
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Briefcase className="h-4 w-4" /> 희망직업 (본인)
              </Label>
              <Input
                value={editJobStudent}
                onChange={(e) => setEditJobStudent(e.target.value)}
                placeholder="학생 본인의 희망직업"
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Briefcase className="h-4 w-4" /> 희망직업 (부모)
              </Label>
              <Input
                value={editJobParent}
                onChange={(e) => setEditJobParent(e.target.value)}
                placeholder="부모의 희망직업"
              />
            </div>

            <Button onClick={handleSave} disabled={saving} className="w-full">
              {saving ? "저장 중..." : "저장"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Excel Upload Dialog */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>엑셀로 학생 정보 일괄 업로드</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="p-4 bg-muted/50 rounded-lg text-sm space-y-2">
              <p className="font-semibold">📋 엑셀 파일 형식 안내</p>
              <p>아래 컬럼명을 포함한 엑셀 파일을 업로드해주세요:</p>
              <div className="bg-background rounded p-3 text-xs font-mono">
                <p><strong>방법 1:</strong> 학번 | 이름 | 희망학교1 | 희망학교2 | 희망학교3 | 희망직업(본인) | 희망직업(부모)</p>
                <p className="mt-1"><strong>방법 2:</strong> 학년 | 반 | 번호 | 성명 | 희망학교1 | 희망학교2 | 희망학교3 | 희망직업(본인) | 희망직업(부모)</p>
              </div>
              <p className="text-muted-foreground text-xs">* 희망학교는 최대 3개, 비어있어도 됩니다. 기존 데이터는 덮어씁니다.</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleExcelUpload}
              className="hidden"
            />
            <Button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="w-full gap-2"
            >
              <Upload className="h-4 w-4" />
              {uploading ? "업로드 중..." : "파일 선택 및 업로드"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
