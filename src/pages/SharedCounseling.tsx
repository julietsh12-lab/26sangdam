import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

interface CounselingRecord {
  id: string;
  student_id: string;
  student_name: string;
  counseling_date: string;
  counseling_field: string;
  counseling_types: string[];
  counseling_content: string;
  created_at: string;
}

export default function SharedCounseling() {
  const [searchParams] = useSearchParams();
  const [records, setRecords] = useState<CounselingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const studentId = searchParams.get("student_id");
  const studentName = searchParams.get("student_name");

  useEffect(() => {
    const loadRecords = async () => {
      if (!studentId) {
        setError("학생 정보가 없습니다.");
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("counseling_records")
          .select("*")
          .eq("student_id", studentId)
          .order("counseling_date", { ascending: false });

        if (error) throw error;

        setRecords(data || []);
      } catch (err) {
        console.error("조회 실패:", err);
        setError("상담 기록을 불러오는 중 오류가 발생했습니다.");
      } finally {
        setLoading(false);
      }
    };

    loadRecords();
  }, [studentId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-accent/5 to-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">상담 기록을 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-accent/5 to-background flex items-center justify-center p-6">
        <Card className="p-8 max-w-md text-center">
          <p className="text-destructive text-lg">{error}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-accent/5 to-background">
      <main className="container mx-auto px-6 py-12">
        <header className="mb-8 text-center">
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary via-accent-foreground to-primary bg-clip-text text-transparent">
            {studentName || studentId}님의 상담 기록
          </h1>
          <p className="text-muted-foreground">
            총 {records.length}건의 상담 기록
          </p>
        </header>

        <div className="max-w-4xl mx-auto space-y-4">
          {records.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">저장된 상담 기록이 없습니다.</p>
            </Card>
          ) : (
            records.map((record) => (
              <Card
                key={record.id}
                className="p-6 shadow-medium border-l-4 border-l-primary"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">
                      {format(new Date(record.counseling_date), "PPP", { locale: ko })}
                    </p>
                    <Badge variant="secondary" className="text-sm">
                      {record.counseling_field}
                    </Badge>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                  {record.counseling_types.map((type) => (
                    <Badge key={type} variant="outline" className="text-xs">
                      {type}
                    </Badge>
                  ))}
                </div>

                <div className="bg-accent/20 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">상담 내용</h4>
                  <p className="text-foreground/80 whitespace-pre-wrap">
                    {record.counseling_content}
                  </p>
                </div>

                <p className="text-xs text-muted-foreground mt-4">
                  기록일시: {new Date(record.created_at).toLocaleString('ko-KR')}
                </p>
              </Card>
            ))
          )}
        </div>
      </main>
    </div>
  );
}
