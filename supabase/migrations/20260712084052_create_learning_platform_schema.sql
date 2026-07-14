/*
# Create learning platform schema (single-tenant, no auth)

1. New Tables
- `subjects` — course subjects with icon, color, description.
- `chapters` — chapters within a subject (ordered).
- `lessons` — lessons within a chapter: video_url, pdf_url, summary, duration, order.
- `lesson_progress` — per-lesson completion state + resume position (seconds).
- `quizzes` — quizzes attached to a lesson or chapter.
- `questions` — questions in a quiz (mcq, truefalse, ordering) with options, answer, explanation, image_url.
- `quiz_attempts` — a student's attempt at a quiz: score, total, time_taken, answers json.
- `announcements` — platform-wide announcements (title, body, date, pinned).
- `exam_dates` — upcoming exam dates with days countdown.
- `stats` — aggregate student stats (xp, level, streak, hours_studied, lessons_completed).
- `badges` — achievement badges definition.
- `student_badges` — badges earned by the student.
- `leaderboard` — student ranking entries (name, xp, avatar) for leaderboard display.

2. Security
- Single-tenant: no sign-in screen. All policies use TO anon, authenticated with USING(true) / WITH CHECK(true) because the data is intentionally shared/public.
*/

CREATE TABLE IF NOT EXISTS subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  icon text NOT NULL DEFAULT 'BookOpen',
  color text NOT NULL DEFAULT 'blue',
  total_lessons int NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_crud_subjects" ON subjects;
CREATE POLICY "anon_crud_subjects" ON subjects FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  "order" int NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE chapters ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_read_chapters" ON chapters;
CREATE POLICY "anon_read_chapters" ON chapters FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_id uuid NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  video_url text NOT NULL DEFAULT '',
  pdf_url text NOT NULL DEFAULT '',
  summary text NOT NULL DEFAULT '',
  duration int NOT NULL DEFAULT 0,
  "order" int NOT NULL DEFAULT 0,
  is_new boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_read_lessons" ON lessons;
CREATE POLICY "anon_read_lessons" ON lessons FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS lesson_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  completed boolean NOT NULL DEFAULT false,
  position int NOT NULL DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE lesson_progress ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_lp" ON lesson_progress;
CREATE POLICY "anon_select_lp" ON lesson_progress FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_lp" ON lesson_progress;
CREATE POLICY "anon_insert_lp" ON lesson_progress FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_lp" ON lesson_progress;
CREATE POLICY "anon_update_lp" ON lesson_progress FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_lp" ON lesson_progress;
CREATE POLICY "anon_delete_lp" ON lesson_progress FOR DELETE TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS quizzes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid REFERENCES lessons(id) ON DELETE CASCADE,
  chapter_id uuid REFERENCES chapters(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  time_limit int NOT NULL DEFAULT 600,
  created_at timestamptz DEFAULT now(),
  CHECK (lesson_id IS NOT NULL OR chapter_id IS NOT NULL)
);
ALTER TABLE quizzes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_read_quizzes" ON quizzes;
CREATE POLICY "anon_read_quizzes" ON quizzes FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'mcq',
  prompt text NOT NULL,
  image_url text NOT NULL DEFAULT '',
  options jsonb NOT NULL DEFAULT '[]',
  answer jsonb NOT NULL DEFAULT '[]',
  explanation text NOT NULL DEFAULT '',
  difficulty text NOT NULL DEFAULT 'medium',
  "order" int NOT NULL DEFAULT 0
);
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_read_questions" ON questions;
CREATE POLICY "anon_read_questions" ON questions FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  score int NOT NULL DEFAULT 0,
  total int NOT NULL DEFAULT 0,
  time_taken int NOT NULL DEFAULT 0,
  answers jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE quiz_attempts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_qa" ON quiz_attempts;
CREATE POLICY "anon_select_qa" ON quiz_attempts FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_qa" ON quiz_attempts;
CREATE POLICY "anon_insert_qa" ON quiz_attempts FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE TABLE IF NOT EXISTS announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_read_ann" ON announcements;
CREATE POLICY "anon_read_ann" ON announcements FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS exam_dates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subject text NOT NULL DEFAULT '',
  exam_date date NOT NULL,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE exam_dates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_read_exams" ON exam_dates;
CREATE POLICY "anon_read_exams" ON exam_dates FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS stats (
  id int PRIMARY KEY DEFAULT 1,
  xp int NOT NULL DEFAULT 0,
  level int NOT NULL DEFAULT 1,
  streak int NOT NULL DEFAULT 0,
  hours_studied numeric NOT NULL DEFAULT 0,
  lessons_completed int NOT NULL DEFAULT 0,
  quizzes_taken int NOT NULL DEFAULT 0,
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT single_row CHECK (id = 1)
);
ALTER TABLE stats ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_stats" ON stats;
CREATE POLICY "anon_select_stats" ON stats FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_update_stats" ON stats;
CREATE POLICY "anon_update_stats" ON stats FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_insert_stats" ON stats;
CREATE POLICY "anon_insert_stats" ON stats FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE TABLE IF NOT EXISTS badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  icon text NOT NULL DEFAULT 'Award',
  threshold int NOT NULL DEFAULT 0,
  metric text NOT NULL DEFAULT 'lessons_completed'
);
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_read_badges" ON badges;
CREATE POLICY "anon_read_badges" ON badges FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS student_badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  badge_id uuid NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
  earned_at timestamptz DEFAULT now()
);
ALTER TABLE student_badges ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_sb" ON student_badges;
CREATE POLICY "anon_select_sb" ON student_badges FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_sb" ON student_badges;
CREATE POLICY "anon_insert_sb" ON student_badges FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE TABLE IF NOT EXISTS leaderboard (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  xp int NOT NULL DEFAULT 0,
  avatar text NOT NULL DEFAULT '',
  is_current_student boolean NOT NULL DEFAULT false
);
ALTER TABLE leaderboard ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_read_lb" ON leaderboard;
CREATE POLICY "anon_read_lb" ON leaderboard FOR SELECT TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_chapters_subject ON chapters(subject_id);
CREATE INDEX IF NOT EXISTS idx_lessons_chapter ON lessons(chapter_id);
CREATE INDEX IF NOT EXISTS idx_questions_quiz ON questions(quiz_id);
CREATE INDEX IF NOT EXISTS idx_lp_lesson ON lesson_progress(lesson_id);
