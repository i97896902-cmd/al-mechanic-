
-- =========================================================
-- 1) NOTIFICATIONS
-- =========================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  reference_id uuid,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notifications_student_idx ON public.notifications(student_id, created_at DESC);

GRANT SELECT, UPDATE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "student reads own notifications" ON public.notifications
  FOR SELECT TO authenticated USING (student_id = auth.uid());
CREATE POLICY "student updates own notifications" ON public.notifications
  FOR UPDATE TO authenticated USING (student_id = auth.uid()) WITH CHECK (student_id = auth.uid());
CREATE POLICY "admin reads all notifications" ON public.notifications
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- =========================================================
-- 2) CONTACT MESSAGES
-- =========================================================
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  subject text,
  message text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT INSERT ON public.contact_messages TO authenticated, anon;
GRANT SELECT, UPDATE, DELETE ON public.contact_messages TO authenticated;
GRANT ALL ON public.contact_messages TO service_role;

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anyone can send contact message" ON public.contact_messages
  FOR INSERT TO authenticated, anon WITH CHECK (true);
CREATE POLICY "admin manages contact messages" ON public.contact_messages
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- =========================================================
-- 3) LESSON PROGRESS: last position + duration
-- =========================================================
ALTER TABLE public.lesson_progress
  ADD COLUMN IF NOT EXISTS last_position_seconds integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS duration_seconds integer NOT NULL DEFAULT 0;

-- =========================================================
-- 4) FUNCTIONS
-- =========================================================

-- Course progress % for the caller
CREATE OR REPLACE FUNCTION public.course_progress(_course_id uuid)
RETURNS TABLE(total_lessons int, completed_lessons int, percent int)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  WITH lessons_in_course AS (
    SELECT cl.lesson_id FROM public.course_lessons cl WHERE cl.course_id = _course_id
  ),
  totals AS (
    SELECT COUNT(*)::int AS total FROM lessons_in_course
  ),
  done AS (
    SELECT COUNT(*)::int AS done
      FROM public.lesson_progress lp
     WHERE lp.student_id = auth.uid()
       AND lp.completed = true
       AND lp.lesson_id IN (SELECT lesson_id FROM lessons_in_course)
  )
  SELECT
    (SELECT total FROM totals),
    (SELECT done FROM done),
    CASE WHEN (SELECT total FROM totals) = 0 THEN 0
         ELSE ((SELECT done FROM done)*100 / (SELECT total FROM totals))
    END;
$$;

-- Admin dashboard stats
CREATE OR REPLACE FUNCTION public.admin_dashboard_stats()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  result jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  SELECT jsonb_build_object(
    'total_students', (SELECT COUNT(*) FROM public.student_profiles),
    'total_courses', (SELECT COUNT(*) FROM public.courses),
    'active_subscriptions', (SELECT COUNT(*) FROM public.course_subscriptions WHERE is_subscribed = true),
    'pending_payments', (SELECT COUNT(*) FROM public.payments WHERE status = 'pending'),
    'total_revenue', (SELECT COALESCE(SUM(amount),0) FROM public.payments WHERE status IN ('approved','confirmed')),
    'month_revenue', (SELECT COALESCE(SUM(amount),0) FROM public.payments WHERE status IN ('approved','confirmed') AND created_at >= date_trunc('month', now())),
    'total_lessons', (SELECT COUNT(*) FROM public.lessons),
    'total_exams', (SELECT COUNT(*) FROM public.quizzes WHERE COALESCE(is_exam,false) = true),
    'top_courses_by_subscribers', (
      SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb) FROM (
        SELECT c.id, c.title, COUNT(cs.id)::int AS subscribers
        FROM public.courses c
        LEFT JOIN public.course_subscriptions cs ON cs.course_id = c.id AND cs.is_subscribed = true
        GROUP BY c.id, c.title
        ORDER BY subscribers DESC
        LIMIT 5
      ) t
    ),
    'top_courses_by_views', (
      SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb) FROM (
        SELECT c.id, c.title, COUNT(lp.id)::int AS views
        FROM public.courses c
        JOIN public.course_lessons cl ON cl.course_id = c.id
        LEFT JOIN public.lesson_progress lp ON lp.lesson_id = cl.lesson_id
        GROUP BY c.id, c.title
        ORDER BY views DESC
        LIMIT 5
      ) t
    ),
    'signups_last_7_days', (
      SELECT COALESCE(jsonb_agg(row_to_json(t) ORDER BY t.day), '[]'::jsonb) FROM (
        SELECT to_char(d::date, 'YYYY-MM-DD') AS day,
               (SELECT COUNT(*) FROM public.student_profiles p WHERE p.created_at::date = d::date)::int AS count
        FROM generate_series(now()::date - interval '6 day', now()::date, interval '1 day') d
      ) t
    ),
    'revenue_last_7_days', (
      SELECT COALESCE(jsonb_agg(row_to_json(t) ORDER BY t.day), '[]'::jsonb) FROM (
        SELECT to_char(d::date, 'YYYY-MM-DD') AS day,
               (SELECT COALESCE(SUM(amount),0) FROM public.payments p
                 WHERE p.status IN ('approved','confirmed') AND p.created_at::date = d::date)::numeric AS revenue
        FROM generate_series(now()::date - interval '6 day', now()::date, interval '1 day') d
      ) t
    )
  ) INTO result;

  RETURN result;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_dashboard_stats() FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_dashboard_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION public.course_progress(uuid) TO authenticated;

