/*
# Refactor content management: courses, videos, exams

## Summary
Refactors the content management architecture into three distinct sections:
1. Courses — adds thumbnail image support and publication toggle
2. Videos/Lectures — adds dual upload support (URL link OR direct file upload to storage)
3. Exams/Quizzes — links quizzes directly to courses (not just lessons/chapters)

## New Columns

### courses table
- `thumbnail_url` (text) — URL to course thumbnail image (stored in Supabase Storage 'course-thumbnails' bucket)
- `is_published` (boolean, default false) — publication status toggle, separate from is_active

### lessons table
- `video_source_type` (text, default 'url') — 'url' for external links (Drive/YouTube/Vimeo/MP4) or 'upload' for direct file upload
- `video_file_path` (text) — storage path in 'lecture-videos' bucket when source_type is 'upload'
- `attachment_url` (text) — URL for accompanying files (PDFs, worksheets, notes) stored in 'lecture-attachments' bucket

### quizzes table
- `course_id` (uuid, nullable) — direct link to a course, allowing exams at the course level (not just lesson/chapter level)

## Storage Buckets
- `course-thumbnails` — public bucket for course thumbnail images
- `lecture-videos` — public bucket for large video file uploads (up to 1GB)
- `lecture-attachments` — public bucket for PDFs, worksheets, notes

## Security
- All new columns added with ALTER TABLE ... ADD COLUMN IF NOT EXISTS (idempotent)
- Storage buckets created with INSERT ... ON CONFLICT (idempotent)
- No RLS policy changes needed (existing policies cover new columns automatically)
- Existing data is preserved — all new columns are nullable or have defaults

## Important Notes
1. The `is_published` column is separate from `is_active` — `is_active` controls whether the course appears in the system, `is_published` controls whether students can see/enroll in it
2. `video_source_type` defaults to 'url' so existing lessons with video_url continue to work unchanged
3. `course_id` on quizzes is nullable so existing quizzes linked to lessons/chapters continue to work
4. Storage buckets are public so students can stream videos and view thumbnails without authentication
*/

-- Add thumbnail_url and is_published to courses
ALTER TABLE courses ADD COLUMN IF NOT EXISTS thumbnail_url text DEFAULT '';
ALTER TABLE courses ADD COLUMN IF NOT EXISTS is_published boolean DEFAULT false;

-- Add video upload support to lessons
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS video_source_type text DEFAULT 'url';
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS video_file_path text DEFAULT '';
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS attachment_url text DEFAULT '';

-- Add course_id to quizzes for course-level exams
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS course_id uuid REFERENCES courses(id) ON DELETE SET NULL;

-- Create storage buckets (idempotent)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'course-thumbnails', 'course-thumbnails', true, 5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
) ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES (
  'lecture-videos', 'lecture-videos', true, 1073741824
) ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'lecture-attachments', 'lecture-attachments', true, 104857600,
  ARRAY['application/pdf', 'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain', 'image/jpeg', 'image/png']
) ON CONFLICT (id) DO NOTHING;

-- Storage policies for course-thumbnails (public read, authenticated write)
DROP POLICY IF EXISTS "ct_read" ON storage.objects;
CREATE POLICY "ct_read" ON storage.objects FOR SELECT
  TO anon, authenticated USING (bucket_id = 'course-thumbnails');

DROP POLICY IF EXISTS "ct_write" ON storage.objects;
CREATE POLICY "ct_write" ON storage.objects FOR INSERT
  TO authenticated WITH CHECK (bucket_id = 'course-thumbnails');

DROP POLICY IF EXISTS "ct_update" ON storage.objects;
CREATE POLICY "ct_update" ON storage.objects FOR UPDATE
  TO authenticated USING (bucket_id = 'course-thumbnails');

-- Storage policies for lecture-videos (public read, authenticated write)
DROP POLICY IF EXISTS "lv_read" ON storage.objects;
CREATE POLICY "lv_read" ON storage.objects FOR SELECT
  TO anon, authenticated USING (bucket_id = 'lecture-videos');

DROP POLICY IF EXISTS "lv_write" ON storage.objects;
CREATE POLICY "lv_write" ON storage.objects FOR INSERT
  TO authenticated WITH CHECK (bucket_id = 'lecture-videos');

DROP POLICY IF EXISTS "lv_update" ON storage.objects;
CREATE POLICY "lv_update" ON storage.objects FOR UPDATE
  TO authenticated USING (bucket_id = 'lecture-videos');

DROP POLICY IF EXISTS "lv_delete" ON storage.objects;
CREATE POLICY "lv_delete" ON storage.objects FOR DELETE
  TO authenticated USING (bucket_id = 'lecture-videos');

-- Storage policies for lecture-attachments (public read, authenticated write)
DROP POLICY IF EXISTS "la_read" ON storage.objects;
CREATE POLICY "la_read" ON storage.objects FOR SELECT
  TO anon, authenticated USING (bucket_id = 'lecture-attachments');

DROP POLICY IF EXISTS "la_write" ON storage.objects;
CREATE POLICY "la_write" ON storage.objects FOR INSERT
  TO authenticated WITH CHECK (bucket_id = 'lecture-attachments');

DROP POLICY IF EXISTS "la_update" ON storage.objects;
CREATE POLICY "la_update" ON storage.objects FOR UPDATE
  TO authenticated USING (bucket_id = 'lecture-attachments');

DROP POLICY IF EXISTS "la_delete" ON storage.objects;
CREATE POLICY "la_delete" ON storage.objects FOR DELETE
  TO authenticated USING (bucket_id = 'lecture-attachments');

-- Index for course-level quiz lookups
CREATE INDEX IF NOT EXISTS idx_quizzes_course_id ON quizzes(course_id) WHERE course_id IS NOT NULL;
