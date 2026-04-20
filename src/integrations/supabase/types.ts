export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      counseling_records: {
        Row: {
          counseling_content: string
          counseling_date: string
          counseling_field: string
          counseling_types: string[]
          created_at: string
          id: string
          student_id: string
          student_name: string
          student_photo_url: string | null
        }
        Insert: {
          counseling_content: string
          counseling_date: string
          counseling_field: string
          counseling_types: string[]
          created_at?: string
          id?: string
          student_id: string
          student_name: string
          student_photo_url?: string | null
        }
        Update: {
          counseling_content?: string
          counseling_date?: string
          counseling_field?: string
          counseling_types?: string[]
          created_at?: string
          id?: string
          student_id?: string
          student_name?: string
          student_photo_url?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          class_number: number | null
          created_at: string | null
          email: string
          full_name: string | null
          id: string
          teacher_password: string | null
          updated_at: string | null
        }
        Insert: {
          class_number?: number | null
          created_at?: string | null
          email: string
          full_name?: string | null
          id: string
          teacher_password?: string | null
          updated_at?: string | null
        }
        Update: {
          class_number?: number | null
          created_at?: string | null
          email?: string
          full_name?: string | null
          id?: string
          teacher_password?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      student_documents: {
        Row: {
          document_title: string
          document_type: string
          document_url: string
          id: string
          student_id: string
          student_name: string
          uploaded_at: string
        }
        Insert: {
          document_title: string
          document_type?: string
          document_url: string
          id?: string
          student_id: string
          student_name: string
          uploaded_at?: string
        }
        Update: {
          document_title?: string
          document_type?: string
          document_url?: string
          id?: string
          student_id?: string
          student_name?: string
          uploaded_at?: string
        }
        Relationships: []
      }
      student_profiles: {
        Row: {
          created_at: string
          desired_job_parent: string | null
          desired_job_student: string | null
          desired_schools: string[] | null
          id: string
          student_id: string
          student_name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          desired_job_parent?: string | null
          desired_job_student?: string | null
          desired_schools?: string[] | null
          id?: string
          student_id: string
          student_name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          desired_job_parent?: string | null
          desired_job_student?: string | null
          desired_schools?: string[] | null
          id?: string
          student_id?: string
          student_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      student_records: {
        Row: {
          birth_date: string | null
          created_at: string
          id: string
          new_class: number
          new_grade: number
          new_number: number | null
          note: string | null
          old_class: number
          old_grade: number
          old_number: number | null
          ranking: number | null
          score: number | null
          student_name: string
        }
        Insert: {
          birth_date?: string | null
          created_at?: string
          id?: string
          new_class: number
          new_grade: number
          new_number?: number | null
          note?: string | null
          old_class: number
          old_grade: number
          old_number?: number | null
          ranking?: number | null
          score?: number | null
          student_name: string
        }
        Update: {
          birth_date?: string | null
          created_at?: string
          id?: string
          new_class?: number
          new_grade?: number
          new_number?: number | null
          note?: string | null
          old_class?: number
          old_grade?: number
          old_number?: number | null
          ranking?: number | null
          score?: number | null
          student_name?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_class_number: { Args: { _user_id: string }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "counselor" | "admin" | "teacher"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["counselor", "admin", "teacher"],
    },
  },
} as const
