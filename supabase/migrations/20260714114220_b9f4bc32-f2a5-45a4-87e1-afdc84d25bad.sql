
-- Study Plans
CREATE TABLE public.study_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  week_start date NOT NULL,
  grade text,
  daily_minutes int NOT NULL DEFAULT 60,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, week_start)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_plans TO authenticated;
GRANT ALL ON public.study_plans TO service_role;
ALTER TABLE public.study_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own plans" ON public.study_plans FOR ALL
  USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);
CREATE POLICY "admin read plans" ON public.study_plans FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER trg_study_plans_updated BEFORE UPDATE ON public.study_plans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Plan Items
CREATE TABLE public.study_plan_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.study_plans(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  day_offset int NOT NULL CHECK (day_offset BETWEEN 0 AND 6),
  item_type text NOT NULL CHECK (item_type IN ('lesson','quiz','review')),
  reference_id uuid,
  course_id uuid,
  title text NOT NULL,
  description text,
  duration_minutes int NOT NULL DEFAULT 20,
  order_index int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','done','skipped')),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_plan_items_plan ON public.study_plan_items(plan_id, day_offset, order_index);
CREATE INDEX idx_plan_items_student_ref ON public.study_plan_items(student_id, item_type, reference_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_plan_items TO authenticated;
GRANT ALL ON public.study_plan_items TO service_role;
ALTER TABLE public.study_plan_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own items" ON public.study_plan_items FOR ALL
  USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);
CREATE TRIGGER trg_study_plan_items_updated BEFORE UPDATE ON public.study_plan_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-mark items done when lesson completed
CREATE OR REPLACE FUNCTION public.sync_plan_on_lesson_progress()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.completed = true THEN
    UPDATE public.study_plan_items
       SET status = 'done', completed_at = COALESCE(completed_at, now())
     WHERE student_id = NEW.student_id
       AND item_type = 'lesson'
       AND reference_id = NEW.lesson_id
       AND status <> 'done';
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_sync_plan_lesson ON public.lesson_progress;
CREATE TRIGGER trg_sync_plan_lesson AFTER INSERT OR UPDATE ON public.lesson_progress
  FOR EACH ROW EXECUTE FUNCTION public.sync_plan_on_lesson_progress();

-- Auto-mark items done when quiz attempted
CREATE OR REPLACE FUNCTION public.sync_plan_on_quiz_attempt()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.study_plan_items
     SET status = 'done', completed_at = COALESCE(completed_at, now())
   WHERE student_id = NEW.student_id
     AND item_type = 'quiz'
     AND reference_id = NEW.quiz_id
     AND status <> 'done';
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_sync_plan_quiz ON public.quiz_attempts;
CREATE TRIGGER trg_sync_plan_quiz AFTER INSERT ON public.quiz_attempts
  FOR EACH ROW EXECUTE FUNCTION public.sync_plan_on_quiz_attempt();

-- Stats RPC
CREATE OR REPLACE FUNCTION public.study_plan_stats(_plan_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'total', COUNT(*)::int,
    'done', COUNT(*) FILTER (WHERE status='done')::int,
    'skipped', COUNT(*) FILTER (WHERE status='skipped')::int,
    'pending', COUNT(*) FILTER (WHERE status='pending')::int,
    'completion_percent', CASE WHEN COUNT(*)=0 THEN 0
        ELSE (COUNT(*) FILTER (WHERE status='done')*100 / COUNT(*))::int END,
    'adherence_percent', CASE WHEN COUNT(*) FILTER (WHERE status <> 'pending')=0 THEN 0
        ELSE (COUNT(*) FILTER (WHERE status='done')*100
              / COUNT(*) FILTER (WHERE status <> 'pending'))::int END
  )
  FROM public.study_plan_items
  WHERE plan_id = _plan_id
    AND student_id = auth.uid();
$$;
