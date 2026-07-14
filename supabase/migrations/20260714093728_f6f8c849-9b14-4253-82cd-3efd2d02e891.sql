
-- Storage RLS for payment-screenshots (private bucket, path: <student_id>/...)
CREATE POLICY "students upload own screenshots" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'payment-screenshots' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "students read own screenshots" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'payment-screenshots' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.has_role(auth.uid(), 'admin')));

CREATE POLICY "admin manage screenshots" ON storage.objects
FOR ALL TO authenticated
USING (bucket_id = 'payment-screenshots' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'payment-screenshots' AND public.has_role(auth.uid(), 'admin'));

-- Tighten SECURITY DEFINER functions: revoke public execute
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
