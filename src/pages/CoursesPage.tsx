import { useEffect, useState } from 'react';
import { Atom, Lock, Check, Play, BookOpen, ChevronLeft, Sparkles, Clock } from 'lucide-react';
import { supabase, type Subject, type Course, type Lesson } from '../lib/supabase';
import { useStudentAuth } from '../lib/student-auth';
import PaymentModal from '../components/PaymentModal';

type Props = {
  onOpenCourse: (courseId: string) => void;
};

const COLOR_MAP: Record<string, { bg: string; text: string; gradient: string }> = {
  blue: { bg: 'bg-blue-100 dark:bg-blue-950/40', text: 'text-blue-600 dark:text-blue-400', gradient: 'from-blue-500 to-blue-700' },
  emerald: { bg: 'bg-emerald-100 dark:bg-emerald-950/40', text: 'text-emerald-600 dark:text-emerald-400', gradient: 'from-emerald-500 to-emerald-700' },
  accent: { bg: 'bg-amber-100 dark:bg-amber-950/40', text: 'text-amber-600 dark:text-amber-400', gradient: 'from-amber-500 to-amber-700' },
};

export default function CoursesPage({ onOpenCourse }: Props) {
  const { student } = useStudentAuth();
  const studentGrade = student?.profile?.grade || '';
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseLessons, setCourseLessons] = useState<Record<string, Lesson[]>>({});
  const [subscriptions, setSubscriptions] = useState<Record<string, boolean>>({});
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [payCourse, setPayCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      let subjQ = supabase.from('subjects').select('*').order('grade', { ascending: true });
      if (studentGrade) subjQ = subjQ.eq('grade', studentGrade);
      const { data: subjData } = await subjQ;
      const scopedSubjects = (subjData as Subject[]) || [];
      const scopedIds = scopedSubjects.map((s) => s.id);
      let courseData: Course[] = [];
      if (scopedIds.length) {
        const { data } = await supabase.from('courses').select('*').eq('is_active', true).eq('is_published', true).in('subject_id', scopedIds).order('created_at', { ascending: true });
        courseData = (data as Course[]) || [];
      }
      setSubjects(scopedSubjects);
      setCourses(courseData);
      // auto-select single subject
      if (scopedSubjects.length === 1) setSelectedSubject(scopedSubjects[0].id);

      // Load lessons for each course
      const clMap: Record<string, Lesson[]> = {};
      for (const c of courseData) {
        const { data: clData } = await supabase
          .from('course_lessons')
          .select('lesson_id, "order"')
          .eq('course_id', c.id)
          .order('order', { ascending: true });
        const lessonIds = (clData || []).map((cl: any) => cl.lesson_id);
        if (lessonIds.length > 0) {
          const { data: lessonsData } = await supabase.from('lessons').select('*').in('id', lessonIds);
          clMap[c.id] = (lessonsData as Lesson[]) || [];
        }
      }
      setCourseLessons(clMap);

      // Load subscriptions
      if (student) {
        const { data: subData } = await supabase.from('course_subscriptions').select('*').eq('student_id', student.id).eq('is_subscribed', true);
        const subMap: Record<string, boolean> = {};
        (subData || []).forEach((s: any) => { subMap[s.course_id] = s.is_subscribed; });
        setSubscriptions(subMap);
      }

      setLoading(false);
    })();
  }, [student, studentGrade]);

  const handlePaymentSuccess = async () => {
    if (student && payCourse) {
      const { data: subData } = await supabase.from('course_subscriptions').select('*').eq('student_id', student.id).eq('is_subscribed', true);
      const subMap: Record<string, boolean> = {};
      (subData || []).forEach((s: any) => { subMap[s.course_id] = s.is_subscribed; });
      setSubscriptions(subMap);
    }
    setPayCourse(null);
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1,2,3].map((i) => <div key={i} className="h-48 bg-slate-200 dark:bg-slate-800 rounded-2xl" />)}
          </div>
        </div>
      </div>
    );
  }

  // Subject selection view
  if (!selectedSubject) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-20 md:pb-6 animate-fade-in">
        <div className="mb-6">
          <h1 className="font-display font-bold text-2xl mb-1">كورسات الفيزياء</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">اختر صفك الدراسي لعرض الكورسات المتاحة</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((s) => {
            const subjectCourses = courses.filter((c) => c.subject_id === s.id);
            return (
              <button key={s.id} onClick={() => setSelectedSubject(s.id)}
                className="card card-hover p-5 text-right group">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                  <Atom className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-display font-bold text-lg mb-1">{s.grade}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">{s.description}</p>
                <div className="flex items-center gap-2 text-xs">
                  <span className="badge bg-brand-100 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300">{subjectCourses.length} كورسات</span>
                  <span className="badge bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">{s.total_lessons} درس</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Course list view for selected subject
  const subject = subjects.find((s) => s.id === selectedSubject);
  const subjectCourses = courses.filter((c) => c.subject_id === selectedSubject);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-20 md:pb-6 animate-fade-in">
      <button onClick={() => setSelectedSubject(null)} className="mb-4 flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-600 dark:hover:text-brand-400 transition font-semibold">
        <ChevronLeft className="w-4 h-4" />
        كل الصفوف
      </button>

      <div className="rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 p-6 text-white mb-6">
        <h1 className="font-display font-bold text-2xl mb-1">{subject?.grade}</h1>
        <p className="text-sm text-white/80">{subject?.description}</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {subjectCourses.map((course) => {
          const lessons = courseLessons[course.id] || [];
          const isSubscribed = subscriptions[course.id];
          const colors = COLOR_MAP[course.cover_color] || COLOR_MAP.blue;
          return (
            <div key={course.id} className="card overflow-hidden group">
              {/* Cover */}
              <div className={`h-24 bg-gradient-to-br ${colors.gradient} relative flex items-center justify-center overflow-hidden`}>
                {course.thumbnail_url ? (
                  <img src={course.thumbnail_url} alt={course.title} className="w-full h-full object-cover" />
                ) : (
                  <BookOpen className="w-10 h-10 text-white/30" />
                )}
                {isSubscribed && (
                  <div className="absolute top-2 right-2 badge bg-white/20 text-white backdrop-blur-sm">
                    <Check className="w-3 h-3" /> مشترك
                  </div>
                )}
              </div>

              <div className="p-4">
                <h3 className="font-display font-bold text-base mb-1">{course.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-3">{course.description}</p>

                <div className="flex items-center gap-3 text-xs text-slate-400 mb-3">
                  <span className="flex items-center gap-1"><Play className="w-3.5 h-3.5" /> {lessons.length} درس</span>
                  <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {Math.round(lessons.reduce((sum, l) => sum + l.duration, 0) / 60)} دقيقة</span>
                </div>

                {/* Price */}
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <span className="font-display font-bold text-lg">{course.price}</span>
                    <span className="text-xs text-slate-400"> جنيه</span>
                  </div>
                  {isSubscribed ? (
                    <span className="badge bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                      <Check className="w-3.5 h-3.5" /> مفعّل
                    </span>
                  ) : (
                    <span className="badge bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
                      <Lock className="w-3.5 h-3.5" /> مقفل
                    </span>
                  )}
                </div>

                {/* Action button */}
                {isSubscribed ? (
                  <button onClick={() => onOpenCourse(course.id)}
                    className="btn-primary w-full py-2.5 text-sm">
                    <Play className="w-4 h-4" /> ادخل الكورس
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => onOpenCourse(course.id)} className="py-2.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5">
                      <BookOpen className="w-4 h-4" /> استعراض
                    </button>
                    <button onClick={() => {
                      if (!student) {
                        alert('سجل دخولك أولاً كطالب للاشتراك في الكورس');
                        return;
                      }
                      setPayCourse(course);
                    }} className="btn-primary py-2.5 text-sm">
                      <Sparkles className="w-4 h-4" /> اشترك
                    </button>
                  </div>
                )}

                {/* Lesson preview list */}
                {lessons.length > 0 && (
                  <div className="mt-3 space-y-1">
                    {lessons.slice(0, 3).map((l, i) => (
                      <div key={l.id} className="flex items-center gap-2 p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 text-xs">
                        {isSubscribed ? (
                          <Play className="w-3 h-3 text-brand-500 shrink-0" />
                        ) : (
                          <Lock className="w-3 h-3 text-slate-300 shrink-0" />
                        )}
                        <span className="flex-1 truncate">{i + 1}. {l.title}</span>
                      </div>
                    ))}
                    {lessons.length > 3 && <p className="text-[10px] text-slate-400 text-center">+{lessons.length - 3} دروس أخرى</p>}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {payCourse && (
        <PaymentModal course={payCourse} onClose={() => setPayCourse(null)} onPaymentSuccess={handlePaymentSuccess} />
      )}
    </div>
  );
}
