
CREATE POLICY "lecture-videos admin write" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'lecture-videos' AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (bucket_id = 'lecture-videos' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "lecture-videos read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'lecture-videos');
CREATE POLICY "lecture-attachments admin write" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'lecture-attachments' AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (bucket_id = 'lecture-attachments' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "lecture-attachments read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'lecture-attachments');
