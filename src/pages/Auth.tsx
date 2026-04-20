import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { signInSchema } from '@/lib/validation';
import { z } from 'zod';

export default function Auth() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [signInData, setSignInData] = useState({ email: '', password: '' });
  const [teacherSignIn, setTeacherSignIn] = useState({ classNumber: '', password: '' });

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) navigate('/');
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) navigate('/');
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const validated = signInSchema.parse(signInData);
      const { error } = await supabase.auth.signInWithPassword({
        email: validated.email,
        password: validated.password
      });
      if (error) throw error;
      toast({ title: '로그인 성공' });
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({ title: '입력 오류', description: error.errors[0].message, variant: 'destructive' });
      } else if (error instanceof Error) {
        toast({ title: '오류', description: error.message, variant: 'destructive' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTeacherSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherSignIn.classNumber) {
      toast({ title: '반을 선택해주세요', variant: 'destructive' });
      return;
    }
    setLoading(true);
    try {
      const email = `teacher-class${teacherSignIn.classNumber}@school.internal`;
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password: teacherSignIn.password
      });
      if (error) throw error;
      toast({ title: '로그인 성공', description: '담임 선생님으로 로그인되었습니다.' });
    } catch (error: any) {
      toast({ title: '로그인 실패', description: '반 번호 또는 비밀번호를 확인해주세요.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-200 via-purple-200 to-blue-200 p-4 relative overflow-hidden">
      <div className="absolute top-20 left-20 w-96 h-96 bg-pink-300/40 rounded-full blur-3xl"></div>
      <div className="absolute bottom-20 right-20 w-96 h-96 bg-purple-300/40 rounded-full blur-3xl"></div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-blue-300/30 rounded-full blur-3xl"></div>

      <Card className="w-full max-w-md shadow-2xl backdrop-blur-2xl bg-white/30 border border-white/40 relative z-10">
        <CardHeader className="backdrop-blur-sm space-y-2 pb-4">
          <CardTitle className="text-2xl md:text-3xl font-bold text-center bg-gradient-to-r from-purple-600 via-pink-500 to-blue-500 bg-clip-text text-transparent drop-shadow-sm">
            해운대중학교 진학 상담
          </CardTitle>
          <CardDescription className="text-center text-foreground/70">
            진로전담교사 상담 시스템
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6 bg-white/20 backdrop-blur-md border border-white/30">
              <TabsTrigger value="signin" className="data-[state=active]:bg-white/50 data-[state=active]:backdrop-blur-xl">관리자</TabsTrigger>
              <TabsTrigger value="teacher" className="data-[state=active]:bg-white/50 data-[state=active]:backdrop-blur-xl">담임 선생님</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signin-email">이메일</Label>
                  <Input id="signin-email" type="email" placeholder="your@email.com" value={signInData.email}
                    onChange={e => setSignInData({ ...signInData, email: e.target.value })} className="!bg-white" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signin-password">비밀번호</Label>
                  <Input id="signin-password" type="password" placeholder="********" value={signInData.password}
                    onChange={e => setSignInData({ ...signInData, password: e.target.value })} className="!bg-white" required />
                </div>
                <Button type="submit" disabled={loading} className="w-full backdrop-blur-xl bg-white/40 hover:bg-white/50 border border-white/40 text-foreground shadow-lg hover:shadow-xl transition-all">
                  {loading ? '로그인 중...' : '로그인'}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="teacher">
              <form onSubmit={handleTeacherSignIn} className="space-y-4">
                <div className="space-y-2">
                  <Label>담당 반</Label>
                  <Select value={teacherSignIn.classNumber} onValueChange={(v) => setTeacherSignIn({ ...teacherSignIn, classNumber: v })}>
                    <SelectTrigger className="!bg-white">
                      <SelectValue placeholder="반 선택" />
                    </SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                        <SelectItem key={n} value={String(n)}>3학년 {n}반</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="teacher-password">비밀번호</Label>
                  <Input id="teacher-password" type="password" placeholder="전달받은 비밀번호 입력" value={teacherSignIn.password}
                    onChange={e => setTeacherSignIn({ ...teacherSignIn, password: e.target.value })} className="!bg-white" required />
                </div>
                <Button type="submit" disabled={loading} className="w-full backdrop-blur-xl bg-white/40 hover:bg-white/50 border border-white/40 text-foreground shadow-lg hover:shadow-xl transition-all">
                  {loading ? '로그인 중...' : '담임 로그인'}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
