import { useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { StudentRecord, parseStudentList } from "@/lib/excelParser";
import { Link as LinkIcon, StickyNote, Trash2, ExternalLink, Upload, Users, Plus, Search, FileText, Eye } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import * as XLSX from 'xlsx';
interface StudentDocumentsProps {
  students: StudentRecord[];
  onStudentsLoaded: (students: StudentRecord[]) => void;
}
export function StudentDocuments({
  students,
  onStudentsLoaded
}: StudentDocumentsProps) {
  const {
    toast
  } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const documentFileInputRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [documentTitle, setDocumentTitle] = useState("");
  const [documentUrl, setDocumentUrl] = useState("");
  const [documentContent, setDocumentContent] = useState("");
  const [studentInfo, setStudentInfo] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [previewFile, setPreviewFile] = useState<{
    url: string;
    type: string;
    title: string;
    excelData?: { headers: string[]; rows: string[][] };
  } | null>(null);
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const validExtensions = ['.xlsx', '.xls', '.csv'];
    const fileExtension = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
    if (!validExtensions.includes(fileExtension)) {
      toast({
        title: "지원하지 않는 파일 형식입니다",
        description: "엑셀(.xlsx, .xls) 또는 CSV 파일만 업로드 가능합니다.",
        variant: "destructive"
      });
      return;
    }
    setUploading(true);
    try {
      const parsedStudents = await parseStudentList(file);
      onStudentsLoaded(parsedStudents);
      toast({
        title: "명렬표 업로드 완료",
        description: `${parsedStudents.length}명의 학생 정보를 불러왔습니다.`
      });
    } catch (error: any) {
      toast({
        title: "업로드 실패",
        description: error.message || "파일을 읽는 중 오류가 발생했습니다.",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };
  const loadAllDocuments = async () => {
    setLoading(true);
    try {
      const {
        data,
        error
      } = await supabase.from('student_documents').select('*').order('uploaded_at', {
        ascending: false
      });
      if (error) throw error;
      setDocuments(data || []);
    } catch (error) {
      console.error(error);
      toast({
        title: "조회 실패",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadAllDocuments();
  }, []);
  const handleSave = async () => {
    if (!documentTitle.trim()) {
      toast({
        title: "제목을 입력하세요",
        variant: "destructive"
      });
      return;
    }
    if (!documentUrl.trim() && !documentContent.trim()) {
      toast({
        title: "링크 또는 메모를 입력하세요",
        variant: "destructive"
      });
      return;
    }
    setSaving(true);
    try {
      await supabase.from('student_documents').insert({
        student_id: studentInfo.trim() || '미지정',
        student_name: studentInfo.trim() || '미지정',
        document_title: documentTitle.trim(),
        document_url: documentUrl.trim() || documentContent.trim(),
        document_type: documentUrl.trim() ? 'link' : 'memo'
      });
      toast({
        title: "저장 완료"
      });
      setDocumentTitle("");
      setDocumentUrl("");
      setDocumentContent("");
      setStudentInfo("");
      loadAllDocuments();
    } catch (error) {
      toast({
        title: "저장 실패",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };
  const handleFileUploadToStorage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const validExtensions = ['.pdf', '.xlsx', '.xls', '.doc', '.docx'];
    const fileExtension = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
    if (!validExtensions.includes(fileExtension)) {
      toast({
        title: "지원하지 않는 파일 형식입니다",
        description: "PDF, Excel, Word 파일만 업로드 가능합니다.",
        variant: "destructive"
      });
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      toast({
        title: "파일 크기 초과",
        description: "20MB 이하의 파일만 업로드 가능합니다.",
        variant: "destructive"
      });
      return;
    }
    setUploadingFile(true);
    try {
      const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const fileName = `${Date.now()}_${safeFileName}`;
      const {
        data,
        error
      } = await supabase.storage.from('student-documents').upload(fileName, file);
      if (error) throw error;
      const {
        data: {
          publicUrl
        }
      } = supabase.storage.from('student-documents').getPublicUrl(fileName);
      await supabase.from('student_documents').insert({
        student_id: studentInfo.trim() || '미지정',
        student_name: studentInfo.trim() || '미지정',
        document_title: file.name,
        document_url: publicUrl,
        document_type: 'file'
      });
      toast({
        title: "파일 업로드 완료"
      });
      setStudentInfo("");
      loadAllDocuments();
    } catch (error: any) {
      toast({
        title: "업로드 실패",
        description: error.message || "파일 업로드 중 오류가 발생했습니다.",
        variant: "destructive"
      });
    } finally {
      setUploadingFile(false);
      if (documentFileInputRef.current) {
        documentFileInputRef.current.value = '';
      }
    }
  };
  const handleDelete = async (id: string) => {
    if (!confirm('삭제하시겠습니까?')) return;
    try {
      await supabase.from('student_documents').delete().eq('id', id);
      setDocuments(documents.filter(doc => doc.id !== id));
      toast({
        title: "삭제 완료"
      });
    } catch (error) {
      toast({
        title: "삭제 실패",
        variant: "destructive"
      });
    }
  };
  const getSignedUrl = async (docUrl: string) => {
    // Extract file path from the public URL
    const match = docUrl.match(/student-documents\/(.+)$/);
    if (!match) return docUrl;
    const filePath = decodeURIComponent(match[1]);
    const { data, error } = await supabase.storage
      .from('student-documents')
      .createSignedUrl(filePath, 3600);
    if (error || !data?.signedUrl) return docUrl;
    return data.signedUrl;
  };

  const handlePreview = async (doc: any) => {
    const fileType = doc.document_title.toLowerCase();
    let type = 'link';
    if (fileType.includes('.pdf')) {
      type = 'pdf';
    } else if (fileType.includes('.xlsx') || fileType.includes('.xls')) {
      type = 'excel';
    } else if (fileType.includes('.doc')) {
      type = 'word';
    }

    if (type === 'excel') {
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

        setPreviewFile({
          url: doc.document_url,
          type,
          title: doc.document_title,
          excelData: { headers, rows }
        });
      } catch (error) {
        console.error('Excel parse error:', error);
        toast({ title: "파일을 읽을 수 없습니다", variant: "destructive" });
      }
    } else if (type === 'pdf') {
      const signedUrl = await getSignedUrl(doc.document_url);
      setPreviewFile({ url: signedUrl, type, title: doc.document_title });
    } else {
      setPreviewFile({ url: doc.document_url, type, title: doc.document_title });
    }
  };
  const filteredDocuments = documents.filter(doc => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return doc.document_title?.toLowerCase().includes(query) || doc.document_url?.toLowerCase().includes(query) || doc.student_name?.toLowerCase().includes(query) || doc.student_id?.toLowerCase().includes(query);
  });
  return <div className="space-y-6">
      <Card className="p-6 shadow-medium bg-gradient-to-br from-card to-accent/5">
        <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Users className="w-5 h-5 text-primary" />
          학생 명렬표 업로드
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          엑셀(.xlsx, .xls) 또는 CSV 파일로 학생 명렬표를 업로드하세요.<br />
          형식 1: "학번", "이름" 컬럼 | 형식 2: "학년", "반", "번호", "성명" 컬럼
        </p>
        <div className="flex items-center gap-3">
          <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleFileUpload} className="hidden" id="student-list-upload" />
          <Button onClick={() => fileInputRef.current?.click()} disabled={uploading} variant="default" className="w-full bg-gradient-to-r from-primary via-accent to-secondary hover:opacity-90 transition-opacity shadow-soft hover:shadow-medium">
            <Upload className="mr-2 h-4 w-4" />
            {uploading ? "업로드 중..." : "명렬표 파일 선택"}
          </Button>
        </div>
        {students.length > 0 && <p className="text-sm text-primary font-medium mt-3">
            ✓ 현재 {students.length}명의 학생 정보가 로드되어 있습니다.
          </p>}
      </Card>

      <Card className="p-6 shadow-medium border-2 border-accent/30">
        <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5 text-accent-foreground" />
          파일 업로드 (PDF, Excel, Word)
        </h3>
        <div className="space-y-4">
          <div>
            <Label>학생 정보 (선택)</Label>
            <Input placeholder="예: 30101 홍길동 또는 파일 주제" value={studentInfo} onChange={e => setStudentInfo(e.target.value)} />
          </div>
          <div>
            <input ref={documentFileInputRef} type="file" accept=".pdf,.xlsx,.xls,.doc,.docx" onChange={handleFileUploadToStorage} className="hidden" id="document-file-upload" />
            <Button onClick={() => documentFileInputRef.current?.click()} disabled={uploadingFile} variant="outline" className="w-full">
              <Upload className="mr-2 h-4 w-4" />
              {uploadingFile ? "업로드 중..." : "파일 선택 (PDF, Excel, Word)"}
            </Button>
            <p className="text-xs text-muted-foreground mt-2">
              최대 20MB, PDF/Excel/Word 파일 업로드 가능
            </p>
          </div>
        </div>
      </Card>

      <Card className="p-6 shadow-medium border-2 border-primary/30">
        <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Plus className="w-5 h-5 text-primary" />
          메모/링크 추가
        </h3>
        <div className="space-y-4">
          <div>
            <Label>학생 정보 (선택)</Label>
            <Input placeholder="예: 30101 홍길동 또는 메모 주제" value={studentInfo} onChange={e => setStudentInfo(e.target.value)} />
            <p className="text-xs text-muted-foreground mt-1">
              학생 관련 메모가 아니면 비워두거나 메모 주제를 입력하세요
            </p>
          </div>
          <div>
            <Label>제목 *</Label>
            <Input placeholder="제목" value={documentTitle} onChange={e => setDocumentTitle(e.target.value)} />
          </div>
          <div>
            <Label>링크 URL (선택)</Label>
            <Input type="url" placeholder="https://..." value={documentUrl} onChange={e => setDocumentUrl(e.target.value)} />
          </div>
          <div>
            <Label>메모 (선택)</Label>
            <Textarea placeholder="메모 내용" value={documentContent} onChange={e => setDocumentContent(e.target.value)} rows={4} />
          </div>
          <Button onClick={handleSave} disabled={saving} className="w-full bg-red-400 hover:bg-red-300">
            {saving ? "저장 중..." : "저장"}
          </Button>
        </div>
      </Card>

      <Card className="p-6 shadow-medium">
        <h3 className="text-xl font-bold mb-4">
          전체 메모/링크 목록 ({filteredDocuments.length}개)
        </h3>
        <div className="mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="제목, 내용, 학생 정보로 검색..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-10" />
          </div>
        </div>
        {loading ? <p className="text-center text-muted-foreground py-8">
            불러오는 중...
          </p> : filteredDocuments.length > 0 ? <div className="space-y-3">
            {filteredDocuments.map(doc => <div key={doc.id} className="flex items-start justify-between p-4 border rounded-lg hover:bg-accent/20 transition-colors">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    {doc.document_type === 'link' ? <LinkIcon className="w-4 h-4 text-primary" /> : doc.document_type === 'file' ? <FileText className="w-4 h-4 text-accent-foreground" /> : <StickyNote className="w-4 h-4 text-accent-foreground" />}
                    <p className="font-medium">{doc.document_title}</p>
                    {doc.student_id !== '미지정' && <Badge variant="outline" className="text-xs">
                        {doc.student_id} {doc.student_name}
                      </Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">{doc.document_url}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(doc.uploaded_at).toLocaleString('ko-KR')}
                  </p>
                </div>
                <div className="flex gap-2 ml-4">
                  {doc.document_type === 'file' && <Button variant="ghost" size="sm" onClick={() => handlePreview(doc)}>
                      <Eye className="h-4 w-4" />
                    </Button>}
                  {doc.document_type === 'link' && <Button variant="ghost" size="sm" onClick={() => window.open(doc.document_url, '_blank')}>
                      <ExternalLink className="h-4 w-4" />
                    </Button>}
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(doc.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>)}
          </div> : <p className="text-center text-muted-foreground py-8">
            등록된 메모/링크가 없습니다.
          </p>}
      </Card>

      <Dialog open={!!previewFile} onOpenChange={() => setPreviewFile(null)}>
        <DialogContent className="max-w-5xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>{previewFile?.title}</DialogTitle>
          </DialogHeader>
          <div className="overflow-auto max-h-[75vh]">
            {previewFile?.type === 'pdf' ? (
              <iframe src={previewFile.url} className="w-full h-[70vh]" title="PDF 미리보기" />
            ) : previewFile?.type === 'excel' && previewFile.excelData ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    {previewFile.excelData.headers.map((header, i) => (
                      <TableHead key={i} className="whitespace-nowrap font-bold">{header}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {previewFile.excelData.rows.map((row, i) => (
                    <TableRow key={i}>
                      {row.map((cell, j) => (
                        <TableCell key={j} className="whitespace-nowrap">{cell}</TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : previewFile?.type === 'word' ? (
              <div className="text-center py-12">
                <FileText className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground mb-4">Word 파일은 브라우저에서 미리보기를 지원하지 않습니다.</p>
                <Button onClick={() => window.open(previewFile.url, '_blank')}>파일 다운로드</Button>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">미리보기를 사용할 수 없습니다.</div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>;
}