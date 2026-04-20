import { useState } from "react";
import { Upload, FileSpreadsheet, AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { parseStudentList, StudentRecord } from "@/lib/excelParser";

interface StudentSidebarProps {
  onStudentsLoaded: (students: StudentRecord[]) => void;
}

export function StudentSidebar({ onStudentsLoaded }: StudentSidebarProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<string>("");
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const { toast } = useToast();

  const handleFileUpload = async (file: File) => {
    try {
      const validExtensions = ['.xlsx', '.xls', '.csv'];
      const fileExtension = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
      
      if (!validExtensions.includes(fileExtension)) {
        throw new Error('엑셀(.xlsx, .xls) 또는 CSV 파일만 업로드 가능합니다.');
      }

      const students = await parseStudentList(file);
      
      if (students.length === 0) {
        throw new Error('파일에서 학생 정보를 찾을 수 없습니다.');
      }

      setStudents(students);
      onStudentsLoaded(students);
      setUploadedFile(file.name);
      
      toast({
        title: "명렬표 업로드 완료",
        description: `${students.length}명의 학생 정보를 불러왔습니다.`,
      });
    } catch (error) {
      toast({
        title: "업로드 실패",
        description: error instanceof Error ? error.message : "오류가 발생했습니다.",
        variant: "destructive",
      });
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
  };

  return (
    <aside className="w-80 bg-gradient-subtle border-r border-border p-6 space-y-6 overflow-y-auto">
      <div>
        <h2 className="text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent mb-2">
          학생 진로상담 관리
        </h2>
        <p className="text-sm text-muted-foreground">
          학생 명렬표를 업로드하여 시작하세요
        </p>
      </div>

      <Card className="p-4 shadow-soft">
        <Label htmlFor="student-file" className="text-sm font-semibold mb-3 block">
          📋 학생 명렬표 업로드
        </Label>
        
        <div
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all ${
            isDragging ? "border-primary bg-accent/50" : "border-border hover:border-primary/50 hover:bg-accent/20"
          }`}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => document.getElementById("student-file")?.click()}
        >
          <Upload className="w-8 h-8 mx-auto mb-3 text-primary" />
          <p className="text-sm font-medium mb-1">
            {uploadedFile || "파일을 드래그하거나 클릭하여 업로드"}
          </p>
          <p className="text-xs text-muted-foreground">
            엑셀(.xlsx, .xls) 또는 CSV 파일
          </p>
          <input
            id="student-file"
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={handleFileInput}
          />
        </div>

        {uploadedFile && (
          <div className="mt-3 flex items-center gap-2 text-sm text-primary">
            <FileSpreadsheet className="w-4 h-4" />
            <span className="truncate">{uploadedFile}</span>
          </div>
        )}
      </Card>

      <Alert className="bg-accent/50 border-accent-foreground/20">
        <AlertCircle className="h-4 w-4 text-accent-foreground" />
        <AlertDescription className="text-xs text-accent-foreground">
          <strong>파일 형식 안내:</strong><br />
          1. <strong>"학번", "이름"</strong> 컬럼 또는<br />
          2. <strong>"학년", "반", "번호", "성명"</strong> 컬럼<br />
          예시: 3학년 1반 5번 홍길동 → 학번 30105
        </AlertDescription>
      </Alert>

      {students.length > 0 && (
        <Card className="p-4 shadow-soft border-2 border-primary/50 bg-primary/10">
          <Label className="text-sm font-semibold mb-3 block">
            📝 학생 메모/링크 관리
          </Label>
          <p className="text-xs text-muted-foreground mb-3">
            학생별로 중요한 링크나 메모를 저장하세요
          </p>
          <Button
            type="button"
            variant="outline"
            className="w-full border-primary/30 hover:bg-primary/5"
            onClick={() => {
              toast({
                title: "학생 자료 탭으로 이동하세요",
                description: "상단의 '📁 학생 자료' 탭에서 메모와 링크를 관리할 수 있습니다.",
              });
            }}
          >
            메모/링크 관리하기
          </Button>
        </Card>
      )}

      {students.length === 0 && (
        <Alert className="bg-muted border-muted-foreground/20">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs">
            학생 명렬표를 먼저 업로드하세요.
          </AlertDescription>
        </Alert>
      )}
    </aside>
  );
}
