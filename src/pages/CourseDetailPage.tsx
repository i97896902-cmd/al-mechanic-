import { useEffect, useState } from 'react';
import { ChevronRight, Play, FileText, ListChecks, Lock, Check, Clock, BookOpen, Sparkles } from 'lucide-react';
import { supabase, type Course, type Lesson } from '../lib/supabase';
import { useStudentAuth } from '../lib/student-auth';
import { formatDuration } from '../lib/utils';
import PaymentModal from '../components/PaymentModal';
import QuestionBankRunner from '../components/QuestionBankRunner';

type Props = {
  courseId: string;
  onBack: () => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenQuiz?: (quizId: string) => void;
};

type LectureRow = Lesson & {
  hasQuiz?: boolean;
  completed?: boolean;
};

const COLOR_GRADIENT: Record<string, string> = {
  blue: 'from-blue-500 to-blue-700',
  emerald: 'from-emerald-500 to-emerald-700',
  accent: 'from-amber-500 to-amber-700',
};

export default function CourseDetailPage({ courseId, onBack, onOpenLesson, onOpenQuiz }: Props) {
  const { student } = useStudentAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [lectures, setLectures] = useState<LectureRow[]>([]);
  const [courseExams, setCourseExams] = useState<any[]>([]);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [payOpen, setPayOpen] = useState(false);

  const load = async () => {
    setLoading(true);

    const { data: courseData } = await supabase.from('courses').select('*').eq('id', courseId).maybeSingle();
    setCourse(courseData as Course | null);

    const { data: clData } = await supabase
      .from('course_lessons')
      .select('lesson_id, "order"')
      .eq('course_id', courseId)
      .order('order', { ascending: true });

    const ids = ((clData as any[]) || []).map((cl) => cl.lesson_id);
    let rows: LectureRow[] = [];
    if (ids.length > 0) {
      const { data: lessonsData } = await supabase.from('lessons').select('*').in('id', ids);
      const orderMap = new Map<string, number>();
      ((clData as any[]) || []).forEach((cl: any) => orderMap.set(cl.lesson_id, cl.order));
      const lessonsMap = new Map<string, Lesson>();
      ((lessonsData as Lesson[]) || []).forEach((l) => lessonsMap.set(l.id, l));
      rows = ids
        .map((id) => lessonsMap.get(id))
        .filter(Boolean)
        .map((l) => ({ ...(l as Lesson) })) as LectureRow[];

      const { data: quizzes } = await supabase.from('quizzes').select('lesson_id').in('lesson_id', ids);
      const quizSet = new Set(((quizzes as any[]) || []).map((q) => q.lesson_id));
      rows = rows.map((r) => ({ ...r, hasQuiz: quizSet.has(r.id) }));

      if (student) {
        const { data: prog } = await supabase.from('lesson_progress').select('lesson_id, completed').eq('student_id', student.id).in('lesson_id', ids);
        const progMap = new Map<string, boolean>();
        ((prog as any[]) || []).forEach((p) => progMap.set(p.lesson_id, !!p.completed));
        rows = rows.map((r) => ({ ...r, completed: progMap.get(r.id) }));
      }
    }
    setLectures(rows);

    // Course-level exams (no lesson) linked to this course
    const { data: cExams } = await supabase
      .from('quizzes')
      .select('*')
      .eq('course_id', courseId)
      .is('lesson_id', null);
    setCourseExams((cExams as any[]) || []);


    if (student) {
      const { data: sub } = await supabase
        .from('course_subscriptions')
        .select('is_subscribed')
        .eq('student_id', student.id)
        .eq('course_id', courseId)
        .eq('is_subscribed', true)
        .maybeSingle();
      setIsSubscribed(!!sub);
    }

    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, student?.id]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="animate-pulse space-y-4">
          <div className="h-40 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          <div className="h-16 bg-slate-200 dark:bg-slate-800 rounded-xl" />
          <div className="h-16 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!course) return null;

  const gradient = COLOR_GRADIENT[course.cover_color] || COLOR_GRADIENT.blue;
  const totalMinutes = Math.round(lectures.reduce((s, l) => s + (l.duration || 0), 0) / 60);
  const completedCount = lectures.filter((l) => l.completed).length;
  const pctDone = lectures.length > 0 ? Math.round((completedCount / lectures.length) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-20 md:pb-6 animate-fade-in">
      <button onClick={onBack} className="mb-4 flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-600 dark:hover:text-brand-400 transition font-semibold">
        <ChevronRight className="w-4 h-4" /> رجوع للكورسات
      </button>

      {/* Course header */}
      <div className={`rounded-2xl bg-gradient-to-br ${gradient} p-6 text-white mb-5 relative overflow-hidden`}>
        {course.thumbnail_url && (
          <img src={course.thumbnail_url} alt="" className="absolute inset-0 w-full h-full object-cover opacity-20" />
        )}
        <div className="relative">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <h1 className="font-display font-bold text-2xl mb-1">{course.title}</h1>
              <p className="text-sm text-white/85 line-clamp-2">{course.description}</p>
            </div>
            {isSubscribed ? (
              <span className="badge bg-white/20 backdrop-blur text-white shrink-0"><Check className="w-3.5 h-3.5" /> مشترك</span>
            ) : (
              <span className="badge bg-white/20 backdrop-blur text-white shrink-0"><Lock className="w-3.5 h-3.5" /> مقفل</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-white/90 mt-3">
            <span className="flex items-center gap-1"><BookOpen className="w-3.5 h-3.5" /> {lectures.length} محاضرة</span>
            <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {totalMinutes} دقيقة</span>
            {isSubscribed && <span className="flex items-center gap-1"><Check className="w-3.5 h-3.5" /> {pctDone}% مكتمل</span>}
          </div>
        </div>
      </div>

      {/* Subscribe CTA if locked */}
      {!isSubscribed && (
        <div className="card p-5 mb-5 flex items-center gap-4 border-amber-200 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20">
          <div className="w-12 h-12 rounded-xl bg-amber-500 flex items-center justify-center shrink-0">
            <Lock className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="font-bold text-sm">اشترك لفتح جميع المحاضرات</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">السعر: {course.price} جنيه</p>
          </div>
          <button onClick={() => setPayOpen(true)} className="btn-primary py-2 px-4 text-sm">
            <Sparkles className="w-4 h-4" /> اشترك الآن
          </button>
        </div>
      )}

      {/* Lectures list */}
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-display font-bold text-lg">المحاضرات</h2>
        <span className="text-xs text-slate-400">{lectures.length} محاضرة</span>
      </div>

      {lectures.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          لا توجد محاضرات متاحة في هذا الكورس بعد.
        </div>
      ) : (
        <div className="space-y-2">
          {lectures.map((l, idx) => {
            const canOpen = isSubscribed;
            return (
              <button
                key={l.id}
                onClick={() => canOpen && onOpenLesson(l.id)}
                disabled={!canOpen}
                className={`w-full card p-4 flex items-center gap-3 text-right transition ${
                  canOpen ? 'card-hover cursor-pointer' : 'opacity-70 cursor-not-allowed'
                }`}
              >
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 font-display font-bold text-sm ${
                  l.completed
                    ? 'bg-emerald-500 text-white'
                    : canOpen
                    ? 'bg-brand-100 dark:bg-brand-950/50 text-brand-600 dark:text-brand-300'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                }`}>
                  {l.completed ? <Check className="w-5 h-5" /> : idx + 1}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate">{l.title}</p>
                  {l.description && <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">{l.description}</p>}
                  <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {(l.video_url || l.video_file_path) && (
                      <span className="flex items-center gap-1"><Play className="w-3 h-3 text-brand-500" /> فيديو</span>
                    )}
                    {l.pdf_url && (
                      <span className="flex items-center gap-1"><FileText className="w-3 h-3 text-rose-500" /> PDF</span>
                    )}
                    {l.hasQuiz && (
                      <span className="flex items-center gap-1"><ListChecks className="w-3 h-3 text-emerald-500" /> امتحان</span>
                    )}
                    {l.duration > 0 && (
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {formatDuration(l.duration)}</span>
                    )}
                  </div>
                </div>

                {canOpen ? (
                  <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Course-level exams */}
      {courseExams.length > 0 && (
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display font-bold text-lg">امتحانات الكورس</h2>
            <span className="text-xs text-slate-400">{courseExams.length} امتحان</span>
          </div>
          <div className="space-y-2">
            {courseExams.map((q) => {
              const canOpen = isSubscribed && !!onOpenQuiz;
              return (
                <button
                  key={q.id}
                  onClick={() => canOpen && onOpenQuiz!(q.id)}
                  disabled={!canOpen}
                  className={`w-full card p-4 flex items-center gap-3 text-right transition ${
                    canOpen ? 'card-hover cursor-pointer' : 'opacity-70 cursor-not-allowed'
                  }`}
                >
                  <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                    <ListChecks className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm truncate">{q.title}</p>
                    <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      {q.time_limit > 0 && <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {q.time_limit} دقيقة</span>}
                      <span>درجة النجاح: {q.passing_score}%</span>
                      {q.is_exam && <span className="badge bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">امتحان رسمي</span>}
                    </div>
                  </div>
                  {canOpen ? <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" /> : <Lock className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {isSubscribed && (
        <div className="mt-6">
          <QuestionBankRunner filters={{ course_id: courseId }} title="بنك أسئلة الكورس" showFilters />
        </div>
      )}

      {payOpen && course && (
        <PaymentModal course={course} onClose={() => setPayOpen(false)} onPaymentSuccess={() => { setPayOpen(false); load(); }} />
      )}
    </div>
  );
}
