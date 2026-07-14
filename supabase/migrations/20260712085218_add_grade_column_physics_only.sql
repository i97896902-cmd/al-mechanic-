/*
# Add grade column to subjects and update for physics-only platform

1. Changes
- Add `grade` text column to `subjects` table (e.g. 'الصف الأول الثانوي', 'الصف الثاني الثانوي', 'الصف الثالث الثانوي')
- Update existing physics subject to grade 3
- Add physics subjects for grades 1 and 2
- Update leaderboard to be physics-only themed

2. Security
- No policy changes (existing anon,authenticated policies still apply)
*/

ALTER TABLE subjects ADD COLUMN IF NOT EXISTS grade text NOT NULL DEFAULT 'الصف الثالث الثانوي';

-- Update existing physics subject
UPDATE subjects SET
  title = 'فيزياء الصف الثالث الثانوي',
  description = 'المنهج الكامل لفيزياء الصف الثالث الثانوي مع شرح مستر أحمد العطار',
  grade = 'الصف الثالث الثانوي',
  icon = 'Atom',
  color = 'blue'
WHERE title = 'الفيزياء';

-- Add physics for grade 1 and 2
INSERT INTO subjects (title, description, icon, color, total_lessons, grade) VALUES
('فيزياء الصف الأول الثانوي', 'المنهج الكامل لفيزياء الصف الأول الثانوي مع شرح مستر أحمد العطار', 'Atom', 'blue', 16, 'الصف الأول الثانوي'),
('فيزياء الصف الثاني الثانوي', 'المنهج الكامل لفيزياء الصف الثاني الثانوي مع شرح مستر أحمد العطار', 'Atom', 'blue', 20, 'الصف الثاني الثانوي')
ON CONFLICT DO NOTHING;

-- Update leaderboard names to be physics students
UPDATE leaderboard SET name = 'أحمد العطار' WHERE name = 'أنت' AND is_current_student = true;
