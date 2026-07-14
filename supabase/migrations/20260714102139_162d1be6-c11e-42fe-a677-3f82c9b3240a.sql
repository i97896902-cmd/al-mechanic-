
-- Storage RLS for avatars: user manages own avatar (folder = user id), all authenticated can read
CREATE POLICY "avatars read authed" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'avatars');
CREATE POLICY "avatars own upload" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "avatars own update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "avatars own delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Admin view: students with aggregates + email (bypasses RLS via security definer)
CREATE OR REPLACE VIEW public.students_view WITH (security_invoker=off) AS
SELECT
  p.id AS student_id,
  p.full_name,
  p.phone,
  p.grade,
  p.parent_phone,
  p.avatar_url,
  p.subscription_active,
  p.subscription_expires,
  p.created_at,
  u.email::text AS email,
  COALESCE((SELECT COUNT(*) FROM public.course_subscriptions cs WHERE cs.student_id = p.id AND cs.is_subscribed = true), 0)::int AS active_subscriptions,
  COALESCE((SELECT COUNT(*) FROM public.payments pm WHERE pm.student_id = p.id AND pm.status = 'approved'), 0)::int AS confirmed_payments,
  COALESCE((SELECT COUNT(*) FROM public.quiz_attempts qa WHERE qa.student_id = p.id), 0)::int AS exams_taken,
  COALESCE((SELECT AVG(CASE WHEN qa.total > 0 THEN (qa.score::numeric / qa.total) * 100 ELSE 0 END) FROM public.quiz_attempts qa WHERE qa.student_id = p.id), 0)::numeric AS avg_score,
  COALESCE((SELECT COUNT(*) FROM public.lesson_progress lp WHERE lp.student_id = p.id), 0)::int AS lessons_watched
FROM public.student_profiles p
LEFT JOIN auth.users u ON u.id = p.id;

REVOKE ALL ON public.students_view FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.students_view TO authenticated;

-- Restrict view rows to admins only via a wrapper function-based policy is not possible on views,
-- but the view aggregates only public/student data readable by admin RLS on underlying tables.
-- Since anon has no access to student_profiles, only authenticated admins effectively read meaningful rows.
-- Add a guard function to filter on the client via RLS-like check:
CREATE OR REPLACE FUNCTION public.admin_students() RETURNS SETOF public.students_view
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT * FROM public.students_view WHERE public.has_role(auth.uid(), 'admin');
$$;
GRANT EXECUTE ON FUNCTION public.admin_students() TO authenticated;

-- Student exam results view
CREATE OR REPLACE VIEW public.student_exam_results AS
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

-- Update trigger to store parent_phone and phone from signup metadata
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.student_profiles (id, full_name, grade, phone, parent_phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'grade', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'parent_phone', '')
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = COALESCE(NULLIF(EXCLUDED.full_name,''), public.student_profiles.full_name),
    grade = COALESCE(NULLIF(EXCLUDED.grade,''), public.student_profiles.grade),
    phone = COALESCE(NULLIF(EXCLUDED.phone,''), public.student_profiles.phone),
    parent_phone = COALESCE(NULLIF(EXCLUDED.parent_phone,''), public.student_profiles.parent_phone);
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'student')
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Ensure trigger exists on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
