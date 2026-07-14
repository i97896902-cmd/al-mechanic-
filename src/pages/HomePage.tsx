import { useEffect, useState } from 'react';
import {
  Play, Clock, Flame, Award, ChevronLeft, BookOpen, Zap, Sparkles, Atom,
  ShieldCheck, GraduationCap, Rocket, Target, ChevronDown,
  Star, Users, Trophy, Facebook, Music2, Send, Mail,
} from 'lucide-react';
import { supabase, type Subject, type Lesson, type LessonProgress, type Stats } from '../lib/supabase';
import { useStudentAuth } from '../lib/student-auth';
import { formatDuration, levelFromXp } from '../lib/utils';

const FALLBACK_GRADES: Array<Pick<Subject, 'id' | 'title' | 'grade' | 'color' | 'total_lessons'>> = [
  { id: 'g1', title: 'فيزياء الصف الأول الثانوي', grade: 'الصف الأول الثانوي', color: 'blue', total_lessons: 0 },
  { id: 'g2', title: 'فيزياء الصف الثاني الثانوي', grade: 'الصف الثاني الثانوي', color: 'emerald', total_lessons: 0 },
  { id: 'g3', title: 'فيزياء الصف الثالث الثانوي', grade: 'الصف الثالث الثانوي', color: 'amber', total_lessons: 0 },
];

type Props = {
  onOpenLesson: (lessonId: string) => void;
  onNavigateCourses: () => void;
  onNavigate?: (p: 'contact' | 'privacy' | 'terms' | 'profile' | 'performance' | 'settings') => void;
};

type LastLesson = Lesson & { progress?: LessonProgress; subject_title?: string; subject_color?: string };

