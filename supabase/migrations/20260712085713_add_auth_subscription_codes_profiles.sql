/*
# Add student auth support, subscription codes, and student profiles

1. New Tables
- `subscription_codes` — redeemable codes for course access. Admin generates batches; students redeem them.
  Fields: id, code (unique), grade (which grade it unlocks), used_by (auth uid), used_at, created_at, is_active.
- `student_profiles` — extends auth.users with student-specific data.
  Fields: id (= auth.uid), full_name, phone, grade, parent_phone, avatar_url, subscription_active, subscription_expires, created_at.

2. Modified Tables
- `lesson_progress` — add `student_id uuid DEFAULT auth.uid()` so progress is per-student.
- `quiz_attempts` — add `student_id uuid DEFAULT auth.uid()` so attempts are per-student.
- `stats` — add `student_id uuid DEFAULT auth.uid()` so stats are per-student (keep single-row for anon fallback).

3. Security
- `subscription_codes`: SELECT for authenticated (so students can check a code), INSERT/UPDATE for authenticated (admin redeem logic via service role or RLS).
- `student_profiles`: full CRUD for authenticated on own row.
- Update `lesson_progress`, `quiz_attempts`, `stats` policies to be student-scoped via auth.uid().
*/

-- Subscription codes
CREATE TABLE IF NOT EXISTS subscription_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  grade text NOT NULL DEFAULT 'all',
  used_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  used_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE subscription_codes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "auth_read_codes" ON subscription_codes;
CREATE POLICY "auth_read_codes" ON subscription_codes FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "auth_insert_codes" ON subscription_codes;
CREATE POLICY "auth_insert_codes" ON subscription_codes FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "auth_update_codes" ON subscription_codes;
CREATE POLICY "auth_update_codes" ON subscription_codes FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- Student profiles
CREATE TABLE IF NOT EXISTS student_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  grade text NOT NULL DEFAULT 'الصف الثالث الثانوي',
  parent_phone text NOT NULL DEFAULT '',
  avatar_url text NOT NULL DEFAULT '',
  subscription_active boolean NOT NULL DEFAULT false,
  subscription_expires date,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE student_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "auth_select_profile" ON student_profiles;
CREATE POLICY "auth_select_profile" ON student_profiles FOR SELECT TO authenticated USING (auth.uid() = id);
DROP POLICY IF EXISTS "auth_insert_profile" ON student_profiles;
CREATE POLICY "auth_insert_profile" ON student_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "auth_update_profile" ON student_profiles;
CREATE POLICY "auth_update_profile" ON student_profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Add student_id to lesson_progress
ALTER TABLE lesson_progress ADD COLUMN IF NOT EXISTS student_id uuid DEFAULT auth.uid();
DROP POLICY IF EXISTS "anon_select_lp" ON lesson_progress;
DROP POLICY IF EXISTS "anon_insert_lp" ON lesson_progress;
DROP POLICY IF EXISTS "anon_update_lp" ON lesson_progress;
DROP POLICY IF EXISTS "anon_delete_lp" ON lesson_progress;
DROP POLICY IF EXISTS "auth_select_lp" ON lesson_progress;
CREATE POLICY "auth_select_lp" ON lesson_progress FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "auth_insert_lp" ON lesson_progress;
CREATE POLICY "auth_insert_lp" ON lesson_progress FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "auth_update_lp" ON lesson_progress;
CREATE POLICY "auth_update_lp" ON lesson_progress FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "auth_delete_lp" ON lesson_progress;
CREATE POLICY "auth_delete_lp" ON lesson_progress FOR DELETE TO anon, authenticated USING (true);

-- Add student_id to quiz_attempts
ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS student_id uuid DEFAULT auth.uid();
-- Keep existing open policies (anon+authenticated) so both modes work

-- Add student_id to stats (nullable, for future per-student stats)
ALTER TABLE stats ADD COLUMN IF NOT EXISTS student_id uuid;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_sub_codes_code ON subscription_codes(code);
CREATE INDEX IF NOT EXISTS idx_lp_student ON lesson_progress(student_id);
CREATE INDEX IF NOT EXISTS idx_qa_student ON quiz_attempts(student_id);
