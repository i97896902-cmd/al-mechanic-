/*
# Courses, Payments, Course Subscriptions, Exam enhancements
*/

-- 1. Payment Config (singleton, no deps)
CREATE TABLE IF NOT EXISTS payment_config (
  id int PRIMARY KEY DEFAULT 1,
  vodafone_number text NOT NULL DEFAULT '01000000000',
  instapay_handle text NOT NULL DEFAULT 'elattar@instapay',
  fawry_merchant_code text NOT NULL DEFAULT 'MEKANYKY',
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT singleton CHECK (id = 1)
);
INSERT INTO payment_config (id) VALUES (1) ON CONFLICT DO NOTHING;
ALTER TABLE payment_config ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pc_select" ON payment_config;
CREATE POLICY "pc_select" ON payment_config FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "pc_update" ON payment_config;
CREATE POLICY "pc_update" ON payment_config FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- 2. Courses (depends on subjects)
CREATE TABLE IF NOT EXISTS courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid REFERENCES subjects(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  price numeric(10,2) NOT NULL DEFAULT 0,
  cover_color text NOT NULL DEFAULT 'blue',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "courses_select" ON courses;
CREATE POLICY "courses_select" ON courses FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "courses_insert" ON courses;
CREATE POLICY "courses_insert" ON courses FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "courses_update" ON courses;
CREATE POLICY "courses_update" ON courses FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "courses_delete" ON courses;
CREATE POLICY "courses_delete" ON courses FOR DELETE TO authenticated USING (true);

-- 3. Payments (depends on courses + auth.users)
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  course_id uuid REFERENCES courses(id) ON DELETE CASCADE NOT NULL,
  method text NOT NULL DEFAULT 'vodafone',
  amount numeric(10,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  reference_number text,
  screenshot_url text,
  admin_note text,
  created_at timestamptz DEFAULT now(),
  reviewed_at timestamptz
);
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pay_select" ON payments;
CREATE POLICY "pay_select" ON payments FOR SELECT TO authenticated USING (auth.uid() = student_id);
DROP POLICY IF EXISTS "pay_insert" ON payments;
CREATE POLICY "pay_insert" ON payments FOR INSERT TO authenticated WITH CHECK (auth.uid() = student_id);
DROP POLICY IF EXISTS "pay_update" ON payments;
CREATE POLICY "pay_update" ON payments FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- 4. Course-Lessons join (depends on courses + lessons)
CREATE TABLE IF NOT EXISTS course_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid REFERENCES courses(id) ON DELETE CASCADE,
  lesson_id uuid REFERENCES lessons(id) ON DELETE CASCADE,
  "order" int NOT NULL DEFAULT 0
);
ALTER TABLE course_lessons ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "cl_select" ON course_lessons;
CREATE POLICY "cl_select" ON course_lessons FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "cl_insert" ON course_lessons;
CREATE POLICY "cl_insert" ON course_lessons FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "cl_update" ON course_lessons;
CREATE POLICY "cl_update" ON course_lessons FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "cl_delete" ON course_lessons;
CREATE POLICY "cl_delete" ON course_lessons FOR DELETE TO authenticated USING (true);

-- 5. Course Subscriptions (depends on payments + courses + auth.users)
CREATE TABLE IF NOT EXISTS course_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  course_id uuid REFERENCES courses(id) ON DELETE CASCADE NOT NULL,
  is_subscribed boolean NOT NULL DEFAULT false,
  subscribed_at timestamptz,
  expires_at date,
  payment_id uuid REFERENCES payments(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(student_id, course_id)
);
ALTER TABLE course_subscriptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "cs_select" ON course_subscriptions;
CREATE POLICY "cs_select" ON course_subscriptions FOR SELECT TO authenticated USING (auth.uid() = student_id);
DROP POLICY IF EXISTS "cs_insert" ON course_subscriptions;
CREATE POLICY "cs_insert" ON course_subscriptions FOR INSERT TO authenticated WITH CHECK (auth.uid() = student_id);
DROP POLICY IF EXISTS "cs_update" ON course_subscriptions;
CREATE POLICY "cs_update" ON course_subscriptions FOR UPDATE TO authenticated USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);

-- 6. Question enhancements
ALTER TABLE questions ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE questions ADD COLUMN IF NOT EXISTS formula text;

-- 7. Quiz enhancements
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS passing_score int DEFAULT 50;
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS is_exam boolean DEFAULT false;

-- 8. Storage bucket for payment screenshots
INSERT INTO storage.buckets (id, name, public) VALUES ('payment-screenshots', 'payment-screenshots', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "ps_select" ON storage.objects;
CREATE POLICY "ps_select" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'payment-screenshots');
DROP POLICY IF EXISTS "ps_insert" ON storage.objects;
CREATE POLICY "ps_insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'payment-screenshots');
DROP POLICY IF EXISTS "ps_update" ON storage.objects;
CREATE POLICY "ps_update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'payment-screenshots');

-- 9. Seed courses and link lessons
DO $$
DECLARE
  g1 uuid; g2 uuid; g3 uuid;
  c1 uuid; c2 uuid; c3 uuid;
  ch1 uuid; ch2 uuid; ch3 uuid;
  l1 uuid; l2 uuid; l3 uuid; l4 uuid; l5 uuid; l6 uuid; l7 uuid;
