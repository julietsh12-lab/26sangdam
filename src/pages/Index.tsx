import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CounselingForm } from "@/components/CounselingForm";
import { CounselingList } from "@/components/CounselingList";
import { StudentDocuments } from "@/components/StudentDocuments";
import { TeacherManagement } from "@/components/TeacherManagement";
import { StudentRankings } from "@/components/StudentRankings";
import { StudentProfileView } from "@/components/StudentProfileView";
import { StudentRecord } from "@/lib/excelParser";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { LogOut, KeyRound } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

type UserRole = "counselor" | "admin" | "teacher";

const Index = () => {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [classNumber, setClassNumber] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const fetchUserRole = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: roles } = await supabase.
      from("user_roles").
      select("role").
      eq("user_id", user.id);

      if (roles && roles.length > 0) {
        setUserRole(roles[0].role as UserRole);
      }

      const { data: profile } = await supabase.
      from("profiles").
      select("class_number").
      eq("id", user.id).
      single();

      if (profile?.class_number) {
        setClassNumber(profile.class_number);
      }
      setLoading(false);
    };

    fetchUserRole();
  }, []);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut({ scope: 'local' });
      window.location.href = "/auth";
    } catch (error: any) {
      toast({ title: "로그아웃 실패", description: error.message, variant: "destructive" });
    }
  };

  const [pwDialogOpen, setPwDialogOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPw, setChangingPw] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast({ title: "비밀번호는 6자 이상이어야 합니다.", variant: "destructive" });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: "비밀번호가 일치하지 않습니다.", variant: "destructive" });
      return;
    }
    setChangingPw(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-teacher", {
        body: { action: "change-password", newPassword },
      });
      if (error) throw error;
      if (data.error) throw new Error(data.error);
      toast({ title: "비밀번호가 변경되었습니다." });
      setNewPassword("");
      setConfirmPassword("");
      setPwDialogOpen(false);
    } catch (error: any) {
      toast({ title: "변경 실패", description: error.message, variant: "destructive" });
    } finally {
      setChangingPw(false);
    }
  };

  const isTeacher = userRole === "teacher";
  const isCounselorOrAdmin = userRole === "counselor" || userRole === "admin";

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>);

  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#ffd4f4] via-[#e8d4ff] to-[#d4e4ff]">
      <main className="container mx-auto px-4 md:px-6 py-8 md:py-12">
        <header className="mb-8 md:mb-12 relative">
          <div className="flex justify-end items-center gap-2 mb-4 relative z-10">
            {isTeacher && classNumber &&
            <span className="text-sm bg-white/40 backdrop-blur-md border border-white/30 rounded-md px-3 py-1.5">
                3학년 {classNumber}반 담임
              </span>
            }
            {isTeacher && (
              <Dialog open={pwDialogOpen} onOpenChange={setPwDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="bg-white/40 backdrop-blur-md border-white/30">
                    <KeyRound className="h-4 w-4 mr-2" />
                    비밀번호 변경
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>비밀번호 변경</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleChangePassword} className="space-y-4 mt-2">
                    <div className="space-y-2">
                      <Label htmlFor="new-pw">새 비밀번호</Label>
                      <Input id="new-pw" type="password" placeholder="6자 이상" value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)} required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="confirm-pw">비밀번호 확인</Label>
                      <Input id="confirm-pw" type="password" placeholder="다시 입력" value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)} required />
                    </div>
                    <Button type="submit" disabled={changingPw} className="w-full">
                      {changingPw ? "변경 중..." : "변경하기"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            )}
            <Button
              variant="outline"
              size="sm"
              className="bg-white/40 backdrop-blur-md border-white/30"
              onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              로그아웃
            </Button>
          </div>
          <h1 className="text-3xl mb-3 md:mb-4 bg-gradient-to-r from-[#9333ea] via-[#d946ef] to-[#3b82f6] bg-clip-text text-transparent font-sans font-bold md:text-5xl drop-shadow-sm text-center">
            2026 해운대중학교 진로진학 상담
          </h1>
          <p className="text-base md:text-lg text-muted-foreground text-center">
            해운대중학교 진로전담교사 강수현
          </p>
        </header>

        {isTeacher ? (
        /* 담임 선생님 뷰 */
        <div className="w-full max-w-6xl mx-auto">
            <Tabs defaultValue="profile" className="w-full">
              <TabsList className="grid w-full grid-cols-3 mb-6 h-12 md:h-14 bg-white/40 backdrop-blur-lg border border-white/20 shadow-soft">
                <TabsTrigger value="profile" className="text-sm md:text-base font-medium data-[state=active]:bg-white/60 data-[state=active]:backdrop-blur-md data-[state=active]:shadow-sm">
                  <span className="hidden sm:inline">👤 학생 정보</span>
                  <span className="sm:hidden">👤</span>
                </TabsTrigger>
                <TabsTrigger value="rankings" className="text-sm md:text-base font-medium data-[state=active]:bg-white/60 data-[state=active]:backdrop-blur-md data-[state=active]:shadow-sm">
                  <span className="hidden sm:inline">🏆 석차</span>
                  <span className="sm:hidden">🏆</span>
                </TabsTrigger>
                <TabsTrigger value="counseling" className="text-sm md:text-base font-medium data-[state=active]:bg-white/60 data-[state=active]:backdrop-blur-md data-[state=active]:shadow-sm">
                  <span className="hidden sm:inline">📊 상담 기록</span>
                  <span className="sm:hidden">📊</span>
                </TabsTrigger>
              </TabsList>
              <TabsContent value="profile" className="mt-0">
                <StudentProfileView classNumber={classNumber} isTeacher={true} userRole={userRole} />
              </TabsContent>
              <TabsContent value="rankings" className="mt-0">
                <StudentRankings classNumber={classNumber} isTeacher={true} />
              </TabsContent>
              <TabsContent value="counseling" className="mt-0">
                <CounselingList userRole={userRole} />
              </TabsContent>
            </Tabs>
          </div>) : (

        /* 관리자/진로교사 뷰 */
        <Tabs defaultValue="form" className="w-full max-w-6xl mx-auto">
            <TabsList className="grid w-full grid-cols-6 mb-6 md:mb-8 h-12 md:h-14 bg-white/40 backdrop-blur-lg border border-white/20 shadow-soft">
              <TabsTrigger value="form" className="text-sm md:text-base font-medium data-[state=active]:bg-white/60 data-[state=active]:backdrop-blur-md data-[state=active]:shadow-sm">
                <span className="hidden sm:inline">✍️ 상담 일지</span>
                <span className="sm:hidden">✍️</span>
              </TabsTrigger>
              <TabsTrigger value="list" className="text-sm md:text-base font-medium data-[state=active]:bg-white/60 data-[state=active]:backdrop-blur-md data-[state=active]:shadow-sm">
                <span className="hidden sm:inline">📊 조회</span>
                <span className="sm:hidden">📊</span>
              </TabsTrigger>
              <TabsTrigger value="profile" className="text-sm md:text-base font-medium data-[state=active]:bg-white/60 data-[state=active]:backdrop-blur-md data-[state=active]:shadow-sm">
                <span className="hidden sm:inline">👤 학생 정보</span>
                <span className="sm:hidden">👤</span>
              </TabsTrigger>
              <TabsTrigger value="rankings" className="text-sm md:text-base font-medium data-[state=active]:bg-white/60 data-[state=active]:backdrop-blur-md data-[state=active]:shadow-sm">
                <span className="hidden sm:inline">🏆 석차</span>
                <span className="sm:hidden">🏆</span>
              </TabsTrigger>
              <TabsTrigger value="documents" className="text-sm md:text-base font-medium data-[state=active]:bg-white/60 data-[state=active]:backdrop-blur-md data-[state=active]:shadow-sm">
                <span className="hidden sm:inline">📁 자료</span>
                <span className="sm:hidden">📁</span>
              </TabsTrigger>
              <TabsTrigger value="teachers" className="text-sm md:text-base font-medium data-[state=active]:bg-white/60 data-[state=active]:backdrop-blur-md data-[state=active]:shadow-sm">
                <span className="hidden sm:inline">👩‍🏫 담임</span>
                <span className="sm:hidden">👩‍🏫</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="form" className="mt-0">
              <CounselingForm students={students} />
            </TabsContent>
            <TabsContent value="list" className="mt-0">
              <CounselingList userRole={userRole} />
            </TabsContent>
            <TabsContent value="profile" className="mt-0">
              <StudentProfileView userRole={userRole} />
            </TabsContent>
            <TabsContent value="rankings" className="mt-0">
              <StudentRankings />
            </TabsContent>
            <TabsContent value="documents" className="mt-0">
              <StudentDocuments students={students} onStudentsLoaded={setStudents} />
            </TabsContent>
            <TabsContent value="teachers" className="mt-0">
              <TeacherManagement />
            </TabsContent>
          </Tabs>)
        }
      </main>
    </div>);

};

export default Index;