export default function HomePage({ onOpenLesson, onNavigateCourses, onNavigate }: Props) {
  const { student } = useStudentAuth();
  const studentGrade = student?.profile?.grade || '';
  const [stats, setStats] = useState<Stats | null>(null);
  const [lastLesson, setLastLesson] = useState<LastLesson | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    (async () => {
      try {
        const { data: sess } = await supabase.auth.getSession();
        const uid = sess?.session?.user?.id;
        const [statsRes, lessonsRes, progressRes, subjectsRes] = await Promise.all([
          uid ? supabase.from('stats').select('*').eq('student_id', uid).maybeSingle() : Promise.resolve({ data: null }),
          supabase.from('lessons').select('*, chapter:chapters(subject_id)').order('order', { ascending: true }),
          uid ? supabase.from('lesson_progress').select('*').eq('student_id', uid) : Promise.resolve({ data: [] }),
          supabase.from('subjects').select('*'),
        ]);
        setStats(statsRes.data as Stats);
        const allSubjects = (subjectsRes.data as Subject[]) || [];
        const scopedSubjects = studentGrade ? allSubjects.filter((s) => s.grade === studentGrade) : allSubjects;
        setSubjects(scopedSubjects);
        const scopedIds = new Set(scopedSubjects.map((s) => s.id));
        const lessons = ((lessonsRes.data as any[]) || []).filter((l) => !studentGrade || (l.chapter?.subject_id && scopedIds.has(l.chapter.subject_id)));
        const progress = (progressRes.data as LessonProgress[]) || [];
        const subjectMap = new Map<string, Subject>();
        scopedSubjects.forEach((s) => subjectMap.set(s.id, s));
        const withMeta = lessons.map((l) => {
          const subj = l.chapter?.subject_id ? subjectMap.get(l.chapter.subject_id) : undefined;
          return { ...l, subject_title: subj?.title, subject_color: subj?.color };
        });
        const inProgress = withMeta.find((l) => {
          const p = progress.find((pr) => pr.lesson_id === l.id);
          return p && !p.completed && p.position > 0;
        });
        if (inProgress) {
          setLastLesson({ ...inProgress, progress: progress.find((p) => p.lesson_id === inProgress.id) });
        } else if (withMeta[0]) {
          setLastLesson({ ...withMeta[0] });
        }
      } catch (e) { console.error(e); } finally { setLoading(false); }
    })();
  }, [studentGrade]);

  if (loading) return <HomeSkeleton />;

  const level = stats ? levelFromXp(stats.xp) : null;

  return (
    <div className="pb-20 md:pb-10 animate-fade-in">
      {/* ============ HERO ============ */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[600px] bg-brand-500/20 blur-[120px] rounded-full" />
          <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-accent-500/10 blur-[100px] rounded-full" />
          <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.06]" style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
            backgroundSize: '32px 32px',
          }} />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 md:pt-20 pb-14 md:pb-24">
          <div className="flex flex-col items-center text-center max-w-4xl mx-auto">
            <h1 className="font-display font-bold text-4xl sm:text-5xl md:text-6xl lg:text-7xl leading-[1.1] heading-gradient mb-6 animate-slide-up">
              الفيزياء ببساطة.<br/>
              التفوق بثقة.
            </h1>
            <p className="text-base md:text-lg text-slate-600 dark:text-slate-400 max-w-2xl mb-8 leading-relaxed animate-slide-up" style={{ animationDelay: '80ms' }}>
              منصة الميكانيكي مع مستر أحمد العطار — شرح كامل لمنهج الفيزياء للصفوف الأول والثاني والثالث الثانوي، بمحاضرات مصوّرة وامتحانات تفاعلية وملفات PDF.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 animate-slide-up" style={{ animationDelay: '160ms' }}>
              <button onClick={onNavigateCourses} className="btn-primary px-6 py-3 text-sm">
                <Rocket className="w-4 h-4" /> ابدأ الفيزياء الآن
              </button>
              {lastLesson && (
                <button onClick={() => onOpenLesson(lastLesson.id)} className="btn-outline px-6 py-3 text-sm">
                  <Play className="w-4 h-4 fill-current" /> متابعة آخر محاضرة
                </button>
              )}
            </div>

            {/* social proof */}
            <div className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5"><Users className="w-4 h-4 text-brand-500" /> +5,000 طالب فيزياء</span>
              <span className="divider-dot" />
              <span className="flex items-center gap-1.5"><Star className="w-4 h-4 text-amber-500 fill-amber-500" /> 4.9/5 تقييم</span>
              <span className="divider-dot" />
              <span className="flex items-center gap-1.5"><Trophy className="w-4 h-4 text-emerald-500" /> 3 صفوف ثانوية</span>
            </div>
          </div>
        </div>
      </section>

      {/* ============ BENTO ============ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 md:pb-24">
        <div className="grid grid-cols-6 auto-rows-[minmax(120px,auto)] gap-4">
          {/* Continue learning — big */}
          <div className="col-span-6 md:col-span-4 row-span-2 card p-6 md:p-8 relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-br from-brand-600 via-brand-700 to-ink-900" />
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-brand-400/30 rounded-full blur-3xl group-hover:scale-110 transition-transform duration-700" />
            <div className="relative text-white h-full flex flex-col justify-between min-h-[240px]">
              <div>
                <span className="chip bg-white/10 border-white/10 text-white/90"><Zap className="w-3 h-3" /> متابعة التعلم</span>
                {lastLesson ? (
                  <>
                    <h3 className="font-display font-bold text-2xl md:text-3xl mt-4 mb-2 leading-tight">{lastLesson.title}</h3>
                    <p className="text-sm text-brand-100/80 line-clamp-2 max-w-md">{lastLesson.description}</p>
                  </>
                ) : (
                  <h3 className="font-display font-bold text-2xl md:text-3xl mt-4">ابدأ رحلتك التعليمية اليوم</h3>
                )}
              </div>
              <div className="flex items-end justify-between">
                <div className="flex items-center gap-4 text-xs text-brand-100/80">
                  {lastLesson && <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {formatDuration(lastLesson.duration)}</span>}
                  {lastLesson?.subject_title && <span className="chip bg-white/10 border-white/10 text-white">{lastLesson.subject_title}</span>}
                </div>
                <button
                  onClick={() => lastLesson ? onOpenLesson(lastLesson.id) : onNavigateCourses()}
                  className="inline-flex items-center gap-2 bg-white text-brand-700 rounded-xl px-4 py-2.5 text-sm font-bold hover:shadow-brand-glow transition-all"
                >
                  <Play className="w-4 h-4 fill-current" /> {lastLesson ? 'استكمل الدرس' : 'استكشف الكورسات'}
                </button>
              </div>
              {lastLesson?.progress && lastLesson.progress.position > 0 && (
                <div className="absolute bottom-0 inset-x-0 h-1 bg-white/10">
                  <div className="h-full bg-accent-400" style={{ width: `${(lastLesson.progress.position / lastLesson.duration) * 100}%` }} />
                </div>
              )}
            </div>
          </div>

          {/* Level card */}
          <div className="col-span-3 md:col-span-2 card p-5">
            <div className="flex items-center gap-2 mb-3 text-slate-500 dark:text-slate-400 text-xs font-semibold">
              <Award className="w-4 h-4 text-accent-500" /> المستوى
            </div>
            {level ? (
              <>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="font-display font-bold text-4xl heading-gradient">{level.level}</span>
                  <span className="text-xs text-slate-400">/ {level.level + 1}</span>
                </div>
                <div className="h-2 bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-brand-500 to-accent-500 rounded-full transition-all" style={{ width: `${level.progress}%` }} />
                </div>
                <p className="text-[11px] text-slate-400 mt-2">{stats?.xp.toLocaleString('ar-EG')} XP</p>
              </>
            ) : <p className="text-sm text-slate-400">ابدأ لتكتسب XP</p>}
          </div>

          {/* Streak */}
          <div className="col-span-3 md:col-span-2 card p-5 bg-gradient-to-br from-orange-50 to-white dark:from-orange-950/20 dark:to-transparent">
            <div className="flex items-center gap-2 mb-3 text-orange-600 dark:text-orange-400 text-xs font-semibold">
              <Flame className="w-4 h-4" /> السلسلة
            </div>
            <p className="font-display font-bold text-4xl text-orange-500">{stats?.streak ?? 0}</p>
            <p className="text-xs text-slate-500 mt-1">يوم متتالي</p>
          </div>

          {/* Grade bento (physics only) */}
          {(subjects.length ? subjects : FALLBACK_GRADES).slice(0, 3).map((s, i) => (
            <button
              key={s.id}
              onClick={onNavigateCourses}
              className={`card card-hover p-5 text-right group ${i === 0 ? 'col-span-6 md:col-span-2' : 'col-span-3 md:col-span-2'}`}
            >
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${colorGradient(s.color)} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                <Atom className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-bold text-sm mb-1">{s.grade || s.title}</h3>
              <p className="text-[11px] text-slate-400 font-semibold">فيزياء · {s.total_lessons || 0} درس</p>
            </button>
          ))}
        </div>
      </section>

      {/* ============ FEATURES ============ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 md:pb-24">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="chip mb-4"><Sparkles className="w-3 h-3 text-brand-500" /> لماذا الميكانيكي</span>
          <h2 className="font-display font-bold text-3xl md:text-4xl heading-gradient mb-3">كل ما تحتاجه للتفوق في الفيزياء</h2>
          <p className="text-slate-600 dark:text-slate-400">منصة متخصصة في الفيزياء فقط، بمحتوى مبني حسب المنهج المصري للثانوية العامة.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {FEATURES.map((f, i) => (
            <div key={i} className="card card-hover p-6 group" style={{ animationDelay: `${i * 80}ms` }}>
              <div className={`w-12 h-12 rounded-2xl ${f.bg} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                <f.icon className={`w-6 h-6 ${f.color}`} />
              </div>
              <h3 className="font-display font-bold text-lg mb-2">{f.title}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>


      {/* ============ FAQ ============ */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 pb-16 md:pb-24">
        <div className="text-center mb-10">
          
          <h2 className="font-display font-bold text-3xl md:text-4xl heading-gradient mb-3">إجابات على كل أسئلتك</h2>
        </div>
        <div className="space-y-3">
          {FAQS.map((q, i) => {
            const open = openFaq === i;
            return (
              <div key={i} className={`card overflow-hidden transition-all ${open ? 'shadow-brand-glow border-brand-300 dark:border-brand-500/40' : ''}`}>
                <button
                  onClick={() => setOpenFaq(open ? null : i)}
                  className="w-full flex items-center justify-between p-5 text-right"
                >
                  <span className="font-bold text-sm md:text-base">{q.q}</span>
                  <ChevronDown className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${open ? 'rotate-180 text-brand-500' : ''}`} />
                </button>
                <div className={`grid transition-all duration-300 ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                  <div className="overflow-hidden">
                    <p className="px-5 pb-5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{q.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ============ CTA ============ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 md:pb-24">
        <div className="relative overflow-hidden rounded-3xl p-8 md:p-14 text-center bg-gradient-to-br from-brand-600 via-brand-700 to-ink-900 text-white">
          <div className="absolute -top-20 -left-20 w-80 h-80 bg-accent-500/30 blur-3xl rounded-full animate-float" />
          <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-brand-400/30 blur-3xl rounded-full animate-float" style={{ animationDelay: '2s' }} />
          <div className="relative">
            <h2 className="font-display font-bold text-3xl md:text-5xl mb-4">جاهز تتفوق في الفيزياء؟</h2>
            <p className="text-brand-100/80 max-w-xl mx-auto mb-8">انضم لآلاف طلاب الثانوية واحصل على منهج الفيزياء كامل للصفوف الثلاثة.</p>
            <button onClick={onNavigateCourses} className="inline-flex items-center gap-2 bg-white text-brand-700 rounded-xl px-8 py-3.5 font-bold text-sm hover:shadow-2xl hover:scale-105 transition-all">
              <Rocket className="w-4 h-4" /> استكشف الكورسات <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ============ FOOTER ============ */}
      <footer className="border-t border-slate-200 dark:border-white/5 bg-white/50 dark:bg-ink-900/50 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-10">
            <div className="col-span-2">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-9 h-9 rounded-xl bg-brand-gradient flex items-center justify-center">
                  <GraduationCap className="w-5 h-5 text-white" />
                </div>
                <span className="font-display font-bold text-lg">الميكانيكي</span>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
                منصة الفيزياء الأولى مع مستر أحمد العطار — متخصصة في تدريس منهج الفيزياء لطلاب الصف الأول والثاني والثالث الثانوي.
              </p>
              <div className="flex items-center gap-2 mt-4">
                {[
                  { Ic: Facebook, href: 'https://www.facebook.com/share/17uhFSRFRd/', label: 'Facebook' },
                  { Ic: Music2, href: 'https://vt.tiktok.com/ZSX89Je6B/', label: 'TikTok' },
                ].map(({ Ic, href, label }) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-brand-500 hover:text-white flex items-center justify-center transition-colors">
                    <Ic className="w-4 h-4" />
                  </a>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-bold text-sm mb-3">المنصة</h4>
              <ul className="space-y-2 text-sm text-slate-500 dark:text-slate-400">
                <li><button onClick={onNavigateCourses} className="hover:text-brand-500">الكورسات</button></li>
                <li><button onClick={() => onNavigate?.('performance')} className="hover:text-brand-500">الأداء</button></li>
                <li><button onClick={() => onNavigate?.('profile')} className="hover:text-brand-500">الملف الشخصي</button></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-sm mb-3">تواصل معنا</h4>
              <ul className="space-y-2 text-sm text-slate-500 dark:text-slate-400">
                <li><button onClick={() => onNavigate?.('contact')} className="flex items-center gap-2 hover:text-brand-500"><Mail className="w-4 h-4" /> صفحة التواصل</button></li>
                <li><a href="https://wa.me/201144158508" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-brand-500"><Send className="w-4 h-4" /> واتساب الدعم</a></li>
              </ul>
            </div>
          </div>
          <div className="pt-6 border-t border-slate-200 dark:border-white/5 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <p>© {new Date().getFullYear()} الميكانيكي — منصة مستر أحمد العطار للفيزياء. جميع الحقوق محفوظة.</p>
            <div className="flex items-center gap-4">
              <button onClick={() => onNavigate?.('privacy')} className="hover:text-brand-500">سياسة الخصوصية</button>
              <button onClick={() => onNavigate?.('terms')} className="hover:text-brand-500">الشروط والأحكام</button>
              <a href="https://wh.ms/201144158508" target="_blank" rel="noopener noreferrer" className="hover:text-brand-500 font-medium">
                Developed by Ibrahim Tesla
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

const FEATURES = [
  { icon: Atom, title: 'شرح فيزياء متخصص', desc: 'كل المحاضرات لمنهج الفيزياء للصفوف الأول والثاني والثالث الثانوي، شرح متدرج ومبسّط.', color: 'text-brand-500', bg: 'bg-brand-500/10' },
  { icon: Play, title: 'محاضرات فيديو HD', desc: 'مشغل متقدم يدعم تغيير السرعة وحفظ آخر لحظة توقفت عندها في كل درس تلقائياً.', color: 'text-sky-500', bg: 'bg-sky-500/10' },
  { icon: Target, title: 'مسائل وامتحانات', desc: 'اختبارات تفاعلية على كل باب فيزياء مع تصحيح فوري وشرح لطرق حل المسائل.', color: 'text-accent-500', bg: 'bg-accent-500/10' },
  { icon: BookOpen, title: 'ملخصات ومذكرات PDF', desc: 'قوانين الفيزياء، ملخصات الأبواب، ومراجعات نهائية جاهزة للتحميل والطباعة.', color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  { icon: Zap, title: 'تتبع التقدم في الفيزياء', desc: 'إحصائيات دقيقة، سلسلة أيام، ونظام XP يحفزك على إتمام كل باب بانتظام.', color: 'text-orange-500', bg: 'bg-orange-500/10' },
  { icon: ShieldCheck, title: 'اشتراك آمن وموثّق', desc: 'دفع يدوي عبر فودافون كاش وإنستا باي وفوري مع مراجعة الأدمن لكل طلب.', color: 'text-purple-500', bg: 'bg-purple-500/10' },
];


const FAQS = [
  { q: 'كيف يمكنني الاشتراك في كورس؟', a: 'اختر الكورس، اضغط "اشترك الآن"، ثم اختر وسيلة الدفع (فودافون كاش / إنستا باي / فوري)، حوّل المبلغ وارفع صورة الإيصال. سيراجع الأدمن الطلب ويُفعّل الكورس بعد الموافقة.' },
  { q: 'هل يمكنني تجربة المنصة قبل الدفع؟', a: 'نعم، بعد إنشاء حسابك يمكنك تصفح كل الكورسات، ومشاهدة الدروس المجانية، واستخدام معظم مميزات المنصة. المحتوى المدفوع فقط يظل مقفلاً حتى الاشتراك.' },
  { q: 'كم يستغرق تفعيل الكورس بعد الدفع؟', a: 'عادةً ما يتم مراجعة طلبات الدفع خلال ساعات قليلة. بمجرد موافقة الأدمن يتم فتح الكورس فوراً في حسابك.' },
  { q: 'هل يمكنني مشاهدة الدروس من الموبايل؟', a: 'بالتأكيد! المنصة مصمّمة لتعمل بسلاسة على الموبايل والتابلت والكمبيوتر، مع مشغل فيديو محسّن لجميع الشاشات.' },
  { q: 'ماذا لو واجهت مشكلة تقنية؟', a: 'فريق الدعم متاح للرد على استفساراتك عبر البريد الإلكتروني والواتساب. سنرد عليك في أسرع وقت ممكن.' },
];

function HomeSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8 animate-fade-in">
      <div className="flex flex-col items-center gap-4 py-12">
        <div className="skeleton h-6 w-40 rounded-full" />
        <div className="skeleton h-14 w-3/4 max-w-2xl" />
        <div className="skeleton h-5 w-1/2 max-w-xl" />
        <div className="skeleton h-11 w-56 mt-2" />
      </div>
      <div className="grid grid-cols-6 gap-4">
        <div className="col-span-6 md:col-span-4 skeleton h-64" />
        <div className="col-span-3 md:col-span-2 skeleton h-32" />
        <div className="col-span-3 md:col-span-2 skeleton h-32" />
        {[...Array(3)].map((_, i) => <div key={i} className="col-span-2 skeleton h-32" />)}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[...Array(3)].map((_, i) => <div key={i} className="skeleton h-48" />)}
      </div>
    </div>
  );
}

function colorGradient(color?: string): string {
  const map: Record<string, string> = {
    blue: 'from-brand-500 to-brand-700',
    green: 'from-emerald-500 to-emerald-700',
    emerald: 'from-teal-500 to-emerald-700',
    amber: 'from-amber-500 to-orange-600',
  };
  return map[color || 'blue'] || map.blue;
}