BEGIN
  SELECT id INTO g1 FROM subjects WHERE grade = 'الصف الأول الثانوي';
  SELECT id INTO g2 FROM subjects WHERE grade = 'الصف الثاني الثانوي';
  SELECT id INTO g3 FROM subjects WHERE grade = 'الصف الثالث الثانوي';

  INSERT INTO courses (id, subject_id, title, description, price, cover_color) VALUES
    (gen_random_uuid(), g1, 'كورس الفصل الأول: الحركة', 'شرح كامل لفصل الحركة مع حل المسائل', 150, 'blue'),
    (gen_random_uuid(), g1, 'كورس الفصل الثاني: القوة', 'شرح قوانين نيوتن وتطبيقاتها', 150, 'emerald'),
    (gen_random_uuid(), g1, 'كورس مراجعة الفصل الثالث: الطاقة', 'مراجعة شاملة للطاقة وتحولاتها', 100, 'accent'),
    (gen_random_uuid(), g2, 'كورس الفصل الأول: الكهرباء الساكنة', 'شرح الشحنة وقانون كولوم', 150, 'blue'),
    (gen_random_uuid(), g2, 'كورس الفصل الثاني: التيار الكهربي', 'شرح قانون أوم وتطبيقاته', 150, 'emerald'),
    (gen_random_uuid(), g2, 'كورس مراجعة الفصل الثالث: المغناطيسية', 'مراجعة المجال المغناطيسي', 100, 'accent'),
    (gen_random_uuid(), g3, 'كورس الفصل الأول: الحركة الدائرية', 'شرح الحركة الدائرية والقوة الطاردة المركزية', 200, 'blue'),
    (gen_random_uuid(), g3, 'كورس الفصل الثاني: الحركة التوافقية', 'شرح الزمن الدوري والبندول البسيط', 200, 'emerald'),
    (gen_random_uuid(), g3, 'كورس مراجعة الفيزياء النهائية', 'مراجعة شاملة لمنهج الفيزياء كاملاً', 250, 'accent')
  ON CONFLICT DO NOTHING;

  SELECT id INTO ch1 FROM chapters WHERE subject_id = g1 AND "order" = 1;
  SELECT id INTO ch2 FROM chapters WHERE subject_id = g1 AND "order" = 2;
  SELECT id INTO ch3 FROM chapters WHERE subject_id = g1 AND "order" = 3;
  SELECT id INTO l1 FROM lessons WHERE chapter_id = ch1 AND "order" = 1;
  SELECT id INTO l2 FROM lessons WHERE chapter_id = ch1 AND "order" = 2;
  SELECT id INTO l3 FROM lessons WHERE chapter_id = ch1 AND "order" = 3;
  SELECT id INTO l4 FROM lessons WHERE chapter_id = ch2 AND "order" = 1;
  SELECT id INTO l5 FROM lessons WHERE chapter_id = ch2 AND "order" = 2;
  SELECT id INTO l6 FROM lessons WHERE chapter_id = ch3 AND "order" = 1;
  SELECT id INTO l7 FROM lessons WHERE chapter_id = ch3 AND "order" = 2;

  SELECT id INTO c1 FROM courses WHERE subject_id = g1 AND title LIKE '%الفصل الأول%';
  INSERT INTO course_lessons (course_id, lesson_id, "order") VALUES (c1, l1, 1), (c1, l2, 2), (c1, l3, 3) ON CONFLICT DO NOTHING;

  SELECT id INTO c2 FROM courses WHERE subject_id = g1 AND title LIKE '%الفصل الثاني%';
  INSERT INTO course_lessons (course_id, lesson_id, "order") VALUES (c2, l4, 1), (c2, l5, 2) ON CONFLICT DO NOTHING;

  SELECT id INTO c3 FROM courses WHERE subject_id = g1 AND title LIKE '%الفصل الثالث%';
  INSERT INTO course_lessons (course_id, lesson_id, "order") VALUES (c3, l6, 1), (c3, l7, 2) ON CONFLICT DO NOTHING;

  UPDATE quizzes SET is_exam = true, passing_score = 60 WHERE title LIKE 'اختبار%';
  UPDATE questions SET formula = 'ق = k × q1 × q2 / r²' WHERE prompt LIKE '%قوة كولوم%' OR prompt LIKE '%شحنتان%';
  UPDATE questions SET formula = 'ع = ف / ز' WHERE prompt LIKE '%وحدة قياس السرعة%';
  UPDATE questions SET formula = 'جـ = ت × م' WHERE prompt LIKE '%قانون أوم%' OR prompt LIKE '%التيار والجهد%';
END $$;

CREATE INDEX IF NOT EXISTS idx_courses_subject ON courses(subject_id);
CREATE INDEX IF NOT EXISTS idx_cl_course ON course_lessons(course_id);
CREATE INDEX IF NOT EXISTS idx_cs_student ON course_subscriptions(student_id);
CREATE INDEX IF NOT EXISTS idx_pay_student ON payments(student_id);
CREATE INDEX IF NOT EXISTS idx_pay_status ON payments(status);
