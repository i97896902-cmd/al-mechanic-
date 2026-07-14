
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_new_course_lesson() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_certificate_earned() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_payment_status() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_new_quiz() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_plan_on_quiz_attempt() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_plan_on_lesson_progress() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.award_points(text, integer, uuid, text) FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.mark_all_notifications_read() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.study_plan_stats(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.course_progress(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_dashboard_stats() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_subscribed_to_course(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.can_access_quiz(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.can_access_lesson_file(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.student_leaderboard(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.redeem_activation_code(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_list_students() FROM PUBLIC, anon;

DROP POLICY IF EXISTS "anyone can insert error logs" ON public.error_logs;
CREATE POLICY "insert error logs limited"
  ON public.error_logs FOR INSERT
  WITH CHECK (
    (auth.uid() IS NOT NULL AND user_id = auth.uid())
    OR (auth.uid() IS NULL AND user_id IS NULL)
  );

DROP POLICY IF EXISTS "anyone can send contact message" ON public.contact_messages;
CREATE POLICY "send contact message with basic validation"
  ON public.contact_messages FOR INSERT
  WITH CHECK (
    length(coalesce(name, '')) BETWEEN 1 AND 100
    AND length(coalesce(email, '')) BETWEEN 3 AND 255
    AND length(coalesce(message, '')) BETWEEN 1 AND 2000
  );
