
-- ============ Roles ============
CREATE TYPE public.app_role AS ENUM ('admin', 'student');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "user_roles self select" ON public.user_roles
FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "user_roles admin all" ON public.user_roles
FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ Student profiles ============
CREATE TABLE public.student_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  grade TEXT NOT NULL DEFAULT '',
  parent_phone TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  subscription_active BOOLEAN NOT NULL DEFAULT false,
  subscription_expires DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_profiles TO authenticated;
GRANT ALL ON public.student_profiles TO service_role;
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles self read" ON public.student_profiles
FOR SELECT TO authenticated USING (auth.uid() = id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "profiles self update" ON public.student_profiles
FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles self insert" ON public.student_profiles
FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles admin all" ON public.student_profiles
FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- auto-create profile + role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.student_profiles (id, full_name, grade)
  VALUES (NEW.id,
          COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
          COALESCE(NEW.raw_user_meta_data->>'grade', ''))
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'student')
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ Content tables (public read) ============
CREATE TABLE public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL, description TEXT DEFAULT '', icon TEXT DEFAULT '',
  color TEXT DEFAULT '', total_lessons INT NOT NULL DEFAULT 0, grade TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE public.chapters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE,
  title TEXT NOT NULL, description TEXT DEFAULT '', "order" INT NOT NULL DEFAULT 0
);
CREATE TABLE public.lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_id UUID REFERENCES public.chapters(id) ON DELETE CASCADE,
  title TEXT NOT NULL, description TEXT DEFAULT '',
  video_url TEXT DEFAULT '', video_source_type TEXT NOT NULL DEFAULT 'url',
  video_file_path TEXT DEFAULT '', pdf_url TEXT DEFAULT '', attachment_url TEXT DEFAULT '',
  summary TEXT DEFAULT '', duration INT NOT NULL DEFAULT 0,
  "order" INT NOT NULL DEFAULT 0, is_new BOOLEAN NOT NULL DEFAULT false
);
CREATE TABLE public.quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID, chapter_id UUID, course_id UUID,
  title TEXT NOT NULL, description TEXT DEFAULT '',
  time_limit INT NOT NULL DEFAULT 0, passing_score INT NOT NULL DEFAULT 60,
  is_exam BOOLEAN NOT NULL DEFAULT false
);
CREATE TABLE public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID REFERENCES public.quizzes(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'mcq', prompt TEXT NOT NULL, image_url TEXT DEFAULT '',
  options JSONB NOT NULL DEFAULT '[]'::jsonb, answer JSONB NOT NULL DEFAULT '[]'::jsonb,
  explanation TEXT DEFAULT '', difficulty TEXT NOT NULL DEFAULT 'medium',
  "order" INT NOT NULL DEFAULT 0, formula TEXT DEFAULT ''
);
CREATE TABLE public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL, body TEXT DEFAULT '',
  pinned BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE public.exam_dates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL, subject TEXT DEFAULT '', exam_date DATE NOT NULL
);
CREATE TABLE public.badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL, description TEXT DEFAULT '', icon TEXT DEFAULT '',
  threshold INT NOT NULL DEFAULT 0, metric TEXT DEFAULT ''
);
CREATE TABLE public.payment_config (
  id INT PRIMARY KEY DEFAULT 1,
  vodafone_number TEXT NOT NULL DEFAULT '',
  instapay_handle TEXT NOT NULL DEFAULT '',
  fawry_merchant_code TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (id = 1)
);
INSERT INTO public.payment_config (id) VALUES (1);

CREATE TABLE public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  title TEXT NOT NULL, description TEXT DEFAULT '',
  price NUMERIC NOT NULL DEFAULT 0,
  cover_color TEXT DEFAULT '', thumbnail_url TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE public.course_lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  "order" INT NOT NULL DEFAULT 0,
  UNIQUE(course_id, lesson_id)
);

GRANT SELECT ON public.subjects, public.chapters, public.lessons, public.quizzes,
  public.questions, public.announcements, public.exam_dates, public.badges,
  public.payment_config, public.courses, public.course_lessons TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subjects, public.chapters, public.lessons,
  public.quizzes, public.questions, public.announcements, public.exam_dates, public.badges,
  public.payment_config, public.courses, public.course_lessons TO authenticated;
