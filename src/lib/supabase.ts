// Re-export the Lovable Cloud generated client. We drop generic typing so the
// existing project code (which relies on views/RPCs that live only in the app
// layer) still compiles under strict mode.
import { supabase as typedSupabase } from '../integrations/supabase/client';
export const supabase: any = typedSupabase;

export type Subject = {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  total_lessons: number;
  grade: string;
};

export type Chapter = {
  id: string;
  subject_id: string;
  title: string;
  description: string;
  order: number;
};

export type Lesson = {
  id: string;
  chapter_id: string;
  title: string;
  description: string;
  video_url: string;
  video_source_type: 'url' | 'upload';
  video_file_path: string;
  pdf_url: string;
  attachment_url: string;
  summary: string;
  duration: number;
  order: number;
  is_new: boolean;
};

export type LessonProgress = {
  id: string;
  lesson_id: string;
  completed: boolean;
  position: number;
  updated_at: string;
  student_id?: string;
};

export type Quiz = {
  id: string;
  lesson_id: string | null;
  chapter_id: string | null;
  course_id: string | null;
  title: string;
  description: string;
  time_limit: number;
  passing_score?: number;
  is_exam?: boolean;
};

export type Question = {
  id: string;
  quiz_id: string;
  type: 'mcq' | 'truefalse' | 'ordering';
  prompt: string;
  image_url: string;
  options: string[];
  answer: any[];
  explanation: string;
  difficulty: string;
  order: number;
  formula?: string;
};

export type QuizAttempt = {
  id: string;
  quiz_id: string;
  score: number;
  total: number;
  time_taken: number;
  answers: any[];
  created_at: string;
  student_id?: string;
};

export type Announcement = {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  created_at: string;
};

export type ExamDate = {
  id: string;
  title: string;
  subject: string;
  exam_date: string;
};

export type Stats = {
  id: string;
  xp: number;
  level: number;
  streak: number;
  hours_studied: number;
  lessons_completed: number;
  quizzes_taken: number;
  student_id?: string;
};

export type SubscriptionCode = {
  id: string;
  code: string;
  grade: string;
  used_by: string | null;
  used_at: string | null;
  is_active: boolean;
  created_at: string;
};

export type StudentProfile = {
  id: string;
  full_name: string;
  phone: string;
  grade: string;
  parent_phone: string;
  avatar_url: string;
  subscription_active: boolean;
  subscription_expires: string | null;
  created_at: string;
};

export type Badge = {
  id: string;
  title: string;
  description: string;
  icon: string;
  threshold: number;
  metric: string;
};

export type LeaderboardEntry = {
  id: string;
  name: string;
  xp: number;
  avatar: string;
  is_current_student: boolean;
};

export type Course = {
  id: string;
  subject_id: string | null;
  title: string;
  description: string;
  price: number;
  cover_color: string;
  thumbnail_url: string;
  is_active: boolean;
  is_published: boolean;
  created_at: string;
};

export type CourseLesson = {
  id: string;
  course_id: string;
  lesson_id: string;
  order: number;
};

export type CourseSubscription = {
  id: string;
  student_id: string;
  course_id: string;
  is_subscribed: boolean;
  subscribed_at: string | null;
  expires_at: string | null;
  payment_id: string | null;
  created_at: string;
};

export type Payment = {
  id: string;
  student_id: string;
  course_id: string;
  method: 'vodafone' | 'instapay' | 'fawry';
  amount: number;
  status: 'pending' | 'confirmed' | 'rejected';
  reference_number: string | null;
  screenshot_url: string | null;
  sender_phone: string | null;
  transaction_number: string | null;
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
};

export type PaymentConfig = {
  id: number;
  vodafone_number: string;
  instapay_handle: string;
  fawry_merchant_code: string;
  updated_at: string;
};

export type WebhookLog = {
  id: string;
  source: string;
  event_type: string | null;
  reference: string | null;
  payload: any;
  processed: boolean;
  created_at: string;
};

export type StudentAnalytics = {
  student_id: string;
  full_name: string;
  phone: string;
  grade: string;
  parent_phone: string;
  subscription_active: boolean;
  subscription_expires: string | null;
  created_at: string;
  email: string;
  active_subscriptions: number;
  confirmed_payments: number;
  exams_taken: number;
  avg_score: number;
  lessons_watched: number;
};

export type StudentExamResult = {
  id: string;
  student_id: string;
  full_name: string;
  grade: string;
  quiz_title: string;
  is_exam: boolean;
  passing_score: number;
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
  time_taken: number;
  created_at: string;
};
