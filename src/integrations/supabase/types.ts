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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      hydro_field_measurements: {
        Row: {
          depth_m: number
          duration_confirmed: boolean
          low_water_confirmed: boolean
          measured_on: string
          plant_id: string
          reference: string
          updated_at: string
          user_id: string
          velocity_ms: number
          velocity_share_pct: number
          zone_length_m: number
          zone_width_m: number
        }
        ComputedFields: never
        Insert: {
          depth_m: number
          duration_confirmed: boolean
          low_water_confirmed: boolean
          measured_on: string
          plant_id: string
          reference: string
          updated_at?: string
          user_id: string
          velocity_ms: number
          velocity_share_pct: number
          zone_length_m: number
          zone_width_m: number
        }
        Update: {
          depth_m?: number
          duration_confirmed?: boolean
          low_water_confirmed?: boolean
          measured_on?: string
          plant_id?: string
          reference?: string
          updated_at?: string
          user_id?: string
          velocity_ms?: number
          velocity_share_pct?: number
          zone_length_m?: number
          zone_width_m?: number
        }
        Relationships: []
      }
      hydro_rating_items: {
        Row: {
          ai_score: number | null
          completed_at: string | null
          credits: number
          explanation: string | null
          plant_id: string
          position: number
          searches: number
          sources: NonNullable<Json>
          state: string
          version: string
        }
        ComputedFields: never
        Insert: {
          ai_score?: number | null
          completed_at?: string | null
          credits?: number
          explanation?: string | null
          plant_id: string
          position: number
          searches?: number
          sources?: NonNullable<Json>
          state?: string
          version: string
        }
        Update: {
          ai_score?: number | null
          completed_at?: string | null
          credits?: number
          explanation?: string | null
          plant_id?: string
          position?: number
          searches?: number
          sources?: NonNullable<Json>
          state?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "hydro_rating_items_version_fkey"
            columns: ["version"]
            isOneToOne: false
            referencedRelation: "hydro_rating_jobs"
            referencedColumns: ["version"]
          },
        ]
      }
      hydro_rating_jobs: {
        Row: {
          created_at: string
          is_public: boolean
          lease_token: string | null
          lease_until: string | null
          pause_reason: string | null
          status: string
          version: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          is_public?: boolean
          lease_token?: string | null
          lease_until?: string | null
          pause_reason?: string | null
          status?: string
          version: string
        }
        Update: {
          created_at?: string
          is_public?: boolean
          lease_token?: string | null
          lease_until?: string | null
          pause_reason?: string | null
          status?: string
          version?: string
        }
        Relationships: []
      }
      hydro_review_batches: {
        Row: {
          created_at: string
          id: string
          operations: NonNullable<Json>
          paused: boolean
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          operations: NonNullable<Json>
          paused?: boolean
          reason?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          operations?: NonNullable<Json>
          paused?: boolean
          reason?: string | null
        }
        Relationships: []
      }
      hydro_review_operations: {
        Row: {
          batch_id: string
          key: string
          reason: string | null
          run: Json | null
          started_at: string
          state: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          key: string
          reason?: string | null
          run?: Json | null
          started_at?: string
          state: string
        }
        Update: {
          batch_id?: string
          key?: string
          reason?: string | null
          run?: Json | null
          started_at?: string
          state?: string
        }
        Relationships: [
          {
            foreignKeyName: "hydro_review_operations_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "hydro_review_batches"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_hydro_ratings: {
        Args: { p_resume: boolean; p_token: string; p_version: string }
        Returns: {
          ai_score: number | null
          completed_at: string | null
          credits: number
          explanation: string | null
          plant_id: string
          position: number
          searches: number
          sources: NonNullable<Json>
          state: string
          version: string
        }[]
        SetofOptions: {
          from: "*"
          to: "hydro_rating_items"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_hydro_review: {
        Args: { batch: string; operation: string }
        Returns: Json
      }
      finish_hydro_rating: {
        Args: {
          p_credits: number
          p_explanation: string
          p_id: string
          p_score: number
          p_searches: number
          p_sources: Json
          p_token: string
          p_version: string
        }
        Returns: boolean
      }
      finish_hydro_review: {
        Args: {
          batch: string
          failure?: string
          operation: string
          result: Json
        }
        Returns: undefined
      }
      hydro_rating_snapshot: { Args: { p_version: string }; Returns: Json }
      release_hydro_rating_batch: {
        Args: {
          p_error?: string
          p_id?: string
          p_token: string
          p_version: string
        }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
