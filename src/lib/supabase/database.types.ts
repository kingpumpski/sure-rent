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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      notifications: {
        Row: {
          created_at: string
          href: string | null
          id: string
          message: string
          read_at: string | null
          recipient_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          href?: string | null
          id?: string
          message: string
          read_at?: string | null
          recipient_id: string
          title: string
        }
        Update: {
          created_at?: string
          href?: string | null
          id?: string
          message?: string
          read_at?: string | null
          recipient_id?: string
          title?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_type: Database["public"]["Enums"]["profile_account_type"]
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_type?: Database["public"]["Enums"]["profile_account_type"]
          created_at?: string
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          account_type?: Database["public"]["Enums"]["profile_account_type"]
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      properties: {
        Row: {
          bathrooms: number
          bedrooms: number
          created_at: string
          currency: string
          description: string
          floor_area_sqm: number | null
          id: string
          image_url: string | null
          landmarks: string | null
          owner_id: string
          price: number
          property_type: string
          purpose: Database["public"]["Enums"]["property_purpose"]
          region: string
          status: Database["public"]["Enums"]["property_status"]
          suburb: string | null
          title: string
          town: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bathrooms?: number
          bedrooms?: number
          created_at?: string
          currency?: string
          description?: string
          floor_area_sqm?: number | null
          id?: string
          image_url?: string | null
          landmarks?: string | null
          owner_id: string
          price: number
          property_type: string
          purpose: Database["public"]["Enums"]["property_purpose"]
          region: string
          status?: Database["public"]["Enums"]["property_status"]
          suburb?: string | null
          title: string
          town: string
          updated_at?: string
        }
        Update: {
          bathrooms?: number
          bedrooms?: number
          created_at?: string
          currency?: string
          description?: string
          floor_area_sqm?: number | null
          id?: string
          image_url?: string | null
          landmarks?: string | null
          owner_id?: string
          price?: number
          property_type?: string
          purpose?: Database["public"]["Enums"]["property_purpose"]
          region?: string
          status?: Database["public"]["Enums"]["property_status"]
          suburb?: string | null
          title?: string
          town?: string
          updated_at?: string
        }
        Relationships: []
      }
      property_favorites: {
        Row: {
          created_at: string
          property_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          property_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          property_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_favorites_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_favorites_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "public_property_listings"
            referencedColumns: ["property_id"]
          },
        ]
      }
      property_private_details: {
        Row: {
          created_at: string
          digital_address: string | null
          property_id: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          digital_address?: string | null
          property_id: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          digital_address?: string | null
          property_id?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_private_details_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: true
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_private_details_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: true
            referencedRelation: "public_property_listings"
            referencedColumns: ["property_id"]
          },
        ]
      }
      property_units: {
        Row: {
          created_at: string
          currency: string
          id: string
          label: string
          price: number
          property_id: string
          status: Database["public"]["Enums"]["unit_status"]
          unit_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          id?: string
          label: string
          price: number
          property_id: string
          status?: Database["public"]["Enums"]["unit_status"]
          unit_type?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          id?: string
          label?: string
          price?: number
          property_id?: string
          status?: Database["public"]["Enums"]["unit_status"]
          unit_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_units_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_units_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "public_property_listings"
            referencedColumns: ["property_id"]
          },
        ]
      }
      role_grants: {
        Row: {
          expires_at: string | null
          granted_at: string
          granted_by: string | null
          id: string
          revoked_at: string | null
          role: Database["public"]["Enums"]["app_role"]
          scope_id: string | null
          scope_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          expires_at?: string | null
          granted_at?: string
          granted_by?: string | null
          id?: string
          revoked_at?: string | null
          role: Database["public"]["Enums"]["app_role"]
          scope_id?: string | null
          scope_type?: string
          user_id: string
        }
        Update: {
          expires_at?: string | null
          granted_at?: string
          granted_by?: string | null
          id?: string
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          scope_id?: string | null
          scope_type?: string
          user_id?: string
        }
        Relationships: []
      }
      viewing_requests: {
        Row: {
          created_at: string
          id: string
          message: string
          preferred_at: string
          property_id: string
          requester_id: string
          status: string
          unit_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message?: string
          preferred_at: string
          property_id: string
          requester_id: string
          status?: string
          unit_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          preferred_at?: string
          property_id?: string
          requester_id?: string
          status?: string
          unit_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "viewing_requests_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "viewing_requests_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "public_property_listings"
            referencedColumns: ["property_id"]
          },
          {
            foreignKeyName: "viewing_requests_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "property_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "viewing_requests_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "public_property_listings"
            referencedColumns: ["unit_id"]
          },
        ]
      }
    }
    Views: {
      public_property_listings: {
        Row: {
          asking_price: number | null
          bathrooms: number | null
          bedrooms: number | null
          created_at: string | null
          currency: string | null
          description: string | null
          floor_area_sqm: number | null
          image_url: string | null
          landmarks: string | null
          property_id: string | null
          property_type: string | null
          purpose: Database["public"]["Enums"]["property_purpose"] | null
          region: string | null
          suburb: string | null
          title: string | null
          town: string | null
          unit_currency: string | null
          unit_id: string | null
          unit_label: string | null
          unit_price: number | null
          unit_type: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      review_property_submission: {
        Args: {
          p_decision: Database["public"]["Enums"]["property_status"]
          p_property_id: string
          p_review_note: string
        }
        Returns: undefined
      }
      submit_property_listing: {
        Args: {
          p_bathrooms: number
          p_bedrooms: number
          p_description: string
          p_digital_address: string
          p_image_url: string
          p_landmarks: string
          p_price: number
          p_property_type: string
          p_purpose: Database["public"]["Enums"]["property_purpose"]
          p_region: string
          p_suburb: string
          p_title: string
          p_town: string
          p_unit_count: number
        }
        Returns: string
      }
    }
    Enums: {
      app_role: "owner" | "tenant" | "officer" | "finance" | "platform_admin"
      profile_account_type: "tenant" | "owner"
      property_purpose: "rent" | "sale" | "lease"
      property_status:
        | "draft"
        | "submitted"
        | "approved"
        | "rejected"
        | "suspended"
        | "withdrawn"
      unit_status: "vacant" | "reserved" | "occupied"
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
    Enums: {
      app_role: ["owner", "tenant", "officer", "finance", "platform_admin"],
      profile_account_type: ["tenant", "owner"],
      property_purpose: ["rent", "sale", "lease"],
      property_status: [
        "draft",
        "submitted",
        "approved",
        "rejected",
        "suspended",
        "withdrawn",
      ],
      unit_status: ["vacant", "reserved", "occupied"],
    },
  },
} as const
