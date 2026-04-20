import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Trash2, UserPlus, Users } from "lucide-react";

interface Teacher {
  id: string;
  email: string;
  full_name: string | null;
  class_number: number | null;
  teacher_password: string | null;
}

export function TeacherManagement() {
  const { toast } = useToast();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  const [newTeacher, setNewTeacher] = useState({
    fullName: "",
    classNumber: "",
  });
  const [createdPassword, setCreatedPassword] = useState<string | null>(null);

  const loadTeachers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-teacher", {
        body: { action: "list" },
      });
      if (error) throw error;
      setTeachers(data.teachers || []);
    } catch (error: any) {
      toast({ title: "조회 실패", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeachers();
  }, []);

  const generatePassword = () => {
    const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
    return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeacher.classNumber) {
      toast({ title: "반을 선택해주세요", variant: "destructive" });
      return;
    }
    setCreating(true);
    const password = generatePassword();
    try {
      const classNum = parseInt(newTeacher.classNumber);
      const email = `teacher-class${classNum}@school.internal`;
      const { data, error } = await supabase.functions.invoke("create-teacher", {
        body: {
          action: "create",
          email,
          password,
          fullName: newTeacher.fullName,
          classNumber: classNum,
        },
      });
      if (error) throw error;
      if (data.error) throw new Error(data.error);

      setCreatedPassword(password);
      toast({ title: "담임 계정 생성 완료", description: `${newTeacher.fullName} 선생님 (${newTeacher.classNumber}반) - 비밀번호: ${password}` });
      setNewTeacher({ fullName: "", classNumber: "" });
      loadTeachers();
    } catch (error: any) {
      toast({ title: "생성 실패", description: error.message, variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (userId: string, name: string | null) => {
    if (!confirm(`${name || "이 선생님"} 계정을 삭제하시겠습니까?`)) return;
    try {
      const { data, error } = await supabase.functions.invoke("create-teacher", {
        body: { action: "delete", userId },
      });
      if (error) throw error;
      if (data.error) throw new Error(data.error);

      toast({ title: "삭제 완료" });
      loadTeachers();
    } catch (error: any) {
      toast({ title: "삭제 실패", description: error.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6">
      {/* 계정 생성 폼 */}
      <Card className="p-6 bg-white/60 backdrop-blur-lg border border-white/20 shadow-soft">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <UserPlus className="h-5 w-5" />
          담임 선생님 계정 생성
        </h3>
        <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>이름</Label>
            <Input
              placeholder="김담임"
              value={newTeacher.fullName}
              onChange={(e) => setNewTeacher({ ...newTeacher, fullName: e.target.value })}
              className="bg-white/80"
              required
            />
          </div>
          <div className="space-y-2">
            <Label>담당 반</Label>
            <Select value={newTeacher.classNumber} onValueChange={(v) => setNewTeacher({ ...newTeacher, classNumber: v })}>
              <SelectTrigger className="bg-white/80">
                <SelectValue placeholder="반 선택" />
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    3학년 {n}반
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Button type="submit" disabled={creating} className="w-full bg-gradient-to-r from-purple-500 to-blue-500 text-white hover:from-purple-600 hover:to-blue-600">
              {creating ? "생성 중..." : "계정 생성"}
            </Button>
          </div>
        </form>
        {createdPassword && (
          <div className="mt-4 p-4 rounded-lg bg-green-50 border border-green-200">
            <p className="text-sm font-medium text-green-800">✅ 생성된 비밀번호 (선생님께 전달해주세요):</p>
            <p className="text-lg font-mono font-bold text-green-900 mt-1 select-all">{createdPassword}</p>
            <p className="text-xs text-green-600 mt-1">로그인 시 이메일 대신 반 번호(예: 1)를 입력합니다.</p>
          </div>
        )}
        </Card>

      {/* 계정 목록 */}
      <Card className="p-6 bg-white/60 backdrop-blur-lg border border-white/20 shadow-soft">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Users className="h-5 w-5" />
          담임 선생님 목록
          <Button variant="ghost" size="sm" onClick={loadTeachers} disabled={loading}>
            새로고침
          </Button>
        </h3>
        {loading ? (
          <p className="text-muted-foreground text-center py-4">로딩 중...</p>
        ) : teachers.length === 0 ? (
          <p className="text-muted-foreground text-center py-4">등록된 담임 선생님이 없습니다.</p>
        ) : (
          <div className="space-y-3">
            {teachers
              .sort((a, b) => (a.class_number || 0) - (b.class_number || 0))
              .map((teacher) => (
                <div
                  key={teacher.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-white/40 border border-white/20"
                >
                  <div>
                    <span className="font-medium">{teacher.full_name || "이름 없음"}</span>
                    <span className="text-muted-foreground ml-2 text-sm">
                      ({teacher.class_number}반)
                    </span>
                    <span className="ml-3 text-sm font-mono bg-muted px-2 py-0.5 rounded">
                      비밀번호: {teacher.teacher_password || "—"}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(teacher.id, teacher.full_name)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
          </div>
        )}
      </Card>
    </div>
  );
}
