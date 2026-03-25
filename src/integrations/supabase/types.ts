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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      admin_notes: {
        Row: {
          author_id: string
          created_at: string
          id: string
          note: string
          target_user_id: string
        }
        Insert: {
          author_id: string
          created_at?: string
          id?: string
          note: string
          target_user_id: string
        }
        Update: {
          author_id?: string
          created_at?: string
          id?: string
          note?: string
          target_user_id?: string
        }
        Relationships: []
      }
      api_call_logs: {
        Row: {
          created_at: string
          function_name: string
          id: string
          mode: string | null
          model: string | null
        }
        Insert: {
          created_at?: string
          function_name: string
          id?: string
          mode?: string | null
          model?: string | null
        }
        Update: {
          created_at?: string
          function_name?: string
          id?: string
          mode?: string | null
          model?: string | null
        }
        Relationships: []
      }
      case_reactions: {
        Row: {
          case_id: string
          created_at: string
          id: string
          reaction_text: string
          user_id: string
        }
        Insert: {
          case_id: string
          created_at?: string
          id?: string
          reaction_text: string
          user_id: string
        }
        Update: {
          case_id?: string
          created_at?: string
          id?: string
          reaction_text?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_reactions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      cases: {
        Row: {
          advice: string | null
          category_scores: Json | null
          clarification_answer: string | null
          clarification_question: string | null
          created_at: string
          explanation: string | null
          id: string
          invite_summary: string | null
          judge_id: string | null
          mode: string
          other_half_perspective: string | null
          reasoning: string | null
          relationship_type: string | null
          session_goal: string | null
          share_token: string
          side_a_avatar: number | null
          side_a_name: string | null
          side_a_percentage: number | null
          side_a_ready: boolean
          side_a_story: string | null
          side_a_summary: string | null
          side_b_avatar: number | null
          side_b_name: string | null
          side_b_percentage: number | null
          side_b_ready: boolean
          side_b_story: string | null
          side_b_summary: string | null
          status: string
          story_recap: string | null
          taunt_seen: boolean | null
          taunt_type: string | null
          theme: string | null
          topic: string | null
          true_intent: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          advice?: string | null
          category_scores?: Json | null
          clarification_answer?: string | null
          clarification_question?: string | null
          created_at?: string
          explanation?: string | null
          id?: string
          invite_summary?: string | null
          judge_id?: string | null
          mode?: string
          other_half_perspective?: string | null
          reasoning?: string | null
          relationship_type?: string | null
          session_goal?: string | null
          share_token?: string
          side_a_avatar?: number | null
          side_a_name?: string | null
          side_a_percentage?: number | null
          side_a_ready?: boolean
          side_a_story?: string | null
          side_a_summary?: string | null
          side_b_avatar?: number | null
          side_b_name?: string | null
          side_b_percentage?: number | null
          side_b_ready?: boolean
          side_b_story?: string | null
          side_b_summary?: string | null
          status?: string
          story_recap?: string | null
          taunt_seen?: boolean | null
          taunt_type?: string | null
          theme?: string | null
          topic?: string | null
          true_intent?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          advice?: string | null
          category_scores?: Json | null
          clarification_answer?: string | null
          clarification_question?: string | null
          created_at?: string
          explanation?: string | null
          id?: string
          invite_summary?: string | null
          judge_id?: string | null
          mode?: string
          other_half_perspective?: string | null
          reasoning?: string | null
          relationship_type?: string | null
          session_goal?: string | null
          share_token?: string
          side_a_avatar?: number | null
          side_a_name?: string | null
          side_a_percentage?: number | null
          side_a_ready?: boolean
          side_a_story?: string | null
          side_a_summary?: string | null
          side_b_avatar?: number | null
          side_b_name?: string | null
          side_b_percentage?: number | null
          side_b_ready?: boolean
          side_b_story?: string | null
          side_b_summary?: string | null
          status?: string
          story_recap?: string | null
          taunt_seen?: boolean | null
          taunt_type?: string | null
          theme?: string | null
          topic?: string | null
          true_intent?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      content_flags: {
        Row: {
          case_id: string
          created_at: string
          flagged_by: string
          id: string
          reason: string
          resolved_at: string | null
          resolved_by: string | null
          status: string
        }
        Insert: {
          case_id: string
          created_at?: string
          flagged_by: string
          id?: string
          reason?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Update: {
          case_id?: string
          created_at?: string
          flagged_by?: string
          id?: string
          reason?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_flags_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_patterns: {
        Row: {
          created_at: string
          id: string
          patterns: Json
          updated_at: string
          user_id: string
          verdict_count: number
        }
        Insert: {
          created_at?: string
          id?: string
          patterns: Json
          updated_at?: string
          user_id: string
          verdict_count: number
        }
        Update: {
          created_at?: string
          id?: string
          patterns?: Json
          updated_at?: string
          user_id?: string
          verdict_count?: number
        }
        Relationships: []
      }
      feedback: {
        Row: {
          case_id: string
          created_at: string
          id: string
          rating: number
          suggestion: string | null
        }
        Insert: {
          case_id: string
          created_at?: string
          id?: string
          rating: number
          suggestion?: string | null
        }
        Update: {
          case_id?: string
          created_at?: string
          id?: string
          rating?: number
          suggestion?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "feedback_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      live_sessions: {
        Row: {
          created_at: string
          ended_at: string | null
          id: string
          name_a: string
          name_b: string
          status: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          ended_at?: string | null
          id?: string
          name_a?: string
          name_b?: string
          status?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          ended_at?: string | null
          id?: string
          name_a?: string
          name_b?: string
          status?: string
          user_id?: string | null
        }
        Relationships: []
      }
      monthly_reports: {
        Row: {
          created_at: string
          id: string
          observation: string | null
          report_month: string
          top_topic: string | null
          total_verdicts: number
          user_id: string
          winner_name: string | null
          winner_percentage: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          observation?: string | null
          report_month: string
          top_topic?: string | null
          total_verdicts?: number
          user_id: string
          winner_name?: string | null
          winner_percentage?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          observation?: string | null
          report_month?: string
          top_topic?: string | null
          total_verdicts?: number
          user_id?: string
          winner_name?: string | null
          winner_percentage?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          is_premium: boolean
          premium_until: string | null
          shown_peace_milestones: number[] | null
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          is_premium?: boolean
          premium_until?: string | null
          shown_peace_milestones?: number[] | null
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          is_premium?: boolean
          premium_until?: string | null
          shown_peace_milestones?: number[] | null
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          case_id: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          side: string
        }
        Insert: {
          auth: string
          case_id: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          side?: string
        }
        Update: {
          auth?: string
          case_id?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          side?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      reaction_images: {
        Row: {
          created_at: string
          id: string
          image_url: string
          label: string
          slot_index: number
        }
        Insert: {
          created_at?: string
          id?: string
          image_url: string
          label?: string
          slot_index: number
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string
          label?: string
          slot_index?: number
        }
        Relationships: []
      }
      transcript_turns: {
        Row: {
          created_at: string
          id: string
          is_final: boolean
          session_id: string
          speaker: string
          speaker_source: string
          text: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_final?: boolean
          session_id: string
          speaker: string
          speaker_source?: string
          text: string
        }
        Update: {
          created_at?: string
          id?: string
          is_final?: boolean
          session_id?: string
          speaker?: string
          speaker_source?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "transcript_turns_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "live_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      usage_tracking: {
        Row: {
          created_at: string
          id: string
          live_verdikt_count: number
          quick_settle_count: number
          real_talk_count: number
          usage_date: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          live_verdikt_count?: number
          quick_settle_count?: number
          real_talk_count?: number
          usage_date?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          live_verdikt_count?: number
          quick_settle_count?: number
          real_talk_count?: number
          usage_date?: string
          user_id?: string
        }
        Relationships: []
      }
      user_onboarding_preferences: {
        Row: {
          created_at: string
          desired_outcome: string
          device_id: string | null
          id: string
          preferred_input_mode: string
          primary_use_case: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          desired_outcome: string
          device_id?: string | null
          id?: string
          preferred_input_mode: string
          primary_use_case: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          desired_outcome?: string
          device_id?: string | null
          id?: string
          preferred_input_mode?: string
          primary_use_case?: string
          user_id?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      verdict_reactions: {
        Row: {
          case_id: string
          created_at: string
          id: string
          slot_index: number
        }
        Insert: {
          case_id: string
          created_at?: string
          id?: string
          slot_index: number
        }
        Update: {
          case_id?: string
          created_at?: string
          id?: string
          slot_index?: number
        }
        Relationships: [
          {
            foreignKeyName: "verdict_reactions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
