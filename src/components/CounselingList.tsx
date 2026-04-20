import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Search, RefreshCw, Link2, Download, FileDown, Edit, Trash2, FileText, Eye } from "lucide-react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { exportStudentRecords, exportAllRecords } from "@/lib/exportUtils";
import * as XLSX from 'xlsx';

interface CounselingListProps {
  userRole?: string | null;
}

interface CounselingRecord {
  id: string;
  student_id: string;
  student_name: string;
  counseling_date: string;
  counseling_field: string;
  counseling_types: string[];
  counseling_content: string;
  created_at: string;
  student_photo_url?: string | null;
}

const COUNSELING_FIELDS = ["진학", "진로", "학업", "교우관계", "가정", "심리정서", "기타"];
const COUNSELING_TYPES = ["개인상담", "집단상담", "학부모상담", "전화상담", "온라인상담", "긴급상담"];

export function CounselingList({ userRole }: CounselingListProps = {}) {
  const { toast } = useToast();
  const [records, setRecords] = useState<CounselingRecord[]>([]);
  const [filteredRecords, setFilteredRecords] = useState<CounselingRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [selectedStudentName, setSelectedStudentName] = useState<string | null>(null);
  
  // 수정 모달 상태
  const [editingRecord, setEditingRecord] = useState<CounselingRecord | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    counseling_date: "",
    counseling_field: "",
    counseling_types: [] as string[],
    counseling_content: "",
  });
  const [saving, setSaving] = useState(false);
  const [studentDocuments, setStudentDocuments] = useState<any[]>([]);
  const [docPreview, setDocPreview] = useState<{
    title: string;
    excelData?: { headers: string[]; rows: string[][] };
  } | null>(null);

  const getSignedUrl = async (docUrl: string) => {
    const match = docUrl.match(/student-documents\/(.+)$/);
    if (!match) return docUrl;
    const filePath = decodeURIComponent(match[1]);
    const { data, error } = await supabase.storage
      .from('student-documents')
      .createSignedUrl(filePath, 3600);
    if (error || !data?.signedUrl) return docUrl;
    return data.signedUrl;
  };
  const loadRecords = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("counseling_records")
        .select("*")
        .order("counseling_date", { ascending: false });

      if (error) throw error;

      setRecords(data || []);
      setFilteredRecords(data || []);
    } catch (error) {
      console.error("조회 실패:", error);
      toast({
        title: "조회 실패",
        description: "상담 기록을 불러오는 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredRecords(records);
    } else {
      const query = searchQuery.toLowerCase();
      const filtered = records.filter(
        (record) =>
          record.student_id.toLowerCase().includes(query) ||
          record.student_name.toLowerCase().includes(query) ||
          record.counseling_content.toLowerCase().includes(query) ||
          record.counseling_field.toLowerCase().includes(query) ||
          record.counseling_types.some(type => type.toLowerCase().includes(query)) ||
          record.counseling_date.includes(query)
      );
      setFilteredRecords(filtered);
    }
  }, [searchQuery, records]);

  // 학생별 기록 그룹화
  const groupedRecords = filteredRecords.reduce((acc, record) => {
    const key = `${record.student_id}_${record.student_name}`;
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(record);
    return acc;
  }, {} as Record<string, CounselingRecord[]>);

  const handleShareLink = (studentId: string, studentName: string) => {
    const baseUrl = window.location.origin;
    const shareUrl = `${baseUrl}/shared?student_id=${encodeURIComponent(studentId)}&student_name=${encodeURIComponent(studentName)}`;
    
    navigator.clipboard.writeText(shareUrl);
    toast({
      title: "링크 복사 완료",
      description: "담임 공유 링크가 클립보드에 복사되었습니다.",
    });
  };

  const handleDownloadStudent = (studentId: string, studentName: string) => {
    const studentRecords = records.filter(r => r.student_id === studentId);
    exportStudentRecords(studentId, studentName, studentRecords);
    toast({
      title: "다운로드 완료",
      description: `${studentName}의 상담 기록을 다운로드했습니다.`,
    });
  };

  const handleDownloadAll = () => {
    exportAllRecords(records);
    toast({
      title: "다운로드 완료",
      description: "전체 학생 상담 기록을 다운로드했습니다.",
    });
  };

  const handleEditClick = (record: CounselingRecord) => {
    setEditingRecord(record);
    setEditForm({
      counseling_date: record.counseling_date,
      counseling_field: record.counseling_field,
      counseling_types: record.counseling_types,
      counseling_content: record.counseling_content,
    });
    setIsEditDialogOpen(true);
  };

  const handleEditSave = async () => {
    if (!editingRecord) return;

    if (!editForm.counseling_date || !editForm.counseling_field || editForm.counseling_types.length === 0 || !editForm.counseling_content.trim()) {
      toast({
        title: "입력 오류",
        description: "모든 필수 항목을 입력해주세요.",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from("counseling_records")
        .update({
          counseling_date: editForm.counseling_date,
          counseling_field: editForm.counseling_field,
          counseling_types: editForm.counseling_types,
          counseling_content: editForm.counseling_content.trim(),
        })
        .eq("id", editingRecord.id);

      if (error) throw error;

      toast({
        title: "수정 완료",
        description: "상담 기록이 수정되었습니다.",
      });
      
      setIsEditDialogOpen(false);
      setEditingRecord(null);
      loadRecords();
    } catch (error) {
      console.error("수정 실패:", error);
      toast({
        title: "수정 실패",
        description: "상담 기록 수정 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (record: CounselingRecord) => {
    if (!confirm(`${record.student_name}의 ${format(new Date(record.counseling_date), "yyyy-MM-dd")} 상담 기록을 삭제하시겠습니까?`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from("counseling_records")
        .delete()
        .eq("id", record.id);

      if (error) throw error;

      toast({
        title: "삭제 완료",
        description: "상담 기록이 삭제되었습니다.",
      });
      
      loadRecords();
    } catch (error) {
      console.error("삭제 실패:", error);
      toast({
        title: "삭제 실패",
        description: "상담 기록 삭제 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    }
  };

  const toggleCounselingType = (type: string) => {
    setEditForm(prev => ({
      ...prev,
      counseling_types: prev.counseling_types.includes(type)
        ? prev.counseling_types.filter(t => t !== type)
        : [...prev.counseling_types, type]
    }));
  };

  return (
    <>
      <Card className="p-6 shadow-medium">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <Search className="w-5 h-5 text-primary" />
            상담 기록 조회
          </h3>
          <div className="flex gap-2">
            {userRole !== 'teacher' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadAll}
                  disabled={records.length === 0}
                >
                  <FileDown className="w-4 h-4 mr-2" />
                  전체 다운로드
                </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={loadRecords}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              새로고침
            </Button>
          </div>
        </div>

        <div className="mb-6">
          <Input
            placeholder="학생 정보, 상담 내용, 분야, 유형, 날짜로 검색..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="max-w-md"
          />
        </div>

        {Object.keys(groupedRecords).length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            {searchQuery ? "검색 결과가 없습니다." : "저장된 상담 기록이 없습니다."}
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedRecords).map(([key, studentRecords]) => {
              const [studentId, studentName] = key.split('_');
              const isExpanded = selectedStudentId === studentId;
              
              return (
                <Card
                  key={key}
                  className="p-5 border-l-4 border-l-primary"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h4 className="font-bold text-xl mb-1">
                        {studentId} {studentName}
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        총 {studentRecords.length}건의 상담 기록
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {userRole !== 'teacher' && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleShareLink(studentId, studentName)}
                          >
                            <Link2 className="w-4 h-4 mr-1" />
                            링크 공유
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDownloadStudent(studentId, studentName)}
                          >
                            <Download className="w-4 h-4 mr-1" />
                            다운로드
                          </Button>
                        </>
                      )}
                      <Button
                        size="sm"
                        variant="default"
                        onClick={async () => {
                          if (isExpanded) {
                            setSelectedStudentId(null);
                            setSelectedStudentName(null);
                            setStudentDocuments([]);
                          } else {
                            setSelectedStudentId(studentId);
                            setSelectedStudentName(studentName);
                            const { data: docs } = await supabase
                              .from("student_documents")
                              .select("*")
                              .or(`student_id.eq.${studentId},student_name.ilike.%${studentName}%`)
                              .order("uploaded_at", { ascending: false });
                            setStudentDocuments(docs || []);
                          }
                        }}
                      >
                        {isExpanded ? "접기" : "상세보기"}
                      </Button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 space-y-3 border-t pt-4">
                      {studentRecords.map((record) => (
                        <div
                          key={record.id}
                          className="bg-accent/10 p-4 rounded-lg relative"
                        >
                          <div className="absolute top-4 right-4 flex gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEditClick(record)}
                            >
                              <Edit className="w-4 h-4 text-primary" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDelete(record)}
                            >
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          </div>

                          <div className="flex items-start justify-between mb-2 pr-20">
                            <div>
                              <p className="text-sm text-muted-foreground mb-1">
                                {format(new Date(record.counseling_date), "PPP", { locale: ko })}
                              </p>
                              <div className="flex flex-wrap gap-1">
                                {record.counseling_field.split(',').map((field, i) => (
                                  <Badge key={i} variant="secondary">{field.trim()}</Badge>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2 mb-3">
                            {record.counseling_types.map((type) => (
                              <Badge key={type} variant="outline" className="text-xs">
                                {type}
                              </Badge>
                            ))}
                          </div>

                          <div className="bg-card p-3 rounded">
                            <p className="text-sm whitespace-pre-wrap">
                              {record.counseling_content}
                            </p>
                          </div>

                          <p className="text-xs text-muted-foreground mt-2">
                            기록일시: {new Date(record.created_at).toLocaleString('ko-KR')}
                          </p>
                        </div>
                      ))}

                      {/* 학생 관련 자료 */}
                      {studentDocuments.length > 0 && (
                        <div className="mt-4 pt-4 border-t">
                          <h5 className="font-semibold text-sm mb-3 flex items-center gap-2">
                            <FileText className="w-4 h-4 text-primary" />
                            관련 자료 ({studentDocuments.length}건)
                          </h5>
                          <div className="space-y-2">
                            {studentDocuments.map((doc: any) => (
                              <div key={doc.id} className="flex items-center justify-between bg-card p-3 rounded-lg border">
                                <div className="flex-1">
                                  <p className="text-sm font-medium">{doc.document_title}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {new Date(doc.uploaded_at).toLocaleString('ko-KR')}
                                  </p>
                                </div>
                                {doc.document_type === 'file' && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={async () => {
                                      const url = doc.document_title.toLowerCase();
                                      if (url.includes('.xlsx') || url.includes('.xls')) {
                                        try {
                                          const signedUrl = await getSignedUrl(doc.document_url);
                                          const response = await fetch(signedUrl);
                                          const arrayBuffer = await response.arrayBuffer();
                                          const workbook = XLSX.read(arrayBuffer, { type: 'array' });
                                          const sheetName = workbook.SheetNames[0];
                                          const worksheet = workbook.Sheets[sheetName];
                                          const jsonData = XLSX.utils.sheet_to_json<string[]>(worksheet, { header: 1 });
                                          const headers = (jsonData[0] || []).map(h => String(h || ''));
                                          const rows = jsonData.slice(1).map(row =>
                                            (row as any[]).map(cell => String(cell ?? ''))
                                          );
                                          setDocPreview({ title: doc.document_title, excelData: { headers, rows } });
                                        } catch {
                                          toast({ title: "파일을 읽을 수 없습니다", variant: "destructive" });
                                        }
                                      } else if (url.includes('.pdf')) {
                                        const signedUrl = await getSignedUrl(doc.document_url);
                                        window.open(signedUrl, '_blank');
                                      }
                                    }}
                                  >
                                    <Eye className="w-4 h-4" />
                                  </Button>
                                )}
                                {doc.document_type === 'memo' && (
                                  <p className="text-sm text-muted-foreground max-w-xs truncate">{doc.document_url}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </Card>

      {/* 수정 다이얼로그 */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>상담 기록 수정</DialogTitle>
          </DialogHeader>
          
          {editingRecord && (
            <div className="space-y-4 py-4">
              <div className="bg-accent/20 p-3 rounded-lg">
                <p className="text-sm font-medium">
                  {editingRecord.student_id} {editingRecord.student_name}
                </p>
              </div>

              <div>
                <Label>상담 일자 *</Label>
                <Input
                  type="date"
                  value={editForm.counseling_date}
                  onChange={(e) => setEditForm(prev => ({ ...prev, counseling_date: e.target.value }))}
                />
              </div>

              <div>
                <Label>상담 분야 *</Label>
                <Select
                  value={editForm.counseling_field}
                  onValueChange={(value) => setEditForm(prev => ({ ...prev, counseling_field: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="선택하세요" />
                  </SelectTrigger>
                  <SelectContent className="bg-background z-50">
                    {COUNSELING_FIELDS.map((field) => (
                      <SelectItem key={field} value={field}>
                        {field}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>상담 유형 * (복수 선택 가능)</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {COUNSELING_TYPES.map((type) => (
                    <Badge
                      key={type}
                      variant={editForm.counseling_types.includes(type) ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => toggleCounselingType(type)}
                    >
                      {type}
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <Label>상담 내용 *</Label>
                <Textarea
                  value={editForm.counseling_content}
                  onChange={(e) => setEditForm(prev => ({ ...prev, counseling_content: e.target.value }))}
                  rows={10}
                  placeholder="상담 내용을 입력하세요"
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsEditDialogOpen(false)}
              disabled={saving}
            >
              취소
            </Button>
            <Button
              onClick={handleEditSave}
              disabled={saving}
            >
              {saving ? "저장 중..." : "저장"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Excel 미리보기 다이얼로그 */}
      <Dialog open={!!docPreview} onOpenChange={() => setDocPreview(null)}>
        <DialogContent className="max-w-5xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>{docPreview?.title}</DialogTitle>
          </DialogHeader>
          <div className="overflow-auto max-h-[75vh]">
            {docPreview?.excelData && (
              <Table>
                <TableHeader>
                  <TableRow>
                    {docPreview.excelData.headers.map((header, i) => (
                      <TableHead key={i} className="whitespace-nowrap font-bold">{header}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {docPreview.excelData.rows.map((row, i) => (
                    <TableRow key={i}>
                      {row.map((cell, j) => (
                        <TableCell key={j} className="whitespace-nowrap">{cell}</TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