-- Mark all notifications read
CREATE OR REPLACE FUNCTION public.mark_all_notifications_read()
RETURNS int
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE cnt int;
BEGIN
  UPDATE public.notifications SET is_read = true
   WHERE student_id = auth.uid() AND is_read = false;
  GET DIAGNOSTICS cnt = ROW_COUNT;
  RETURN cnt;
END;
$$;
GRANT EXECUTE ON FUNCTION public.mark_all_notifications_read() TO authenticated;

-- =========================================================
-- 5) TRIGGERS: auto notifications
-- =========================================================

-- Payment status change -> notify student
CREATE OR REPLACE FUNCTION public.notify_payment_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  ctitle text;
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    SELECT title INTO ctitle FROM public.courses WHERE id = NEW.course_id;
    IF NEW.status IN ('approved','confirmed') THEN
      INSERT INTO public.notifications(student_id, type, title, body, reference_id)
      VALUES (NEW.student_id, 'payment_approved',
              'تم تفعيل اشتراكك 🎉',
              'تمت الموافقة على دفعتك للكورس: ' || COALESCE(ctitle,''),
              NEW.course_id);
    ELSIF NEW.status = 'rejected' THEN
      INSERT INTO public.notifications(student_id, type, title, body, reference_id)
      VALUES (NEW.student_id, 'payment_rejected',
              'تم رفض طلب الاشتراك',
              'تم رفض دفعتك للكورس: ' || COALESCE(ctitle,'') ||
                CASE WHEN NEW.admin_note IS NOT NULL AND NEW.admin_note <> '' THEN ' — ' || NEW.admin_note ELSE '' END,
              NEW.course_id);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_notify_payment_status ON public.payments;
CREATE TRIGGER trg_notify_payment_status
AFTER UPDATE OF status ON public.payments
FOR EACH ROW EXECUTE FUNCTION public.notify_payment_status();

-- New lesson -> notify subscribers of every course containing it (added via course_lessons)
CREATE OR REPLACE FUNCTION public.notify_new_course_lesson()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  ctitle text;
  ltitle text;
BEGIN
  SELECT title INTO ctitle FROM public.courses WHERE id = NEW.course_id;
  SELECT title INTO ltitle FROM public.lessons WHERE id = NEW.lesson_id;
  INSERT INTO public.notifications(student_id, type, title, body, reference_id)
  SELECT cs.student_id, 'new_lesson',
         'محاضرة جديدة متاحة 🎬',
         'تمت إضافة "' || COALESCE(ltitle,'محاضرة جديدة') || '" إلى كورس ' || COALESCE(ctitle,''),
         NEW.lesson_id
    FROM public.course_subscriptions cs
   WHERE cs.course_id = NEW.course_id AND cs.is_subscribed = true;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_notify_new_course_lesson ON public.course_lessons;
CREATE TRIGGER trg_notify_new_course_lesson
AFTER INSERT ON public.course_lessons
FOR EACH ROW EXECUTE FUNCTION public.notify_new_course_lesson();

-- New quiz/exam -> notify subscribers
CREATE OR REPLACE FUNCTION public.notify_new_quiz()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  target_course uuid;
  ctitle text;
BEGIN
  target_course := NEW.course_id;
  IF target_course IS NULL AND NEW.lesson_id IS NOT NULL THEN
    SELECT course_id INTO target_course FROM public.course_lessons WHERE lesson_id = NEW.lesson_id LIMIT 1;
  END IF;
  IF target_course IS NULL THEN RETURN NEW; END IF;

  SELECT title INTO ctitle FROM public.courses WHERE id = target_course;

  INSERT INTO public.notifications(student_id, type, title, body, reference_id)
  SELECT cs.student_id,
         CASE WHEN COALESCE(NEW.is_exam,false) THEN 'new_exam' ELSE 'new_quiz' END,
         CASE WHEN COALESCE(NEW.is_exam,false) THEN 'امتحان جديد 📝' ELSE 'اختبار جديد 📋' END,
         'تمت إضافة "' || COALESCE(NEW.title,'') || '" في كورس ' || COALESCE(ctitle,''),
         NEW.id
    FROM public.course_subscriptions cs
   WHERE cs.course_id = target_course AND cs.is_subscribed = true;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_notify_new_quiz ON public.quizzes;
CREATE TRIGGER trg_notify_new_quiz
AFTER INSERT ON public.quizzes
FOR EACH ROW EXECUTE FUNCTION public.notify_new_quiz();

-- Certificate earned -> notify
CREATE OR REPLACE FUNCTION public.notify_certificate_earned()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  ctitle text;
BEGIN
  SELECT title INTO ctitle FROM public.certificates WHERE id = NEW.certificate_id;
  INSERT INTO public.notifications(student_id, type, title, body, reference_id)
  VALUES (NEW.student_id, 'certificate_earned',
          'مبروك! حصلت على شهادة جديدة 🏆',
          'شهادة: ' || COALESCE(ctitle,''),
          NEW.certificate_id);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_notify_certificate_earned ON public.student_certificates;
CREATE TRIGGER trg_notify_certificate_earned
AFTER INSERT ON public.student_certificates
FOR EACH ROW EXECUTE FUNCTION public.notify_certificate_earned();
