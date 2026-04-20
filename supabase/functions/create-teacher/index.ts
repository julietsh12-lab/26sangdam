import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    // Verify the calling user is admin/counselor
    const authHeader = req.headers.get('Authorization')!;
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: '인증되지 않았습니다.' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // Check if user has counselor or admin role
    const { data: roles } = await adminClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);

    const isAdminOrCounselor = roles?.some(r => r.role === 'counselor' || r.role === 'admin');
    const isTeacher = roles?.some(r => r.role === 'teacher');

    const body = await req.json();

    // Teachers can only change their own password
    if (!isAdminOrCounselor && !(isTeacher && body.action === 'change-password')) {
      return new Response(JSON.stringify({ error: '권한이 없습니다.' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }




    if (body.action === 'list') {
      const { data: teachers } = await adminClient
        .from('user_roles')
        .select('user_id')
        .eq('role', 'teacher');

      if (!teachers || teachers.length === 0) {
        return new Response(JSON.stringify({ teachers: [] }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const userIds = teachers.map(t => t.user_id);
      const { data: profiles } = await adminClient
        .from('profiles')
        .select('id, email, full_name, class_number, teacher_password')
        .in('id', userIds);

      return new Response(JSON.stringify({ teachers: profiles || [] }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (body.action === 'create') {
      const { email, password, fullName, classNumber } = body;

      const { data: newUser, error: createError } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });

      if (createError) {
        return new Response(JSON.stringify({ error: createError.message }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Update profile with class_number and password
      await adminClient
        .from('profiles')
        .update({ class_number: classNumber, teacher_password: password })
        .eq('id', newUser.user.id);

      // The trigger creates 'counselor' role, update it to 'teacher'
      await adminClient
        .from('user_roles')
        .update({ role: 'teacher' })
        .eq('user_id', newUser.user.id)
        .eq('role', 'counselor');

      return new Response(JSON.stringify({ success: true, userId: newUser.user.id }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (body.action === 'delete') {
      const { userId } = body;
      await adminClient.auth.admin.deleteUser(userId);
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (body.action === 'change-password') {
      const { newPassword } = body;
      if (!newPassword || newPassword.length < 6) {
        return new Response(JSON.stringify({ error: '비밀번호는 6자 이상이어야 합니다.' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Update auth password
      const { error: updateError } = await adminClient.auth.admin.updateUserById(user.id, {
        password: newPassword,
      });
      if (updateError) {
        return new Response(JSON.stringify({ error: updateError.message }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Update stored password in profiles so admin can see it
      await adminClient
        .from('profiles')
        .update({ teacher_password: newPassword })
        .eq('id', user.id);

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: '알 수 없는 작업입니다.' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
