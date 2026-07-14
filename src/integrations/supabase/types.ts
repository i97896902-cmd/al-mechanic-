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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      announcements: {
        Row: {
          body: string | null
          created_at: string
          id: string
          pinned: boolean
          title: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          pinned?: boolean
          title: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          pinned?: boolean
          title?: string
        }
        Relationships: []
      }
      badges: {
        Row: {
          description: string | null
          icon: string | null
          id: string
          metric: string | null
          threshold: number
          title: string
        }
        Insert: {
          description?: string | null
          icon?: string | null
          id?: string
          metric?: string | null
          threshold?: number
          title: string
        }
        Update: {
          description?: string | null
          icon?: string | null
          id?: string
          metric?: string | null
          threshold?: number
          title?: string
        }
        Relationships: []
      }
      certificates: {
        Row: {
          color: string
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_active: boolean
          reason: string
          required_points: number
          title: string
          updated_at: string
        }
        Insert: {
          color?: string
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          reason?: string
          required_points?: number
          title: string
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          reason?: string
          required_points?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      chapters: {
        Row: {
          description: string | null
          id: string
          order: number
          subject_id: string | null
          title: string
        }
        Insert: {
          description?: string | null
          id?: string
          order?: number
          subject_id?: string | null
          title: string
        }
        Update: {
          description?: string | null
          id?: string
          order?: number
          subject_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "chapters_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      code_redemptions: {
        Row: {
          code_id: string
          course_id: string | null
          id: string
          redeemed_at: string
          student_id: string
        }
        Insert: {
          code_id: string
          course_id?: string | null
          id?: string
          redeemed_at?: string
          student_id: string
        }
        Update: {
          code_id?: string
          course_id?: string | null
          id?: string
          redeemed_at?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "code_redemptions_code_id_fkey"
            columns: ["code_id"]
            isOneToOne: false
            referencedRelation: "subscription_codes"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          is_read: boolean
          message: string
          name: string
          phone: string | null
          subject: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          is_read?: boolean
          message: string
          name: string
          phone?: string | null
          subject?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_read?: boolean
          message?: string
          name?: string
          phone?: string | null
          subject?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      course_lessons: {
        Row: {
          course_id: string
          id: string
          lesson_id: string
          order: number
        }
        Insert: {
          course_id: string
          id?: string
          lesson_id: string
          order?: number
        }
        Update: {
          course_id?: string
          id?: string
          lesson_id?: string
          order?: number
        }
        Relationships: [
          {
            foreignKeyName: "course_lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_lessons_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      course_subscriptions: {
        Row: {
          course_id: string
          created_at: string
          expires_at: string | null
          id: string
          is_subscribed: boolean
          payment_id: string | null
          student_id: string
          subscribed_at: string | null
        }
        Insert: {
          course_id: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_subscribed?: boolean
          payment_id?: string | null
          student_id: string
          subscribed_at?: string | null
        }
        Update: {
          course_id?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_subscribed?: boolean
          payment_id?: string | null
          student_id?: string
          subscribed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_subscriptions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_subscriptions_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          cover_color: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          is_published: boolean
          price: number
          subject_id: string | null
          thumbnail_url: string | null
          title: string
        }
        Insert: {
          cover_color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_published?: boolean
          price?: number
          subject_id?: string | null
          thumbnail_url?: string | null
          title: string
        }
        Update: {
          cover_color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_published?: boolean
          price?: number
          subject_id?: string | null
          thumbnail_url?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      error_logs: {
        Row: {
          created_at: string
          details: Json | null
          id: string
          message: string
          scope: string
          url: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          details?: Json | null
          id?: string
          message: string
          scope: string
          url?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          details?: Json | null
          id?: string
          message?: string
          scope?: string
          url?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      exam_dates: {
        Row: {
          exam_date: string
          id: string
          subject: string | null
          title: string
        }
        Insert: {
          exam_date: string
          id?: string
          subject?: string | null
          title: string
        }
        Update: {
          exam_date?: string
          id?: string
          subject?: string | null
          title?: string
        }
        Relationships: []
      }
      lesson_progress: {
        Row: {
          completed: boolean
          duration_seconds: number
          id: string
          last_position_seconds: number
          lesson_id: string
          position: number
          student_id: string
          updated_at: string
        }
        Insert: {
          completed?: boolean
          duration_seconds?: number
          id?: string
          last_position_seconds?: number
          lesson_id: string
          position?: number
          student_id: string
          updated_at?: string
        }
        Update: {
          completed?: boolean
          duration_seconds?: number
          id?: string
          last_position_seconds?: number
          lesson_id?: string
          position?: number
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          attachment_url: string | null
          chapter_id: string | null
          description: string | null
          duration: number
          id: string
          is_new: boolean
          order: number
          pdf_url: string | null
          summary: string | null
          title: string
          video_file_path: string | null
          video_source_type: string
          video_url: string | null
        }
        Insert: {
          attachment_url?: string | null
          chapter_id?: string | null
          description?: string | null
          duration?: number
          id?: string
          is_new?: boolean
          order?: number
          pdf_url?: string | null
          summary?: string | null
          title: string
          video_file_path?: string | null
          video_source_type?: string
          video_url?: string | null
        }
        Update: {
          attachment_url?: string | null
          chapter_id?: string | null
          description?: string | null
          duration?: number
          id?: string
          is_new?: boolean
          order?: number
          pdf_url?: string | null
          summary?: string | null
          title?: string
          video_file_path?: string | null
          video_source_type?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lessons_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          is_read: boolean
          reference_id: string | null
          student_id: string
          title: string
          type: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          reference_id?: string | null
          student_id: string
          title: string
          type: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          reference_id?: string | null
          student_id?: string
          title?: string
          type?: string
        }
        Relationships: []
      }
      payment_config: {
        Row: {
          fawry_merchant_code: string
          id: number
          instapay_handle: string
          updated_at: string
          vodafone_number: string
        }
        Insert: {
          fawry_merchant_code?: string
          id?: number
          instapay_handle?: string
          updated_at?: string
          vodafone_number?: string
        }
        Update: {
          fawry_merchant_code?: string
          id?: number
          instapay_handle?: string
          updated_at?: string
          vodafone_number?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          admin_note: string | null
          amount: number
          course_id: string
          created_at: string
          id: string
          method: string
          reference_number: string | null
          reviewed_at: string | null
          screenshot_url: string | null
          sender_phone: string | null
          status: string
          student_id: string
          transaction_number: string | null
        }
        Insert: {
          admin_note?: string | null
          amount?: number
          course_id: string
          created_at?: string
          id?: string
          method: string
          reference_number?: string | null
          reviewed_at?: string | null
          screenshot_url?: string | null
          sender_phone?: string | null
          status?: string
          student_id: string
          transaction_number?: string | null
        }
        Update: {
          admin_note?: string | null
          amount?: number
          course_id?: string
          created_at?: string
          id?: string
          method?: string
          reference_number?: string | null
          reviewed_at?: string | null
          screenshot_url?: string | null
          sender_phone?: string | null
          status?: string
          student_id?: string
          transaction_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      point_transactions: {
        Row: {
          created_at: string
          id: string
          note: string | null
          points: number
          reference_id: string | null
          source: string
          student_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          points: number
          reference_id?: string | null
          source: string
          student_id: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          points?: number
          reference_id?: string | null
          source?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "point_transactions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      question_bank: {
        Row: {
          chapter_id: string | null
          correct_option: string
          course_id: string | null
          created_at: string
          difficulty: string
          explanation: string | null
          grade: string
          id: string
          image_url: string | null
          is_published: boolean
          lesson_id: string | null
          option_a: string
          option_b: string
          option_c: string | null
          option_d: string | null
          points: number
          question_text: string
          topic: string | null
          updated_at: string
        }
        Insert: {
          chapter_id?: string | null
          correct_option: string
          course_id?: string | null
          created_at?: string
          difficulty?: string
          explanation?: string | null
          grade: string
          id?: string
          image_url?: string | null
          is_published?: boolean
          lesson_id?: string | null
          option_a: string
          option_b: string
          option_c?: string | null
          option_d?: string | null
          points?: number
          question_text: string
          topic?: string | null
          updated_at?: string
        }
        Update: {
          chapter_id?: string | null
          correct_option?: string
          course_id?: string | null
          created_at?: string
          difficulty?: string
          explanation?: string | null
          grade?: string
          id?: string
          image_url?: string | null
          is_published?: boolean
          lesson_id?: string | null
          option_a?: string
          option_b?: string
          option_c?: string | null
          option_d?: string | null
          points?: number
          question_text?: string
          topic?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "question_bank_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_bank_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_bank_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      question_bank_attempts: {
        Row: {
          created_at: string
          id: string
          is_correct: boolean
          question_id: string
          selected_option: string
          student_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_correct: boolean
          question_id: string
          selected_option: string
          student_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_correct?: boolean
          question_id?: string
          selected_option?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "question_bank_attempts_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "question_bank"
            referencedColumns: ["id"]
          },
        ]
      }
      questions: {
        Row: {
          answer: Json
          difficulty: string
          explanation: string | null
          formula: string | null
          id: string
          image_url: string | null
          options: Json
          order: number
          points: number
          prompt: string
          quiz_id: string | null
          type: string
        }
        Insert: {
          answer?: Json
          difficulty?: string
          explanation?: string | null
          formula?: string | null
          id?: string
          image_url?: string | null
          options?: Json
          order?: number
          points?: number
          prompt: string
          quiz_id?: string | null
          type?: string
        }
        Update: {
          answer?: Json
          difficulty?: string
          explanation?: string | null
          formula?: string | null
          id?: string
          image_url?: string | null
          options?: Json
          order?: number
          points?: number
          prompt?: string
          quiz_id?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "questions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_attempts: {
        Row: {
          answers: Json
          created_at: string
          id: string
          quiz_id: string
          score: number
          student_id: string
          time_taken: number
          total: number
        }
        Insert: {
          answers?: Json
          created_at?: string
          id?: string
          quiz_id: string
          score?: number
          student_id: string
          time_taken?: number
          total?: number
        }
        Update: {
          answers?: Json
          created_at?: string
          id?: string
          quiz_id?: string
          score?: number
          student_id?: string
          time_taken?: number
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quizzes: {
        Row: {
          chapter_id: string | null
          course_id: string | null
          description: string | null
          id: string
          is_exam: boolean
          lesson_id: string | null
          passing_score: number
          time_limit: number
          title: string
        }
        Insert: {
          chapter_id?: string | null
          course_id?: string | null
          description?: string | null
          id?: string
          is_exam?: boolean
          lesson_id?: string | null
          passing_score?: number
          time_limit?: number
          title: string
        }
        Update: {
          chapter_id?: string | null
          course_id?: string | null
          description?: string | null
          id?: string
          is_exam?: boolean
          lesson_id?: string | null
          passing_score?: number
          time_limit?: number
          title?: string
        }
        Relationships: []
      }
      stats: {
        Row: {
          hours_studied: number
          id: string
          lessons_completed: number
          level: number
          quizzes_taken: number
          streak: number
          student_id: string
          xp: number
        }
        Insert: {
          hours_studied?: number
          id?: string
          lessons_completed?: number
          level?: number
          quizzes_taken?: number
          streak?: number
          student_id: string
          xp?: number
        }
        Update: {
          hours_studied?: number
          id?: string
          lessons_completed?: number
          level?: number
          quizzes_taken?: number
          streak?: number
          student_id?: string
          xp?: number
        }
        Relationships: []
      }
      student_certificates: {
        Row: {
          awarded_at: string
          certificate_id: string
          id: string
          serial: string
          student_id: string
        }
        Insert: {
          awarded_at?: string
          certificate_id: string
          id?: string
          serial?: string
          student_id: string
        }
        Update: {
          awarded_at?: string
          certificate_id?: string
          id?: string
          serial?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_certificates_certificate_id_fkey"
            columns: ["certificate_id"]
            isOneToOne: false
            referencedRelation: "certificates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_certificates_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_profiles: {
        Row: {
          avatar_url: string
          created_at: string
          full_name: string
          grade: string
          id: string
          parent_phone: string
          phone: string
          subscription_active: boolean
          subscription_expires: string | null
          total_points: number
        }
        Insert: {
          avatar_url?: string
          created_at?: string
          full_name?: string
          grade?: string
          id: string
          parent_phone?: string
          phone?: string
          subscription_active?: boolean
          subscription_expires?: string | null
          total_points?: number
        }
        Update: {
          avatar_url?: string
          created_at?: string
          full_name?: string
          grade?: string
          id?: string
          parent_phone?: string
          phone?: string
          subscription_active?: boolean
          subscription_expires?: string | null
          total_points?: number
        }
        Relationships: []
      }
      study_plan_items: {
        Row: {
          completed_at: string | null
          course_id: string | null
          created_at: string
          day_offset: number
          description: string | null
          duration_minutes: number
          id: string
          item_type: string
          order_index: number
          plan_id: string
          reference_id: string | null
          status: string
          student_id: string
          title: string
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          course_id?: string | null
          created_at?: string
          day_offset: number
          description?: string | null
          duration_minutes?: number
          id?: string
          item_type: string
          order_index?: number
          plan_id: string
          reference_id?: string | null
          status?: string
          student_id: string
          title: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          course_id?: string | null
          created_at?: string
          day_offset?: number
          description?: string | null
          duration_minutes?: number
          id?: string
          item_type?: string
          order_index?: number
          plan_id?: string
          reference_id?: string | null
          status?: string
          student_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_plan_items_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "study_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      study_plans: {
        Row: {
          created_at: string
          daily_minutes: number
          grade: string | null
          id: string
          student_id: string
          updated_at: string
          week_start: string
        }
        Insert: {
          created_at?: string
          daily_minutes?: number
          grade?: string | null
          id?: string
          student_id: string
          updated_at?: string
          week_start: string
        }
        Update: {
          created_at?: string
          daily_minutes?: number
          grade?: string | null
          id?: string
          student_id?: string
          updated_at?: string
          week_start?: string
        }
        Relationships: []
      }
      subjects: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          grade: string | null
          icon: string | null
          id: string
          title: string
          total_lessons: number
        }
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          grade?: string | null
          icon?: string | null
          id?: string
          title: string
          total_lessons?: number
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          grade?: string | null
          icon?: string | null
          id?: string
          title?: string
          total_lessons?: number
        }
        Relationships: []
      }
      subscription_codes: {
        Row: {
          code: string
          course_id: string | null
          created_at: string
          expires_at: string | null
          grade: string | null
          id: string
          is_active: boolean
          max_uses: number
          note: string | null
          used_at: string | null
          used_by: string | null
          uses_count: number
        }
        Insert: {
          code: string
          course_id?: string | null
          created_at?: string
          expires_at?: string | null
          grade?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          note?: string | null
          used_at?: string | null
          used_by?: string | null
          uses_count?: number
        }
        Update: {
          code?: string
          course_id?: string | null
          created_at?: string
          expires_at?: string | null
          grade?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          note?: string | null
          used_at?: string | null
          used_by?: string | null
          uses_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "subscription_codes_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      tutor_conversations: {
        Row: {
          created_at: string
          grade: string | null
          id: string
          student_id: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          grade?: string | null
          id?: string
          student_id: string
          title?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          grade?: string | null
          id?: string
          student_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      tutor_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
          student_id: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
          student_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tutor_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "tutor_conversations"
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
    }
    Views: {
      student_exam_results: {
        Row: {
          created_at: string | null
          full_name: string | null
          grade: string | null
          id: string | null
          is_exam: boolean | null
          passed: boolean | null
          passing_score: number | null
          percentage: number | null
          quiz_title: string | null
          score: number | null
          student_id: string | null
          total: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      admin_dashboard_stats: { Args: never; Returns: Json }
      admin_list_students: {
        Args: never
        Returns: {
          active_subscriptions: number
          avatar_url: string
          avg_score: number
          confirmed_payments: number
          created_at: string
          email: string
          exams_taken: number
          full_name: string
          grade: string
          lessons_watched: number
          parent_phone: string
          phone: string
          student_id: string
          subscription_active: boolean
          subscription_expires: string
        }[]
      }
      award_points: {
        Args: {
          _note?: string
          _points: number
          _reference_id?: string
          _source: string
        }
        Returns: number
      }
      can_access_lesson_file: { Args: { _path: string }; Returns: boolean }
      can_access_quiz: { Args: { _quiz_id: string }; Returns: boolean }
      course_progress: {
        Args: { _course_id: string }
        Returns: {
          completed_lessons: number
          percent: number
          total_lessons: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_subscribed_to_course: {
        Args: { _course_id: string }
        Returns: boolean
      }
      mark_all_notifications_read: { Args: never; Returns: number }
      redeem_activation_code: { Args: { _code: string }; Returns: Json }
      student_leaderboard: {
        Args: { _limit?: number }
        Returns: {
          avatar_url: string
          full_name: string
          grade: string
          rank: number
          student_id: string
          total_points: number
        }[]
      }
      study_plan_stats: { Args: { _plan_id: string }; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "student"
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
      app_role: ["admin", "student"],
    },
  },
} as const
