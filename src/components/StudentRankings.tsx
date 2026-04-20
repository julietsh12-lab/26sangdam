import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Search, Trophy } from "lucide-react";

interface StudentRecord {
  id: string;
  student_name: string;
  new_grade: number;
  new_class: number;
  new_number: number | null;
  ranking: number | null;
  note: string | null;
}

interface StudentRankingsProps {
  classNumber?: number | null;
  isTeacher?: boolean;
}

export function StudentRankings({ classNumber, isTeacher }: StudentRankingsProps) {
  const [records, setRecords] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    const fetchRecords = async () => {
      setLoading(true);
      let query = supabase
        .from("student_records")
        .select("id, student_name, new_grade, new_class, new_number, ranking, note")
        .eq("new_grade", 3)
        .order("new_class")
        .order("new_number");

      if (isTeacher && classNumber) {
        query = query.eq("new_class", classNumber);
      }

      const { data, error } = await query;
      if (!error && data) {
        setRecords(data);
      }
      setLoading(false);
    };
    fetchRecords();
  }, [classNumber, isTeacher]);

  const handleSearch = () => {
    if (search.trim()) {
      setSearched(true);
    }
  };

  const handleClear = () => {
    setSearch("");
    setSearched(false);
  };

  const filtered = searched
    ? records.filter((r) => {
        const studentId = `${r.new_grade}${String(r.new_class).padStart(2, '0')}${String(r.new_number || 0).padStart(2, '0')}`;
        return r.student_name.includes(search.trim()) ||
          studentId.includes(search.trim()) ||
          String(r.new_number).includes(search.trim());
      })
    : [];

  const grouped = filtered.reduce((acc, r) => {
    const key = r.new_class;
    if (!acc[key]) acc[key] = [];
    acc[key].push(r);
    return acc;
  }, {} as Record<number, StudentRecord[]>);

  return (
    <Card className="p-4 md:p-6 bg-white/60 backdrop-blur-lg border border-white/20 shadow-soft">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-500" />
          {isTeacher ? `3학년 ${classNumber}반 학생 석차` : "학생 석차 현황"}
        </h3>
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
        <Button onClick={handleSearch} size="sm" className="shrink-0">
          검색
        </Button>
        {searched && (
          <Button onClick={handleClear} variant="outline" size="sm" className="shrink-0">
            초기화
          </Button>
        )}
      </div>

      {loading ? (
        <p className="text-center text-muted-foreground py-8">로딩 중...</p>
      ) : !searched ? (
        <p className="text-center text-muted-foreground py-8">이름 또는 번호를 입력하고 검색 버튼을 눌러주세요.</p>
      ) : filtered.length === 0 ? (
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
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/50">
                      <th className="text-left py-2 px-2 font-medium text-muted-foreground">번호</th>
                      <th className="text-left py-2 px-2 font-medium text-muted-foreground">이름</th>
                      <th className="text-center py-2 px-2 font-medium text-muted-foreground">석차</th>
                      <th className="text-left py-2 px-2 font-medium text-muted-foreground">비고</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students
                      .sort((a, b) => (a.new_number || 0) - (b.new_number || 0))
                      .map((s) => (
                        <tr key={s.id} className="border-b border-border/20 hover:bg-white/30 transition-colors">
                          <td className="py-2 px-2">{s.new_number}</td>
                          <td className="py-2 px-2 font-medium">{s.student_name}</td>
                          <td className="py-2 px-2 text-center">
                            {s.ranking ? (
                              <span className={
                                s.ranking <= 10 ? "text-amber-600 font-bold" :
                                s.ranking <= 50 ? "text-emerald-600 font-semibold" :
                                ""
                              }>
                                {s.ranking}
                              </span>
                            ) : "—"}
                          </td>
                          <td className="py-2 px-2 text-muted-foreground">{s.note || ""}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))
      )}
    </Card>
  );
}