GRANT ALL ON public.subjects, public.chapters, public.lessons, public.quizzes,
  public.questions, public.announcements, public.exam_dates, public.badges,
  public.payment_config, public.courses, public.course_lessons TO service_role;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['subjects','chapters','lessons','quizzes','questions',
    'announcements','exam_dates','badges','payment_config','courses','course_lessons']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "public read %I" ON public.%I FOR SELECT USING (true)', t, t);
    EXECUTE format('CREATE POLICY "admin write %I" ON public.%I FOR ALL TO authenticated USING (public.has_role(auth.uid(),''admin'')) WITH CHECK (public.has_role(auth.uid(),''admin''))', t, t);
  END LOOP;
END $$;

-- ============ Payments & subscriptions ============
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  method TEXT NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  reference_number TEXT,
  screenshot_url TEXT,
  sender_phone TEXT,
  transaction_number TEXT,
  admin_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ
);
GRANT SELECT, INSERT, UPDATE ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "payments self insert" ON public.payments
FOR INSERT TO authenticated WITH CHECK (auth.uid() = student_id AND status = 'pending');
CREATE POLICY "payments self select" ON public.payments
FOR SELECT TO authenticated USING (auth.uid() = student_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "payments admin update" ON public.payments
FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.course_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  is_subscribed BOOLEAN NOT NULL DEFAULT false,
  subscribed_at TIMESTAMPTZ,
  expires_at DATE,
  payment_id UUID REFERENCES public.payments(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(student_id, course_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.course_subscriptions TO authenticated;
GRANT ALL ON public.course_subscriptions TO service_role;
ALTER TABLE public.course_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "subs self select" ON public.course_subscriptions
FOR SELECT TO authenticated USING (auth.uid() = student_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "subs admin write" ON public.course_subscriptions
FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- ============ Subscription codes ============
CREATE TABLE public.subscription_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL, grade TEXT DEFAULT '',
  used_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  used_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.subscription_codes TO authenticated;
GRANT ALL ON public.subscription_codes TO service_role;
ALTER TABLE public.subscription_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "codes read by all authed" ON public.subscription_codes
FOR SELECT TO authenticated USING (true);
CREATE POLICY "codes self redeem" ON public.subscription_codes
FOR UPDATE TO authenticated USING (used_by IS NULL AND is_active = true) WITH CHECK (used_by = auth.uid());
CREATE POLICY "codes admin all" ON public.subscription_codes
FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- ============ Per-student progress ============
CREATE TABLE public.lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  completed BOOLEAN NOT NULL DEFAULT false,
  position INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(student_id, lesson_id)
);
CREATE TABLE public.quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  score INT NOT NULL DEFAULT 0, total INT NOT NULL DEFAULT 0,
  time_taken INT NOT NULL DEFAULT 0,
  answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE public.stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  xp INT NOT NULL DEFAULT 0, level INT NOT NULL DEFAULT 1, streak INT NOT NULL DEFAULT 0,
  hours_studied INT NOT NULL DEFAULT 0, lessons_completed INT NOT NULL DEFAULT 0,
  quizzes_taken INT NOT NULL DEFAULT 0
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_progress, public.quiz_attempts, public.stats TO authenticated;
GRANT ALL ON public.lesson_progress, public.quiz_attempts, public.stats TO service_role;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stats ENABLE ROW LEVEL SECURITY;
CREATE POLICY "progress self" ON public.lesson_progress FOR ALL TO authenticated
USING (auth.uid() = student_id OR public.has_role(auth.uid(),'admin'))
WITH CHECK (auth.uid() = student_id);
CREATE POLICY "attempts self" ON public.quiz_attempts FOR ALL TO authenticated
USING (auth.uid() = student_id OR public.has_role(auth.uid(),'admin'))
WITH CHECK (auth.uid() = student_id);
CREATE POLICY "stats self" ON public.stats FOR ALL TO authenticated
USING (auth.uid() = student_id OR public.has_role(auth.uid(),'admin'))
WITH CHECK (auth.uid() = student_id);
