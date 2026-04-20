import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface PhotoUploadRequest {
  studentId: string;
  studentName: string;
  imageData: string; // base64 encoded image
  imageType: string; // 'image/jpeg' | 'image/png'
}

// Input validation
const validateInput = (photo: PhotoUploadRequest): string | null => {
  if (!photo.studentId || typeof photo.studentId !== 'string') {
    return 'Invalid studentId';
  }
  if (photo.studentId.length > 50) {
    return 'studentId too long (max 50 characters)';
  }
  if (!/^[a-zA-Z0-9가-힣\s_-]+$/.test(photo.studentId)) {
    return 'studentId contains invalid characters';
  }
  if (!photo.studentName || typeof photo.studentName !== 'string') {
    return 'Invalid studentName';
  }
  if (photo.studentName.length > 100) {
    return 'studentName too long (max 100 characters)';
  }
  if (!photo.imageData || typeof photo.imageData !== 'string') {
    return 'Invalid imageData';
  }
  if (!photo.imageType || !['image/jpeg', 'image/png', 'image/jpg'].includes(photo.imageType)) {
    return 'Invalid imageType (must be image/jpeg or image/png)';
  }
  return null;
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Check authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      console.error('Missing authorization header');
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Missing authorization header' }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    // Create client with user's auth token for role validation
    const token = authHeader.replace('Bearer ', '');
    const supabaseClient = createClient(supabaseUrl, token);
    
    // Verify user is authenticated
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      console.error('Authentication failed:', authError);
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Invalid token' }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Check if user has counselor or admin role
    const { data: roles, error: roleError } = await supabaseClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);

    if (roleError || !roles || roles.length === 0) {
      console.error('No roles found for user:', user.id);
      return new Response(
        JSON.stringify({ error: 'Forbidden: User does not have required role' }),
        {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const hasRequiredRole = roles.some(r => r.role === 'counselor' || r.role === 'admin');
    if (!hasRequiredRole) {
      console.error('User does not have counselor or admin role:', user.id);
      return new Response(
        JSON.stringify({ error: 'Forbidden: Insufficient permissions' }),
        {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { photos }: { photos: PhotoUploadRequest[] } = await req.json();

    if (!photos || photos.length === 0) {
      return new Response(
        JSON.stringify({ error: "No photos provided" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Validate all photos first
    for (const photo of photos) {
      const validationError = validateInput(photo);
      if (validationError) {
        return new Response(
          JSON.stringify({ error: `Validation failed: ${validationError}` }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
    }

    console.log(`Processing ${photos.length} photos for user ${user.id}...`);

    // Use service role key for storage operations
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const results = await Promise.allSettled(
      photos.map(async (photo) => {
        try {
          // Convert base64 to Uint8Array
          const base64Data = photo.imageData.split(",")[1] || photo.imageData;
          const binaryString = atob(base64Data);
          const bytes = new Uint8Array(binaryString.length);
          
          // Validate file size (max 5MB)
          if (bytes.length > 5 * 1024 * 1024) {
            throw new Error('File size exceeds 5MB limit');
          }
          
          for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }

          // Determine file extension
          const extension = photo.imageType === "image/png" ? "png" : "jpg";
          const filePath = `${photo.studentId}/photo.${extension}`;

          // Upload to Supabase Storage
          const { error: uploadError } = await supabase.storage
            .from("student-photos")
            .upload(filePath, bytes, {
              contentType: photo.imageType,
              upsert: true,
            });

          if (uploadError) {
            console.error(`Upload failed for ${photo.studentName}:`, uploadError);
            throw uploadError;
          }

          // Get public URL (will require signed URL in production due to private bucket)
          const { data: { publicUrl } } = supabase.storage
            .from("student-photos")
            .getPublicUrl(filePath);

          console.log(`Successfully uploaded photo for ${photo.studentName}`);

          return {
            studentId: photo.studentId,
            studentName: photo.studentName,
            photoUrl: publicUrl,
            success: true,
          };
        } catch (error) {
          console.error(`Error processing ${photo.studentName}:`, error);
          return {
            studentId: photo.studentId,
            studentName: photo.studentName,
            error: error instanceof Error ? error.message : 'Unknown error',
            success: false,
          };
        }
      })
    );

    const successCount = results.filter(
      (r) => r.status === "fulfilled" && r.value.success
    ).length;
    const failCount = results.length - successCount;

    const response = {
      total: photos.length,
      success: successCount,
      failed: failCount,
      results: results.map((r) =>
        r.status === "fulfilled" ? r.value : { success: false, error: "Unknown error" }
      ),
    };

    console.log(`Upload complete: ${successCount} success, ${failCount} failed`);

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in upload-student-photos function:", error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
