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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      appointments: {
        Row: {
          appointment_datetime: string
          barber_id: string | null
          created_at: string
          customer_id: string | null
          duration_minutes: number
          id: string
          notes: string | null
          salon_id: string
          service_id: string | null
          status: Database["public"]["Enums"]["appointment_status"]
        }
        Insert: {
          appointment_datetime: string
          barber_id?: string | null
          created_at?: string
          customer_id?: string | null
          duration_minutes?: number
          id?: string
          notes?: string | null
          salon_id: string
          service_id?: string | null
          status?: Database["public"]["Enums"]["appointment_status"]
        }
        Update: {
          appointment_datetime?: string
          barber_id?: string | null
          created_at?: string
          customer_id?: string | null
          duration_minutes?: number
          id?: string
          notes?: string | null
          salon_id?: string
          service_id?: string | null
          status?: Database["public"]["Enums"]["appointment_status"]
        }
        Relationships: [
          {
            foreignKeyName: "appointments_barber_id_fkey"
            columns: ["barber_id"]
            isOneToOne: false
            referencedRelation: "barbers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      barbers: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          name_ar: string | null
          photo_url: string | null
          profile_id: string | null
          salon_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          name_ar?: string | null
          photo_url?: string | null
          profile_id?: string | null
          salon_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          name_ar?: string | null
          photo_url?: string | null
          profile_id?: string | null
          salon_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "barbers_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "barbers_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          channel: Database["public"]["Enums"]["notification_channel"]
          id: string
          is_read: boolean
          message: string
          sent_at: string
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Insert: {
          channel?: Database["public"]["Enums"]["notification_channel"]
          id?: string
          is_read?: boolean
          message: string
          sent_at?: string
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          channel?: Database["public"]["Enums"]["notification_channel"]
          id?: string
          is_read?: boolean
          message?: string
          sent_at?: string
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_settings: {
        Row: {
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          key: string
          updated_at?: string
          value: Json
        }
        Update: {
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          language: Database["public"]["Enums"]["language_code"]
          loyalty_points: number
          onboarded: boolean
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          language?: Database["public"]["Enums"]["language_code"]
          loyalty_points?: number
          onboarded?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          language?: Database["public"]["Enums"]["language_code"]
          loyalty_points?: number
          onboarded?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: []
      }
      queue_entries: {
        Row: {
          barber_id: string | null
          called_at: string | null
          completed_at: string | null
          customer_id: string | null
          customer_name: string | null
          customer_phone: string | null
          id: string
          joined_at: string
          position: number
          queue_date: string
          salon_id: string
          status: Database["public"]["Enums"]["queue_status"]
        }
        Insert: {
          barber_id?: string | null
          called_at?: string | null
          completed_at?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          joined_at?: string
          position?: number
          queue_date?: string
          salon_id: string
          status?: Database["public"]["Enums"]["queue_status"]
        }
        Update: {
          barber_id?: string | null
          called_at?: string | null
          completed_at?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          joined_at?: string
          position?: number
          queue_date?: string
          salon_id?: string
          status?: Database["public"]["Enums"]["queue_status"]
        }
        Relationships: [
          {
            foreignKeyName: "queue_entries_barber_id_fkey"
            columns: ["barber_id"]
            isOneToOne: false
            referencedRelation: "barbers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "queue_entries_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "queue_entries_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          barber_id: string | null
          barber_reply: string | null
          booking_id: string
          booking_type: Database["public"]["Enums"]["booking_type"]
          comment: string | null
          created_at: string
          customer_id: string
          id: string
          rating: number
          salon_id: string
        }
        Insert: {
          barber_id?: string | null
          barber_reply?: string | null
          booking_id: string
          booking_type: Database["public"]["Enums"]["booking_type"]
          comment?: string | null
          created_at?: string
          customer_id: string
          id?: string
          rating: number
          salon_id: string
        }
        Update: {
          barber_id?: string | null
          barber_reply?: string | null
          booking_id?: string
          booking_type?: Database["public"]["Enums"]["booking_type"]
          comment?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          rating?: number
          salon_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_barber_id_fkey"
            columns: ["barber_id"]
            isOneToOne: false
            referencedRelation: "barbers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      license_keys: {
        Row: {
          id: string
          key: string
          plan: string
          duration_days: number | null
          is_lifetime: boolean
          max_uses: number
          used_count: number
          notes: string | null
          created_by: string | null
          payment_id: string | null
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          key: string
          plan?: string
          duration_days?: number | null
          is_lifetime?: boolean
          max_uses?: number
          used_count?: number
          notes?: string | null
          created_by?: string | null
          payment_id?: string | null
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          key?: string
          plan?: string
          duration_days?: number | null
          is_lifetime?: boolean
          max_uses?: number
          used_count?: number
          notes?: string | null
          created_by?: string | null
          payment_id?: string | null
          is_active?: boolean
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "license_keys_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      push_tokens: {
        Row: {
          id: string
          user_id: string
          expo_token: string
          platform: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          expo_token: string
          platform?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          expo_token?: string
          platform?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      salon_creation_errors: {
        Row: {
          id: string
          error_code: string | null
          error_msg: string | null
          name_hash: string
          attempt: number
          created_at: string
        }
        Insert: {
          id?: string
          error_code?: string | null
          error_msg?: string | null
          name_hash: string
          attempt?: number
          created_at?: string
        }
        Update: {
          id?: string
          error_code?: string | null
          error_msg?: string | null
          name_hash?: string
          attempt?: number
          created_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          id: string
          salon_id: string
          name: string
          name_ar: string | null
          price: number
          stock: number
          photo_url: string | null
          category: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          salon_id: string
          name: string
          name_ar?: string | null
          price?: number
          stock?: number
          photo_url?: string | null
          category?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          salon_id?: string
          name?: string
          name_ar?: string | null
          price?: number
          stock?: number
          photo_url?: string | null
          category?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          id: string
          salon_id: string
          customer_id: string | null
          items: Json
          total_amount: number
          payment_method: string
          created_at: string
        }
        Insert: {
          id?: string
          salon_id: string
          customer_id?: string | null
          items?: Json
          total_amount?: number
          payment_method?: string
          created_at?: string
        }
        Update: {
          id?: string
          salon_id?: string
          customer_id?: string | null
          items?: Json
          total_amount?: number
          payment_method?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      salons: {
        Row: {
          address: string | null
          baladiya: string | null
          city: string | null
          cover_image: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          lat: number | null
          lng: number | null
          license_key_id: string | null
          loyalty_enabled: boolean
          name: string
          name_ar: string | null
          name_fr: string | null
          owner_id: string
          photos: string[] | null
          points_for_free_haircut: number
          points_per_service: number
          rating: number
          slug: string
          subscription_ends_at: string | null
          subscription_plan: Database["public"]["Enums"]["subscription_plan"]
          total_reviews: number
          trial_ends_at: string | null
          wilaya: string | null
          working_hours: Json | null
        }
        Insert: {
          address?: string | null
          baladiya?: string | null
          city?: string | null
          cover_image?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          lat?: number | null
          lng?: number | null
          license_key_id?: string | null
          loyalty_enabled?: boolean
          name: string
          name_ar?: string | null
          name_fr?: string | null
          owner_id: string
          photos?: string[] | null
          points_for_free_haircut?: number
          points_per_service?: number
          rating?: number
          slug: string
          subscription_ends_at?: string | null
          subscription_plan?: Database["public"]["Enums"]["subscription_plan"]
          total_reviews?: number
          trial_ends_at?: string | null
          wilaya?: string | null
          working_hours?: Json | null
        }
        Update: {
          address?: string | null
          baladiya?: string | null
          city?: string | null
          cover_image?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          lat?: number | null
          lng?: number | null
          license_key_id?: string | null
          loyalty_enabled?: boolean
          name?: string
          name_ar?: string | null
          name_fr?: string | null
          owner_id?: string
          photos?: string[] | null
          points_for_free_haircut?: number
          points_per_service?: number
          rating?: number
          slug?: string
          subscription_ends_at?: string | null
          subscription_plan?: Database["public"]["Enums"]["subscription_plan"]
          total_reviews?: number
          trial_ends_at?: string | null
          wilaya?: string | null
          working_hours?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "salons_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "salons_license_key_id_fkey"
            columns: ["license_key_id"]
            isOneToOne: false
            referencedRelation: "license_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          created_at: string
          duration_minutes: number
          id: string
          is_active: boolean
          name_ar: string
          name_en: string | null
          name_fr: string | null
          price: number
          salon_id: string
        }
        Insert: {
          created_at?: string
          duration_minutes?: number
          id?: string
          is_active?: boolean
          name_ar: string
          name_en?: string | null
          name_fr?: string | null
          price?: number
          salon_id: string
        }
        Update: {
          created_at?: string
          duration_minutes?: number
          id?: string
          is_active?: boolean
          name_ar?: string
          name_en?: string | null
          name_fr?: string | null
          price?: number
          salon_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "services_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          billing_cycle: Database["public"]["Enums"]["billing_cycle"]
          chargily_payment_id: string | null
          ends_at: string | null
          id: string
          plan: Database["public"]["Enums"]["subscription_plan"]
          price_dzd: number
          salon_id: string
          started_at: string
          status: Database["public"]["Enums"]["subscription_status"]
        }
        Insert: {
          billing_cycle: Database["public"]["Enums"]["billing_cycle"]
          chargily_payment_id?: string | null
          ends_at?: string | null
          id?: string
          plan: Database["public"]["Enums"]["subscription_plan"]
          price_dzd: number
          salon_id: string
          started_at?: string
          status?: Database["public"]["Enums"]["subscription_status"]
        }
        Update: {
          billing_cycle?: Database["public"]["Enums"]["billing_cycle"]
          chargily_payment_id?: string | null
          ends_at?: string | null
          id?: string
          plan?: Database["public"]["Enums"]["subscription_plan"]
          price_dzd?: number
          salon_id?: string
          started_at?: string
          status?: Database["public"]["Enums"]["subscription_status"]
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      queue_salon_summary: {
        Row: {
          in_progress_count: number | null
          min_position: number | null
          queue_date: string | null
          salon_id: string | null
          waiting_count: number | null
        }
        Relationships: [
          {
            foreignKeyName: "queue_entries_salon_id_fkey"
            columns: ["salon_id"]
            isOneToOne: false
            referencedRelation: "salons"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      get_my_role: {
        Args: never
        Returns: Database["public"]["Enums"]["user_role"]
      }
      is_barber_for_salon: { Args: { salon_uuid: string }; Returns: boolean }
      is_salon_owner: { Args: { salon_uuid: string }; Returns: boolean }
      promote_self_to_barber: { Args: Record<PropertyKey, never>; Returns: void }
      advance_queue: { Args: { p_salon_id: string; p_current_id: string }; Returns: void }
      apply_license_to_salon: { Args: { p_salon_id: string; p_key: string }; Returns: Json }
    }
    Enums: {
      appointment_status:
        | "pending"
        | "confirmed"
        | "completed"
        | "cancelled"
        | "no_show"
      billing_cycle: "monthly" | "yearly"
      booking_type: "queue" | "appointment"
      language_code: "ar" | "fr" | "en"
      notification_channel: "whatsapp" | "sms" | "push" | "in_app"
      notification_type:
        | "queue_turn"
        | "appointment_reminder"
        | "booking_confirmed"
        | "promo"
      queue_status: "waiting" | "in_progress" | "done" | "cancelled" | "no_show"
      subscription_plan: "trial" | "basic" | "pro" | "premium"
      subscription_status: "active" | "expired" | "cancelled"
      user_role: "customer" | "barber" | "admin"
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
      appointment_status: [
        "pending",
        "confirmed",
        "completed",
        "cancelled",
        "no_show",
      ],
      billing_cycle: ["monthly", "yearly"],
      booking_type: ["queue", "appointment"],
      language_code: ["ar", "fr", "en"],
      notification_channel: ["whatsapp", "sms", "push", "in_app"],
      notification_type: [
        "queue_turn",
        "appointment_reminder",
        "booking_confirmed",
        "promo",
      ],
      queue_status: ["waiting", "in_progress", "done", "cancelled", "no_show"],
      subscription_plan: ["trial", "basic", "pro", "premium"],
      subscription_status: ["active", "expired", "cancelled"],
      user_role: ["customer", "barber", "admin"],
    },
  },
} as const


export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Salon = Database["public"]["Tables"]["salons"]["Row"];
export type Service = Database["public"]["Tables"]["services"]["Row"];
export type Barber = Database["public"]["Tables"]["barbers"]["Row"];
export type QueueEntry = Database["public"]["Tables"]["queue_entries"]["Row"];
export type Appointment = Database["public"]["Tables"]["appointments"]["Row"];
export type Notification = Database["public"]["Tables"]["notifications"]["Row"];
export type Review = Database["public"]["Tables"]["reviews"]["Row"];
export type LicenseKey = Database["public"]["Tables"]["license_keys"]["Row"];
export type PushToken = Database["public"]["Tables"]["push_tokens"]["Row"];
export type Product = Database["public"]["Tables"]["products"]["Row"];
export type Sale = Database["public"]["Tables"]["sales"]["Row"];
