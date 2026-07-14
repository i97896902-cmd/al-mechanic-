
CREATE TABLE public.question_bank (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grade text NOT NULL,
  course_id uuid REFERENCES public.courses(id) ON DELETE SET NULL,
  chapter_id uuid REFERENCES public.chapters(id) ON DELETE SET NULL,
  lesson_id uuid REFERENCES public.lessons(id) ON DELETE SET NULL,
  topic text,
  question_text text NOT NULL,
  image_url text,
  option_a text NOT NULL,
  option_b text NOT NULL,
  option_c text,
  option_d text,
  correct_option text NOT NULL CHECK (correct_option IN ('a','b','c','d')),
  explanation text,
  difficulty text NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy','medium','hard')),
  points integer NOT NULL DEFAULT 1,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.question_bank TO authenticated;
GRANT ALL ON public.question_bank TO service_role;

ALTER TABLE public.question_bank ENABLE ROW LEVEL SECURITY;

CREATE POLICY "qbank read published for authenticated"
  ON public.question_bank FOR SELECT TO authenticated
  USING (is_published = true OR public.has_role(auth.uid(),'admin'));

CREATE POLICY "qbank admin manage"
  ON public.question_bank FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TRIGGER trg_question_bank_updated
  BEFORE UPDATE ON public.question_bank
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_qbank_grade ON public.question_bank(grade);
CREATE INDEX idx_qbank_course ON public.question_bank(course_id);
CREATE INDEX idx_qbank_chapter ON public.question_bank(chapter_id);
CREATE INDEX idx_qbank_lesson ON public.question_bank(lesson_id);

CREATE TABLE public.question_bank_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.question_bank(id) ON DELETE CASCADE,
  selected_option text NOT NULL CHECK (selected_option IN ('a','b','c','d')),
  is_correct boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.question_bank_attempts TO authenticated;
GRANT ALL ON public.question_bank_attempts TO service_role;

ALTER TABLE public.question_bank_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "qbank attempts self select"
  ON public.question_bank_attempts FOR SELECT TO authenticated
  USING (student_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE POLICY "qbank attempts self insert"
  ON public.question_bank_attempts FOR INSERT TO authenticated
  WITH CHECK (student_id = auth.uid());

CREATE INDEX idx_qbank_attempts_student ON public.question_bank_attempts(student_id);
CREATE INDEX idx_qbank_attempts_question ON public.question_bank_attempts(question_id);
