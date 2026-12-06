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
      __probe_b: {
        Row: {
          id: number | null
        }
        ComputedFields: never
        Insert: {
          id?: number | null
        }
        Update: {
          id?: number | null
        }
        Relationships: []
      }
      __probe_c: {
        Row: {
          id: number
        }
        ComputedFields: never
        Insert: {
          id: number
        }
        Update: {
          id?: number
        }
        Relationships: []
      }
      __probe_d: {
        Row: {
          c: number | null
          id: number | null
        }
        ComputedFields: never
        Insert: {
          c?: number | null
          id?: number | null
        }
        Update: {
          c?: number | null
          id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "__probe_d_c_fkey"
            columns: ["c"]
            isOneToOne: false
            referencedRelation: "__probe_c"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_feedback: {
        Row: {
          audience: string
          coach_response: string | null
          coach_reviewed_at: string | null
          coach_reviewed_by: string | null
          content: NonNullable<Json>
          created_at: string
          customer_id: string
          id: string
          model: string
          program_id: string
          requested_by: string
          share_note: string | null
          shared_at: string | null
          shared_with: string | null
        }
        ComputedFields: never
        Insert: {
          audience: string
          coach_response?: string | null
          coach_reviewed_at?: string | null
          coach_reviewed_by?: string | null
          content: NonNullable<Json>
          created_at?: string
          customer_id: string
          id?: string
          model: string
          program_id: string
          requested_by: string
          share_note?: string | null
          shared_at?: string | null
          shared_with?: string | null
        }
        Update: {
          audience?: string
          coach_response?: string | null
          coach_reviewed_at?: string | null
          coach_reviewed_by?: string | null
          content?: NonNullable<Json>
          created_at?: string
          customer_id?: string
          id?: string
          model?: string
          program_id?: string
          requested_by?: string
          share_note?: string | null
          shared_at?: string | null
          shared_with?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_feedback_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "ai_feedback_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_feedback_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      ai_usage: {
        Row: {
          created_at: string
          id: number
          kind: string
          refunded_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          kind: string
          refunded_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: never
          kind?: string
          refunded_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      check_ins: {
        Row: {
          adherence_rating: number | null
          body_fat_pct: number | null
          challenges: string | null
          created_at: string
          customer_id: string
          energy_level: number | null
          feedback_at: string | null
          feedback_by: string | null
          id: string
          program_id: string | null
          sleep_quality: number | null
          trainer_feedback: string | null
          waist_cm: number | null
          week_number: number | null
          weight_kg: number | null
          wins: string | null
        }
        ComputedFields: never
        Insert: {
          adherence_rating?: number | null
          body_fat_pct?: number | null
          challenges?: string | null
          created_at?: string
          customer_id: string
          energy_level?: number | null
          feedback_at?: string | null
          feedback_by?: string | null
          id?: string
          program_id?: string | null
          sleep_quality?: number | null
          trainer_feedback?: string | null
          waist_cm?: number | null
          week_number?: number | null
          weight_kg?: number | null
          wins?: string | null
        }
        Update: {
          adherence_rating?: number | null
          body_fat_pct?: number | null
          challenges?: string | null
          created_at?: string
          customer_id?: string
          energy_level?: number | null
          feedback_at?: string | null
          feedback_by?: string | null
          id?: string
          program_id?: string | null
          sleep_quality?: number | null
          trainer_feedback?: string | null
          waist_cm?: number | null
          week_number?: number | null
          weight_kg?: number | null
          wins?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "check_ins_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "check_ins_feedback_by_fkey"
            columns: ["feedback_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "check_ins_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      coaching_relationships: {
        Row: {
          customer_id: string
          ended_at: string | null
          id: string
          order_id: string | null
          started_at: string
          status: string
          trainer_id: string
        }
        ComputedFields: never
        Insert: {
          customer_id: string
          ended_at?: string | null
          id?: string
          order_id?: string | null
          started_at?: string
          status?: string
          trainer_id: string
        }
        Update: {
          customer_id?: string
          ended_at?: string | null
          id?: string
          order_id?: string | null
          started_at?: string
          status?: string
          trainer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coaching_relationships_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "coaching_relationships_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coaching_relationships_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      completion_logs: {
        Row: {
          completed_at: string
          customer_id: string
          day_id: string
          id: string
          kind: string
          meal_id: string | null
          program_id: string
          workout_id: string | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          customer_id: string
          day_id: string
          id?: string
          kind: string
          meal_id?: string | null
          program_id: string
          workout_id?: string | null
        }
        Update: {
          completed_at?: string
          customer_id?: string
          day_id?: string
          id?: string
          kind?: string
          meal_id?: string | null
          program_id?: string
          workout_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "completion_logs_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "completion_logs_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "program_days"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "completion_logs_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "day_meals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "completion_logs_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "completion_logs_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "day_workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_profiles: {
        Row: {
          age: number | null
          available_days: string[]
          created_at: string
          dietary_preference: string
          dietary_restrictions: string | null
          equipment: string | null
          experience_level: string
          gender: string | null
          goal: string
          has_health_flags: boolean
          health_conditions: string | null
          height_cm: number | null
          id: number
          meals_per_day: number
          preferred_training_time: string
          profile_id: string
          session_minutes: number
          training_location: string
          training_preferences: string | null
          updated_at: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          available_days?: string[]
          created_at?: string
          dietary_preference?: string
          dietary_restrictions?: string | null
          equipment?: string | null
          experience_level: string
          gender?: string | null
          goal: string
          has_health_flags?: boolean
          health_conditions?: string | null
          height_cm?: number | null
          id?: never
          meals_per_day?: number
          preferred_training_time?: string
          profile_id: string
          session_minutes?: number
          training_location?: string
          training_preferences?: string | null
          updated_at?: string
          weight_kg?: number | null
        }
        Update: {
          age?: number | null
          available_days?: string[]
          created_at?: string
          dietary_preference?: string
          dietary_restrictions?: string | null
          equipment?: string | null
          experience_level?: string
          gender?: string | null
          goal?: string
          has_health_flags?: boolean
          health_conditions?: string | null
          height_cm?: number | null
          id?: never
          meals_per_day?: number
          preferred_training_time?: string
          profile_id?: string
          session_minutes?: number
          training_location?: string
          training_preferences?: string | null
          updated_at?: string
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_profiles_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      day_meals: {
        Row: {
          calories: number | null
          carbs_g: number | null
          day_id: string
          fats_g: number | null
          id: string
          items: NonNullable<Json>
          meal_time: string | null
          name: string
          notes: string | null
          position: number
          program_id: string
          protein_g: number | null
          removed_at: string | null
        }
        ComputedFields: never
        Insert: {
          calories?: number | null
          carbs_g?: number | null
          day_id: string
          fats_g?: number | null
          id?: string
          items?: NonNullable<Json>
          meal_time?: string | null
          name: string
          notes?: string | null
          position?: number
          program_id: string
          protein_g?: number | null
          removed_at?: string | null
        }
        Update: {
          calories?: number | null
          carbs_g?: number | null
          day_id?: string
          fats_g?: number | null
          id?: string
          items?: NonNullable<Json>
          meal_time?: string | null
          name?: string
          notes?: string | null
          position?: number
          program_id?: string
          protein_g?: number | null
          removed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "day_meals_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "program_days"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "day_meals_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      day_workouts: {
        Row: {
          day_id: string
          end_time: string | null
          id: string
          name: string
          notes: string | null
          position: number
          program_id: string
          removed_at: string | null
          start_time: string | null
          workout_type: string
        }
        ComputedFields: never
        Insert: {
          day_id: string
          end_time?: string | null
          id?: string
          name: string
          notes?: string | null
          position?: number
          program_id: string
          removed_at?: string | null
          start_time?: string | null
          workout_type?: string
        }
        Update: {
          day_id?: string
          end_time?: string | null
          id?: string
          name?: string
          notes?: string | null
          position?: number
          program_id?: string
          removed_at?: string | null
          start_time?: string | null
          workout_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "day_workouts_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "program_days"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "day_workouts_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      legacy_notes: {
        Row: {
          created_at: string
          from_profile_id: string
          id: number
          message: string
          to_profile_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_profile_id?: string
          id?: number
          message: string
          to_profile_id?: string
        }
        Update: {
          created_at?: string
          from_profile_id?: string
          id?: number
          message?: string
          to_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_from_profile_id_fkey"
            columns: ["from_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "notes_to_profile_id_fkey"
            columns: ["to_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      legacy_programs: {
        Row: {
          created_at: string
          created_by: string | null
          id: number
          last_updated_by: string | null
          plan_data: Json | null
          title: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: number
          last_updated_by?: string | null
          plan_data?: Json | null
          title?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: number
          last_updated_by?: string | null
          plan_data?: Json | null
          title?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "programs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      legacy_requests: {
        Row: {
          created_at: string
          id: number
          status: string | null
          trainer_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          status?: string | null
          trainer_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: number
          status?: string | null
          trainer_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "requests_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      legacy_user_details: {
        Row: {
          age: string | null
          available_days: string[]
          created_at: string
          experience_level: string | null
          gender: string | null
          goal: string | null
          height: string | null
          id: number
          profile_id: string
          trainer_id: string | null
          weight: string | null
        }
        ComputedFields: never
        Insert: {
          age?: string | null
          available_days: string[]
          created_at?: string
          experience_level?: string | null
          gender?: string | null
          goal?: string | null
          height?: string | null
          id?: number
          profile_id: string
          trainer_id?: string | null
          weight?: string | null
        }
        Update: {
          age?: string | null
          available_days?: string[]
          created_at?: string
          experience_level?: string | null
          gender?: string | null
          goal?: string | null
          height?: string | null
          id?: number
          profile_id?: string
          trainer_id?: string | null
          weight?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "userDetails_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "userDetails_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      messages: {
        Row: {
          ai_feedback_id: string | null
          body: string
          created_at: string
          id: string
          read_at: string | null
          recipient_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          ai_feedback_id?: string | null
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id: string
          sender_id: string
        }
        Update: {
          ai_feedback_id?: string | null
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_ai_feedback_id_fkey"
            columns: ["ai_feedback_id"]
            isOneToOne: false
            referencedRelation: "ai_feedback"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      order_events: {
        Row: {
          actor_id: string | null
          created_at: string
          event: string
          id: number
          note: string | null
          order_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          event: string
          id?: never
          note?: string | null
          order_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          event?: string
          id?: never
          note?: string | null
          order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          assignment_status: string
          created_at: string
          currency: string
          customer_id: string
          customer_note: string | null
          duration_weeks: number
          id: string
          legacy_request_id: number | null
          order_number: number
          package_id: string | null
          paid_at: string | null
          payment_method: string
          payment_reference: string | null
          payment_status: string
          payment_submitted_at: string | null
          payment_verified_by: string | null
          period_end: string | null
          period_start: string | null
          price: number
          renewal_of: string | null
          service_kind: string
          service_name: string
          status: string
          trainer_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignment_status?: string
          created_at?: string
          currency: string
          customer_id: string
          customer_note?: string | null
          duration_weeks?: number
          id?: string
          legacy_request_id?: number | null
          order_number?: never
          package_id?: string | null
          paid_at?: string | null
          payment_method?: string
          payment_reference?: string | null
          payment_status?: string
          payment_submitted_at?: string | null
          payment_verified_by?: string | null
          period_end?: string | null
          period_start?: string | null
          price: number
          renewal_of?: string | null
          service_kind: string
          service_name: string
          status?: string
          trainer_id?: string | null
          updated_at?: string
        }
        Update: {
          assignment_status?: string
          created_at?: string
          currency?: string
          customer_id?: string
          customer_note?: string | null
          duration_weeks?: number
          id?: string
          legacy_request_id?: number | null
          order_number?: never
          package_id?: string | null
          paid_at?: string | null
          payment_method?: string
          payment_reference?: string | null
          payment_status?: string
          payment_submitted_at?: string | null
          payment_verified_by?: string | null
          period_end?: string | null
          period_start?: string | null
          price?: number
          renewal_of?: string | null
          service_kind?: string
          service_name?: string
          status?: string
          trainer_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "orders_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "service_packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_payment_verified_by_fkey"
            columns: ["payment_verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "orders_renewal_of_fkey"
            columns: ["renewal_of"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: number
          is_active: boolean
          phone: string | null
          role: string
          token_version: number
          updated_at: string
          user_id: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: number
          is_active?: boolean
          phone?: string | null
          role?: string
          token_version?: number
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: number
          is_active?: boolean
          phone?: string | null
          role?: string
          token_version?: number
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      program_days: {
        Row: {
          activities: NonNullable<Json>
          date: string
          day_number: number
          day_type: string
          id: string
          notes: string | null
          program_id: string
          target_calories: number | null
          title: string | null
          week_id: string
          workout_focus: string | null
        }
        ComputedFields: never
        Insert: {
          activities?: NonNullable<Json>
          date: string
          day_number: number
          day_type?: string
          id?: string
          notes?: string | null
          program_id: string
          target_calories?: number | null
          title?: string | null
          week_id: string
          workout_focus?: string | null
        }
        Update: {
          activities?: NonNullable<Json>
          date?: string
          day_number?: number
          day_type?: string
          id?: string
          notes?: string | null
          program_id?: string
          target_calories?: number | null
          title?: string | null
          week_id?: string
          workout_focus?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "program_days_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_days_week_id_fkey"
            columns: ["week_id"]
            isOneToOne: false
            referencedRelation: "program_weeks"
            referencedColumns: ["id"]
          },
        ]
      }
      program_weeks: {
        Row: {
          id: string
          notes: string | null
          program_id: string
          title: string | null
          week_number: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          notes?: string | null
          program_id: string
          title?: string | null
          week_number: number
        }
        Update: {
          id?: string
          notes?: string | null
          program_id?: string
          title?: string | null
          week_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "program_weeks_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      programs: {
        Row: {
          created_at: string
          created_by: string | null
          customer_id: string
          end_date: string
          id: string
          legacy_program_id: number | null
          order_id: string | null
          previous_program_id: string | null
          published_at: string | null
          review_reason: string | null
          source: string
          start_date: string
          status: string
          summary: string | null
          title: string
          trainer_id: string | null
          updated_at: string
          updated_by: string | null
          version: number
          weeks_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          customer_id: string
          end_date: string
          id?: string
          legacy_program_id?: number | null
          order_id?: string | null
          previous_program_id?: string | null
          published_at?: string | null
          review_reason?: string | null
          source: string
          start_date: string
          status?: string
          summary?: string | null
          title: string
          trainer_id?: string | null
          updated_at?: string
          updated_by?: string | null
          version?: number
          weeks_count?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          customer_id?: string
          end_date?: string
          id?: string
          legacy_program_id?: number | null
          order_id?: string | null
          previous_program_id?: string | null
          published_at?: string | null
          review_reason?: string | null
          source?: string
          start_date?: string
          status?: string
          summary?: string | null
          title?: string
          trainer_id?: string | null
          updated_at?: string
          updated_by?: string | null
          version?: number
          weeks_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "programs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "programs_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "programs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "programs_previous_program_id_fkey"
            columns: ["previous_program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "programs_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "programs_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      service_packages: {
        Row: {
          created_at: string
          currency: string
          description: string | null
          duration_weeks: number
          id: string
          is_active: boolean
          kind: string
          name: string
          price: number
          trainer_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          description?: string | null
          duration_weeks?: number
          id?: string
          is_active?: boolean
          kind: string
          name: string
          price: number
          trainer_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          description?: string | null
          duration_weeks?: number
          id?: string
          is_active?: boolean
          kind?: string
          name?: string
          price?: number
          trainer_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_packages_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "trainers"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      specialties: {
        Row: {
          created_at: string
          id: number
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          name: string
        }
        Update: {
          created_at?: string
          id?: never
          name?: string
        }
        Relationships: []
      }
      trainer_specialties: {
        Row: {
          specialty_id: number
          trainer_id: string
        }
        ComputedFields: never
        Insert: {
          specialty_id: number
          trainer_id: string
        }
        Update: {
          specialty_id?: number
          trainer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trainer_specialties_specialty_id_fkey"
            columns: ["specialty_id"]
            isOneToOne: false
            referencedRelation: "specialties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trainer_specialties_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "trainers"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      trainers: {
        Row: {
          approval_status: string
          bio: string | null
          certifications: string | null
          created_at: string
          headline: string | null
          id: number
          legacy_experience_years: string | null
          legacy_is_approved: boolean | null
          legacy_specialization: string | null
          profile_id: string
          specialty_ids: number[]
          updated_at: string
          years_experience: number | null
        }
        ComputedFields: never
        Insert: {
          approval_status?: string
          bio?: string | null
          certifications?: string | null
          created_at?: string
          headline?: string | null
          id?: number
          legacy_experience_years?: string | null
          legacy_is_approved?: boolean | null
          legacy_specialization?: string | null
          profile_id: string
          specialty_ids?: number[]
          updated_at?: string
          years_experience?: number | null
        }
        Update: {
          approval_status?: string
          bio?: string | null
          certifications?: string | null
          created_at?: string
          headline?: string | null
          id?: number
          legacy_experience_years?: string | null
          legacy_is_approved?: boolean | null
          legacy_specialization?: string | null
          profile_id?: string
          specialty_ids?: number[]
          updated_at?: string
          years_experience?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "trainers_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      workout_exercises: {
        Row: {
          duration: string | null
          id: string
          instructions: string | null
          name: string
          position: number
          program_id: string
          removed_at: string | null
          reps: string | null
          rest_seconds: number | null
          sets: number | null
          workout_id: string
        }
        ComputedFields: never
        Insert: {
          duration?: string | null
          id?: string
          instructions?: string | null
          name: string
          position?: number
          program_id: string
          removed_at?: string | null
          reps?: string | null
          rest_seconds?: number | null
          sets?: number | null
          workout_id: string
        }
        Update: {
          duration?: string | null
          id?: string
          instructions?: string | null
          name?: string
          position?: number
          program_id?: string
          removed_at?: string | null
          reps?: string | null
          rest_seconds?: number | null
          sets?: number | null
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_exercises_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_exercises_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "day_workouts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      __probe_fn: { Args: Record<PropertyKey, never>; Returns: undefined }
      _activate_order: { Args: { p_order: string }; Returns: undefined }
      _assert_can_edit: { Args: { p_program: string }; Returns: undefined }
      _create_skeleton: { Args: { p_program: string }; Returns: undefined }
      _day_payload: { Args: { p_day: string }; Returns: Json }
      _log_order_event: {
        Args: { p_event: string; p_note: string; p_order: string }
        Returns: undefined
      }
      _publish_program: { Args: { p_program: string }; Returns: undefined }
      _write_day: { Args: { p: Json; p_day: string }; Returns: undefined }
      admin_assign_trainer: {
        Args: { p_note?: string; p_order: string; p_trainer: string }
        Returns: undefined
      }
      admin_make_trainer: {
        Args: {
          p_bio: string
          p_headline: string
          p_specialty_ids: number[]
          p_user: string
          p_years_experience: number
        }
        Returns: undefined
      }
      admin_set_profile_active: {
        Args: { p_active: boolean; p_user: string }
        Returns: undefined
      }
      admin_set_trainer_approval: {
        Args: { p_status: string; p_trainer: string }
        Returns: undefined
      }
      can_edit_program: { Args: { p_program: string }; Returns: boolean }
      can_message: { Args: { p_recipient: string }; Returns: boolean }
      can_view_customer: { Args: { p_customer: string }; Returns: boolean }
      can_view_program: { Args: { p_program: string }; Returns: boolean }
      cancel_order: {
        Args: { p_note?: string; p_order: string }
        Returns: undefined
      }
      close_my_account: { Args: Record<PropertyKey, never>; Returns: undefined }
      complete_order: {
        Args: { p_note?: string; p_order: string }
        Returns: undefined
      }
      ai_quota_status: { Args: { p_kind: string }; Returns: string | null }
      consume_ai_quota: {
        Args: { p_kind: string; p_limit: number; p_window_minutes: number }
        Returns: boolean
      }
      refund_ai_quota: { Args: { p_usage: number }; Returns: undefined }
      review_ai_feedback: {
        Args: { p_feedback: string; p_response?: string }
        Returns: undefined
      }
      share_ai_feedback: {
        Args: { p_feedback: string; p_note?: string }
        Returns: string
      }
      take_ai_quota: { Args: { p_kind: string }; Returns: Json }
      next_program_start: { Args: { p_customer: string; p_from?: string }; Returns: string }
      program_conflict: { Args: { p_customer: string; p_start: string; p_weeks?: number }; Returns: Json }
      copy_program_week: {
        Args: { p_from_week: number; p_program: string; p_to_week: number }
        Returns: undefined
      }
      create_order: {
        Args: {
          p_note?: string
          p_package_id: string
          p_renewal_of?: string
          p_trainer_id?: string
        }
        Returns: string
      }
      create_program: {
        Args: {
          p_customer: string
          p_order?: string
          p_start_date: string
          p_title: string
          p_weeks?: number
        }
        Returns: string
      }
      current_app_role: { Args: Record<PropertyKey, never>; Returns: string }
      end_coaching: { Args: { p_relationship: string }; Returns: undefined }
      give_check_in_feedback: {
        Args: { p_check_in: string; p_feedback: string }
        Returns: undefined
      }
      has_open_order_with: { Args: { p_customer: string }; Returns: boolean }
      import_program: {
        Args: { p_customer: string; p_payload: Json; p_source?: string }
        Returns: string
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_approved_trainer: { Args: { p_user?: string }; Returns: boolean }
      is_coach_of: { Args: { p_customer: string }; Returns: boolean }
      mark_conversation_read: { Args: { p_other: string }; Returns: undefined }
      my_session_info: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          full_name: string
          is_active: boolean
          role: string
          token_version: number
          user_id: string
        }[]
      }
      refund_order: {
        Args: { p_note: string; p_order: string }
        Returns: undefined
      }
      renew_program: {
        Args: { p_mode: string; p_program: string; p_start_date?: string }
        Returns: string
      }
      respond_to_order: {
        Args: { p_accept: boolean; p_note?: string; p_order: string }
        Returns: undefined
      }
      revoke_my_sessions: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      save_program_day: {
        Args: { p_day: string; p_payload: Json }
        Returns: undefined
      }
      session_info: {
        Args: { p_user: string }
        Returns: {
          email: string
          full_name: string
          is_active: boolean
          role: string
          token_version: number
        }[]
      }
      set_program_status: {
        Args: { p_note?: string; p_program: string; p_status: string }
        Returns: undefined
      }
      set_trainer_specialties: {
        Args: { p_specialty_ids: number[]; p_trainer: string }
        Returns: undefined
      }
      submit_order_payment: {
        Args: { p_order: string; p_reference: string }
        Returns: undefined
      }
      try_parse_time: { Args: { p_value: string }; Returns: string }
      update_program_details: {
        Args: {
          p_program: string
          p_start_date: string
          p_summary: string
          p_title: string
        }
        Returns: undefined
      }
      update_program_week: {
        Args: {
          p_notes: string
          p_program: string
          p_title: string
          p_week: number
        }
        Returns: undefined
      }
      verify_order_payment: {
        Args: { p_approved: boolean; p_note?: string; p_order: string }
        Returns: undefined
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
