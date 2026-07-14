
DROP FUNCTION IF EXISTS public.admin_students();
DROP VIEW IF EXISTS public.students_view;
DROP VIEW IF EXISTS public.student_exam_results;

-- Recreate student_exam_results as security invoker (default), no auth.users exposure
CREATE VIEW public.student_exam_results
WITH (security_invoker=on) AS
SELECT
  qa.id,
  qa.student_id,
  p.full_name,
  p.grade,
  q.title AS quiz_title,
  COALESCE(q.is_exam, false) AS is_exam,
  COALESCE(q.passing_score, 60) AS passing_score,
  qa.score,
  qa.total,
  CASE WHEN qa.total > 0 THEN (qa.score::numeric / qa.total) * 100 ELSE 0 END AS percentage,
  (CASE WHEN qa.total > 0 THEN (qa.score::numeric / qa.total) * 100 ELSE 0 END) >= COALESCE(q.passing_score, 60) AS passed,
  qa.created_at
FROM public.quiz_attempts qa
JOIN public.quizzes q ON q.id = qa.quiz_id
LEFT JOIN public.student_profiles p ON p.id = qa.student_id;

GRANT SELECT ON public.student_exam_results TO authenticated;

-- Admin-only function returning students info incl. email
CREATE OR REPLACE FUNCTION public.admin_list_students()
RETURNS TABLE (
  student_id uuid,
  full_name text,
  phone text,
  grade text,
  parent_phone text,
  avatar_url text,
  subscription_active boolean,
  subscription_expires date,
  created_at timestamptz,
  email text,
  active_subscriptions int,
  confirmed_payments int,
  exams_taken int,
  avg_score numeric,
  lessons_watched int
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  RETURN QUERY
  SELECT
    p.id,
    p.full_name,
    p.phone,
    p.grade,
    p.parent_phone,
    p.avatar_url,
    p.subscription_active,
    p.subscription_expires,
    p.created_at,
    u.email::text,
    COALESCE((SELECT COUNT(*) FROM public.course_subscriptions cs WHERE cs.student_id = p.id AND cs.is_subscribed = true), 0)::int,
    COALESCE((SELECT COUNT(*) FROM public.payments pm WHERE pm.student_id = p.id AND pm.status = 'approved'), 0)::int,
    COALESCE((SELECT COUNT(*) FROM public.quiz_attempts qa WHERE qa.student_id = p.id), 0)::int,
    COALESCE((SELECT AVG(CASE WHEN qa.total > 0 THEN (qa.score::numeric / qa.total) * 100 ELSE 0 END) FROM public.quiz_attempts qa WHERE qa.student_id = p.id), 0)::numeric,
    COALESCE((SELECT COUNT(*) FROM public.lesson_progress lp WHERE lp.student_id = p.id), 0)::int
  FROM public.student_profiles p
  LEFT JOIN auth.users u ON u.id = p.id
  ORDER BY p.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_students() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_students() TO authenticated;
