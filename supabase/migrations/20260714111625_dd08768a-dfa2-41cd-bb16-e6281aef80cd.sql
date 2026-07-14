
-- 1) Fix function search_path
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $function$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $function$;

-- 2) Revoke EXECUTE on sensitive SECURITY DEFINER functions from anon
REVOKE EXECUTE ON FUNCTION public.admin_list_students() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.award_points(text, integer, uuid, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.redeem_activation_code(text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.student_leaderboard(integer) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.admin_list_students() TO authenticated;
GRANT EXECUTE ON FUNCTION public.award_points(text, integer, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_activation_code(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.student_leaderboard(integer) TO authenticated;

-- 3) Subscription helper (SECURITY DEFINER to avoid recursion on course_subscriptions RLS)
CREATE OR REPLACE FUNCTION public.is_subscribed_to_course(_course_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.course_subscriptions
     WHERE student_id = auth.uid()
       AND course_id = _course_id
       AND is_subscribed = true
  );
$$;
REVOKE EXECUTE ON FUNCTION public.is_subscribed_to_course(uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.is_subscribed_to_course(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.can_access_quiz(_quiz_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(auth.uid(), 'admin')
      OR EXISTS (
        SELECT 1
          FROM public.quizzes q
          LEFT JOIN public.course_lessons cl ON cl.lesson_id = q.lesson_id
          JOIN public.course_subscriptions cs
            ON cs.course_id = COALESCE(q.course_id, cl.course_id)
         WHERE q.id = _quiz_id
           AND cs.student_id = auth.uid()
           AND cs.is_subscribed = true
      );
$$;
REVOKE EXECUTE ON FUNCTION public.can_access_quiz(uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.can_access_quiz(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.can_access_lesson_file(_path text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(auth.uid(), 'admin')
      OR EXISTS (
        SELECT 1
          FROM public.lessons l
          JOIN public.course_lessons cl ON cl.lesson_id = l.id
          JOIN public.course_subscriptions cs ON cs.course_id = cl.course_id
         WHERE cs.student_id = auth.uid()
           AND cs.is_subscribed = true
           AND (
             l.video_file_path = _path
             OR l.attachment_url LIKE '%/' || _path
             OR l.attachment_url LIKE '%' || _path
             OR l.pdf_url LIKE '%' || _path
           )
      );
$$;
REVOKE EXECUTE ON FUNCTION public.can_access_lesson_file(text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.can_access_lesson_file(text) TO authenticated;

-- 4) Restrict "public read" catalog tables to authenticated users only
DROP POLICY IF EXISTS "public read courses" ON public.courses;
CREATE POLICY "authed read courses" ON public.courses FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "public read subjects" ON public.subjects;
CREATE POLICY "authed read subjects" ON public.subjects FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "public read chapters" ON public.chapters;
CREATE POLICY "authed read chapters" ON public.chapters FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "public read course_lessons" ON public.course_lessons;
CREATE POLICY "authed read course_lessons" ON public.course_lessons FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "public read announcements" ON public.announcements;
CREATE POLICY "authed read announcements" ON public.announcements FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "public read exam_dates" ON public.exam_dates;
CREATE POLICY "authed read exam_dates" ON public.exam_dates FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "public read badges" ON public.badges;
CREATE POLICY "authed read badges" ON public.badges FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "public read lessons" ON public.lessons;
CREATE POLICY "authed read lessons" ON public.lessons FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "public read quizzes" ON public.quizzes;
CREATE POLICY "authed read quizzes" ON public.quizzes FOR SELECT TO authenticated USING (true);

-- 5) Payment config: authenticated only (contains business payment identifiers)
DROP POLICY IF EXISTS "public read payment_config" ON public.payment_config;
CREATE POLICY "authed read payment_config" ON public.payment_config FOR SELECT TO authenticated USING (true);

-- 6) Questions: restrict to admin OR subscribers of the related course (protects correct answers)
DROP POLICY IF EXISTS "public read questions" ON public.questions;
CREATE POLICY "subscribers read questions" ON public.questions
  FOR SELECT TO authenticated
  USING (public.can_access_quiz(quiz_id));

-- 7) Subscription codes: only admin can read. Redemption goes through SECURITY DEFINER RPC.
DROP POLICY IF EXISTS "codes read by all authed" ON public.subscription_codes;
DROP POLICY IF EXISTS "codes self redeem" ON public.subscription_codes;

-- 8) Storage: gate lecture-videos and lecture-attachments reads by subscription
DROP POLICY IF EXISTS "lecture-videos read" ON storage.objects;
CREATE POLICY "lecture-videos subscriber read" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'lecture-videos'
    AND public.can_access_lesson_file(name)
  );

DROP POLICY IF EXISTS "lecture-attachments read" ON storage.objects;
CREATE POLICY "lecture-attachments subscriber read" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'lecture-attachments'
    AND public.can_access_lesson_file(name)
  );

-- 9) Tighten payments self insert to require own student_id
DROP POLICY IF EXISTS "payments self insert" ON public.payments;
CREATE POLICY "payments self insert" ON public.payments
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = student_id);

-- 10) Tighten point_transactions self insert
DROP POLICY IF EXISTS "student insert own tx" ON public.point_transactions;
CREATE POLICY "student insert own tx" ON public.point_transactions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = student_id);

-- 11) Tighten student_certificates system insert (only self)
DROP POLICY IF EXISTS "system insert certs" ON public.student_certificates;
CREATE POLICY "self insert certs" ON public.student_certificates
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = student_id);

-- 12) student_profiles: prevent self-insert with mismatched id
DROP POLICY IF EXISTS "profiles self insert" ON public.student_profiles;
CREATE POLICY "profiles self insert" ON public.student_profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);
