export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          phone: string | null;
          avatar_url: string | null;
          role: "customer" | "barber" | "admin";
          language: "ar" | "fr" | "en";
          created_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          role?: "customer" | "barber" | "admin";
          language?: "ar" | "fr" | "en";
          created_at?: string;
        };
        Update: {
          full_name?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          role?: "customer" | "barber" | "admin";
          language?: "ar" | "fr" | "en";
        };
      };
      salons: {
        Row: {
          id: string;
          name: string;
          name_ar: string | null;
          name_fr: string | null;
          slug: string;
          description: string | null;
          city: string | null;
          wilaya: string | null;
          address: string | null;
          cover_image: string | null;
          photos: string[] | null;
          rating: number;
          total_reviews: number;
          is_active: boolean;
          subscription_plan: "trial" | "basic" | "pro" | "premium";
          owner_id: string;
          lat: number | null;
          lng: number | null;
          working_hours: Json | null;
          created_at: string;
          trial_ends_at: string | null;
          subscription_ends_at: string | null;
        };
      };
      services: {
        Row: {
          id: string;
          salon_id: string;
          name_ar: string;
          name_en: string | null;
          name_fr: string | null;
          price: number;
          duration_minutes: number;
          is_active: boolean;
          created_at: string;
        };
      };
      barbers: {
        Row: {
          id: string;
          salon_id: string;
          name: string;
          name_ar: string | null;
          photo_url: string | null;
          profile_id: string | null;
          is_active: boolean;
          created_at: string;
        };
      };
      queue_entries: {
        Row: {
          id: string;
          salon_id: string;
          customer_id: string | null;
          customer_name: string | null;
          customer_phone: string | null;
          barber_id: string | null;
          position: number;
          status: "waiting" | "called" | "serving" | "done" | "skipped";
          queue_date: string;
          joined_at: string;
          called_at: string | null;
          completed_at: string | null;
        };
        Insert: {
          salon_id: string;
          customer_id?: string | null;
          customer_name?: string | null;
          customer_phone?: string | null;
          barber_id?: string | null;
          status?: "waiting" | "called" | "serving" | "done" | "skipped";
          queue_date?: string;
        };
      };
      appointments: {
        Row: {
          id: string;
          salon_id: string;
          customer_id: string | null;
          barber_id: string | null;
          service_id: string | null;
          appointment_datetime: string;
          duration_minutes: number;
          status: "pending" | "confirmed" | "cancelled" | "completed" | "no_show";
          notes: string | null;
          created_at: string;
        };
        Insert: {
          salon_id: string;
          customer_id?: string | null;
          barber_id?: string | null;
          service_id?: string | null;
          appointment_datetime: string;
          duration_minutes?: number;
          status?: "pending" | "confirmed" | "cancelled" | "completed" | "no_show";
          notes?: string | null;
        };
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          message: string;
          type: "booking_confirmed" | "appointment_reminder" | "queue_called" | "promo" | "system";
          channel: "in_app" | "sms" | "push";
          is_read: boolean;
          sent_at: string;
        };
        Update: {
          is_read?: boolean;
        };
      };
      reviews: {
        Row: {
          id: string;
          salon_id: string;
          customer_id: string;
          barber_id: string | null;
          booking_id: string;
          booking_type: "queue" | "appointment";
          rating: number;
          comment: string | null;
          barber_reply: string | null;
          created_at: string;
        };
      };
    };
    Enums: {};
  };
};

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Salon = Database["public"]["Tables"]["salons"]["Row"];
export type Service = Database["public"]["Tables"]["services"]["Row"];
export type Barber = Database["public"]["Tables"]["barbers"]["Row"];
export type QueueEntry = Database["public"]["Tables"]["queue_entries"]["Row"];
export type Appointment = Database["public"]["Tables"]["appointments"]["Row"];
export type Notification = Database["public"]["Tables"]["notifications"]["Row"];
export type Review = Database["public"]["Tables"]["reviews"]["Row"];
