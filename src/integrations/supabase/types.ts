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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_login_events: {
        Row: {
          created_at: string
          detail: string | null
          id: string
          kind: string
          success: boolean
          user_agent: string | null
        }
        Insert: {
          created_at?: string
          detail?: string | null
          id?: string
          kind: string
          success?: boolean
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          detail?: string | null
          id?: string
          kind?: string
          success?: boolean
          user_agent?: string | null
        }
        Relationships: []
      }
      admin_security: {
        Row: {
          admin_email: string | null
          code_hash: string | null
          created_at: string
          failed_attempts: number
          gesture_hash: string | null
          ghost_icon: string
          icon_position: string
          id: string
          inactivity_minutes: number
          is_singleton: boolean
          locked_until: string | null
          long_press_ms: number
          updated_at: string
        }
        Insert: {
          admin_email?: string | null
          code_hash?: string | null
          created_at?: string
          failed_attempts?: number
          gesture_hash?: string | null
          ghost_icon?: string
          icon_position?: string
          id?: string
          inactivity_minutes?: number
          is_singleton?: boolean
          locked_until?: string | null
          long_press_ms?: number
          updated_at?: string
        }
        Update: {
          admin_email?: string | null
          code_hash?: string | null
          created_at?: string
          failed_attempts?: number
          gesture_hash?: string | null
          ghost_icon?: string
          icon_position?: string
          id?: string
          inactivity_minutes?: number
          is_singleton?: boolean
          locked_until?: string | null
          long_press_ms?: number
          updated_at?: string
        }
        Relationships: []
      }
      albums: {
        Row: {
          cover_url: string | null
          created_at: string
          description: string | null
          id: string
          is_featured: boolean
          is_published: boolean
          release_date: string | null
          sort_order: number
          streaming_links: Json
          title: string
          updated_at: string
        }
        Insert: {
          cover_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_featured?: boolean
          is_published?: boolean
          release_date?: string | null
          sort_order?: number
          streaming_links?: Json
          title: string
          updated_at?: string
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_featured?: boolean
          is_published?: boolean
          release_date?: string | null
          sort_order?: number
          streaming_links?: Json
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          city: string | null
          country: string | null
          created_at: string
          description: string | null
          id: string
          is_published: boolean
          poster_url: string | null
          starts_at: string
          ticket_url: string | null
          title: string
          updated_at: string
          venue: string | null
        }
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          poster_url?: string | null
          starts_at: string
          ticket_url?: string | null
          title: string
          updated_at?: string
          venue?: string | null
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          poster_url?: string | null
          starts_at?: string
          ticket_url?: string | null
          title?: string
          updated_at?: string
          venue?: string | null
        }
        Relationships: []
      }
      messages: {
        Row: {
          body: string
          created_at: string
          email: string
          id: string
          is_read: boolean
          kind: string
          name: string
          subject: string | null
          updated_at: string
        }
        Insert: {
          body: string
          created_at?: string
          email: string
          id?: string
          is_read?: boolean
          kind?: string
          name: string
          subject?: string | null
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          email?: string
          id?: string
          is_read?: boolean
          kind?: string
          name?: string
          subject?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      news: {
        Row: {
          body: string | null
          cover_url: string | null
          created_at: string
          id: string
          is_published: boolean
          published_at: string
          title: string
          updated_at: string
        }
        Insert: {
          body?: string | null
          cover_url?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          published_at?: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string | null
          cover_url?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          published_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      photos: {
        Row: {
          caption: string | null
          category: string
          created_at: string
          id: string
          image_url: string
          is_published: boolean
          sort_order: number
          updated_at: string
        }
        Insert: {
          caption?: string | null
          category?: string
          created_at?: string
          id?: string
          image_url: string
          is_published?: boolean
          sort_order?: number
          updated_at?: string
        }
        Update: {
          caption?: string | null
          category?: string
          created_at?: string
          id?: string
          image_url?: string
          is_published?: boolean
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          biography: string | null
          booking_email: string | null
          created_at: string
          genres: string[]
          hero_image_url: string | null
          hero_video_url: string | null
          id: string
          is_singleton: boolean
          journey: string | null
          profile_image_url: string | null
          socials: Json
          tagline: string | null
          updated_at: string
        }
        Insert: {
          biography?: string | null
          booking_email?: string | null
          created_at?: string
          genres?: string[]
          hero_image_url?: string | null
          hero_video_url?: string | null
          id?: string
          is_singleton?: boolean
          journey?: string | null
          profile_image_url?: string | null
          socials?: Json
          tagline?: string | null
          updated_at?: string
        }
        Update: {
          biography?: string | null
          booking_email?: string | null
          created_at?: string
          genres?: string[]
          hero_image_url?: string | null
          hero_video_url?: string | null
          id?: string
          is_singleton?: boolean
          journey?: string | null
          profile_image_url?: string | null
          socials?: Json
          tagline?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      tracks: {
        Row: {
          album_id: string | null
          artist_name: string | null
          audio_url: string
          cover_url: string | null
          created_at: string
          credits: string | null
          description: string | null
          genre: string | null
          id: string
          is_featured: boolean
          is_published: boolean
          lyrics: string | null
          play_count: number
          preview_end: number | null
          preview_start: number
          release_date: string | null
          sort_order: number
          streaming_links: Json
          title: string
          updated_at: string
          video_url: string | null
        }
        Insert: {
          album_id?: string | null
          artist_name?: string | null
          audio_url: string
          cover_url?: string | null
          created_at?: string
          credits?: string | null
          description?: string | null
          genre?: string | null
          id?: string
          is_featured?: boolean
          is_published?: boolean
          lyrics?: string | null
          play_count?: number
          preview_end?: number | null
          preview_start?: number
          release_date?: string | null
          sort_order?: number
          streaming_links?: Json
          title: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          album_id?: string | null
          artist_name?: string | null
          audio_url?: string
          cover_url?: string | null
          created_at?: string
          credits?: string | null
          description?: string | null
          genre?: string | null
          id?: string
          is_featured?: boolean
          is_published?: boolean
          lyrics?: string | null
          play_count?: number
          preview_end?: number | null
          preview_start?: number
          release_date?: string | null
          sort_order?: number
          streaming_links?: Json
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tracks_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      videos: {
        Row: {
          category: string
          created_at: string
          description: string | null
          external_url: string | null
          id: string
          is_featured: boolean
          preview_end: number | null
          preview_start: number
          sort_order: number
          thumbnail_url: string | null
          title: string
          updated_at: string
          video_url: string
          view_count: number
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          external_url?: string | null
          id?: string
          is_featured?: boolean
          preview_end?: number | null
          preview_start?: number
          sort_order?: number
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          video_url: string
          view_count?: number
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          external_url?: string | null
          id?: string
          is_featured?: boolean
          preview_end?: number | null
          preview_start?: number
          sort_order?: number
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          video_url?: string
          view_count?: number
        }
        Relationships: []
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
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
