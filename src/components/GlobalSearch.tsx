import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, BookOpen, Play, Lock, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStudentAuth } from '../lib/student-auth';

type CourseHit = { kind: 'course'; id: string; title: string; description: string; locked: boolean };
type LessonHit = { kind: 'lesson'; id: string; title: string; description: string; course_id: string | null; course_title: string; locked: boolean };
type Hit = CourseHit | LessonHit;

type Props = {
  open: boolean;
  onClose: () => void;
  onOpenCourse: (id: string) => void;
  onOpenLesson: (id: string) => void;
};

export default function GlobalSearch({ open, onClose, onOpenCourse, onOpenLesson }: Props) {
  const { student } = useStudentAuth();
  const grade = student?.profile?.grade || '';
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) { setQ(''); setHits([]); setTimeout(() => inputRef.current?.focus(), 60); }
  }, [open]);

  useEffect(() => {
    const query = q.trim();
    if (!query) { setHits([]); return; }
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        // gather subject ids for the student's grade
        let subjectIds: string[] | null = null;
        if (grade) {
          const { data: subs } = await supabase.from('subjects').select('id').eq('grade', grade);
          subjectIds = ((subs as any[]) || []).map((s) => s.id);
        }
        const like = `%${query}%`;

        // Courses (filter by subject_id if grade set)
        let coursesQ = supabase
          .from('courses')
          .select('id, title, description, subject_id, is_published, is_active')
          .or(`title.ilike.${like},description.ilike.${like}`)
          .limit(10);
        if (subjectIds && subjectIds.length) coursesQ = coursesQ.in('subject_id', subjectIds);
        const { data: courses } = await coursesQ;

        // Lessons: join via chapter->subject to filter by grade
        let lessonsQ = supabase
          .from('lessons')
          .select('id, title, description, chapter:chapters(subject_id)')
          .or(`title.ilike.${like},description.ilike.${like}`)
          .limit(15);
        const { data: lessons } = await lessonsQ;
        const scopedLessons = ((lessons as any[]) || []).filter((l) =>
          !subjectIds || (l.chapter?.subject_id && subjectIds.includes(l.chapter.subject_id)),
        );

        // Subscriptions for lock state
        const { data: subs } = student
          ? await supabase.from('course_subscriptions').select('course_id, is_subscribed').eq('student_id', student.id).eq('is_subscribed', true)
          : { data: [] };
        const subscribedCourses = new Set(((subs as any[]) || []).map((s) => s.course_id));

        // Map lessons to their course via course_lessons
        const lessonIds = scopedLessons.map((l) => l.id);
        let cl: any[] = [];
        if (lessonIds.length) {
          const { data } = await supabase.from('course_lessons').select('lesson_id, course:courses(id,title,is_published)').in('lesson_id', lessonIds);
          cl = (data as any[]) || [];
        }

        const courseHits: CourseHit[] = ((courses as any[]) || []).map((c) => ({
          kind: 'course',
          id: c.id,
          title: c.title,
          description: c.description || '',
          locked: !subscribedCourses.has(c.id),
        }));

        const lessonHits: LessonHit[] = scopedLessons.map((l) => {
          const link = cl.find((x) => x.lesson_id === l.id);
          const courseId = link?.course?.id || null;
          return {
            kind: 'lesson',
            id: l.id,
            title: l.title,
            description: l.description || '',
            course_id: courseId,
            course_title: link?.course?.title || 'درس مجاني',
            locked: !!courseId && !subscribedCourses.has(courseId),
          };
        });

        setHits([...courseHits, ...lessonHits]);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [q, grade, student?.id]);

  // Cmd/Ctrl+K to open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (open && e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const grouped = useMemo(() => ({
    courses: hits.filter((h) => h.kind === 'course') as CourseHit[],
    lessons: hits.filter((h) => h.kind === 'lesson') as LessonHit[],
  }), [hits]);

  if (!open) return null;

  const activate = (h: Hit) => {
    if (h.kind === 'course') { onOpenCourse(h.id); onClose(); }
    else if (h.kind === 'lesson') {
      if (h.locked && h.course_id) { onOpenCourse(h.course_id); onClose(); }
      else { onOpenLesson(h.id); onClose(); }
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center pt-20 px-4 animate-fade-in" onClick={onClose}>
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" />
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-4 h-14 border-b border-slate-200 dark:border-slate-800">
          {loading ? <Loader2 className="w-5 h-5 text-brand-500 animate-spin" /> : <Search className="w-5 h-5 text-slate-400" />}
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث عن كورس أو محاضرة..."
            className="flex-1 bg-transparent outline-none text-sm placeholder:text-slate-400"
          />
          <kbd className="hidden md:inline text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">ESC</kbd>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto">
          {q.trim().length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              ابدأ بالكتابة للبحث في الكورسات والمحاضرات المتاحة لصفك
            </div>
          ) : hits.length === 0 && !loading ? (
            <div className="p-8 text-center text-sm text-slate-400">لا توجد نتائج مطابقة</div>
          ) : (
            <div className="p-2">
              {grouped.courses.length > 0 && (
                <>
                  <div className="text-[10px] font-bold text-slate-400 px-3 pt-2 pb-1">الكورسات</div>
                  {grouped.courses.map((h) => (
                    <SearchRow key={`c-${h.id}`} onClick={() => activate(h)} icon={<BookOpen className="w-4 h-4 text-brand-500" />} title={h.title} subtitle={h.description} locked={h.locked} />
                  ))}
                </>
              )}
              {grouped.lessons.length > 0 && (
                <>
                  <div className="text-[10px] font-bold text-slate-400 px-3 pt-3 pb-1">المحاضرات</div>
                  {grouped.lessons.map((h) => (
                    <SearchRow key={`l-${h.id}`} onClick={() => activate(h)} icon={<Play className="w-4 h-4 text-accent-500" />} title={h.title} subtitle={h.course_title} locked={h.locked} />
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SearchRow({ icon, title, subtitle, locked, onClick }: { icon: React.ReactNode; title: string; subtitle: string; locked: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full text-right p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 flex items-center gap-3 transition">
      <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold truncate">{title}</p>
        {subtitle && <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{subtitle}</p>}
      </div>
      {locked && <Lock className="w-4 h-4 text-amber-500 shrink-0" />}
    </button>
  );
}
