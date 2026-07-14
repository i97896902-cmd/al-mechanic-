import { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Circle, Clock, Loader2, RefreshCw, SkipForward, Sparkles, Target, TrendingUp, Trash2, Plus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStudentAuth } from '../lib/student-auth';

const toast = {
  success: (m: string) => alert(m),
  error: (m: string) => alert(m),
};

type Item = {
  id: string;
  plan_id: string;
  day_offset: number;
  item_type: 'lesson' | 'quiz' | 'review';
  reference_id: string | null;
  course_id: string | null;
  title: string;
  description: string | null;
  duration_minutes: number;
  order_index: number;
  status: 'pending' | 'done' | 'skipped';
};

type Plan = { id: string; week_start: string; daily_minutes: number };

const DAY_NAMES = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

function currentWeekStart() {
  const d = new Date();
  // Saturday = 6 in JS
  const diff = (d.getDay() + 1) % 7; // days since Saturday
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

export default function StudyPlanPage() {
  const { student } = useStudentAuth();
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [dailyMinutes, setDailyMinutes] = useState(60);

  const load = async () => {
    if (!student?.id) return;
    setLoading(true);
    const weekStart = currentWeekStart();
    const { data: p } = await supabase
      .from('study_plans')
      .select('*')
      .eq('student_id', student.id)
      .eq('week_start', weekStart)
      .maybeSingle();
    if (p) {
      setPlan(p);
      setDailyMinutes(p.daily_minutes ?? 60);
      const { data: it } = await supabase
        .from('study_plan_items')
        .select('*')
        .eq('plan_id', p.id)
        .order('day_offset').order('order_index');
      setItems((it as Item[]) ?? []);
    } else {
      setPlan(null);
      setItems([]);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, [student?.id]);

  const generate = async () => {
    if (!student?.id || !student.profile?.grade) {
      toast.error('برجاء تحديد صفك الدراسي من الملف الشخصي أولاً');
      return;
    }
    setGenerating(true);
    try {
      const weekStart = currentWeekStart();

      // 1) subscribed courses in student grade
      const { data: subs } = await supabase
        .from('course_subscriptions')
        .select('course_id, courses(id, title, grade)')
        .eq('student_id', student.id)
        .eq('is_subscribed', true);
      const courses = (subs ?? [])
        .map((s: any) => s.courses)
        .filter((c: any) => c && (!c.grade || c.grade === student.profile?.grade));
      if (courses.length === 0) {
        toast.error('اشترك في كورس على الأقل حتى ننشئ لك خطة');
        setGenerating(false);
        return;
      }
      const courseIds = courses.map((c: any) => c.id);

      // 2) lessons in those courses + progress
      const { data: cls } = await supabase
        .from('course_lessons')
        .select('course_id, lesson_id, order, lessons(id, title, duration)')
        .in('course_id', courseIds)
        .order('order');
      const { data: prog } = await supabase
        .from('lesson_progress')
        .select('lesson_id, completed')
        .eq('student_id', student.id);
      const doneLessons = new Set((prog ?? []).filter((p: any) => p.completed).map((p: any) => p.lesson_id));
      const pendingLessons = (cls ?? [])
        .filter((cl: any) => cl.lessons && !doneLessons.has(cl.lesson_id))
        .map((cl: any) => ({
          course_id: cl.course_id,
          lesson_id: cl.lesson_id,
          title: cl.lessons.title as string,
          minutes: Math.max(10, Math.min(60, Math.round((cl.lessons.duration ?? 0) / 60) || 20)),
        }));

      // 3) quizzes in those courses + attempts
      const { data: qz } = await supabase
        .from('quizzes')
        .select('id, title, course_id, lesson_id, is_exam')
        .or(courseIds.map((id: string) => `course_id.eq.${id}`).join(','));
      const { data: attempts } = await supabase
        .from('quiz_attempts')
        .select('quiz_id, score, total')
        .eq('student_id', student.id);
      const takenGood = new Set(
        (attempts ?? [])
          .filter((a: any) => a.total > 0 && a.score / a.total >= 0.7)
          .map((a: any) => a.quiz_id),
      );
      const weakQuizzes = (attempts ?? [])
        .filter((a: any) => a.total > 0 && a.score / a.total < 0.6)
        .map((a: any) => a.quiz_id);
      const quizzes = (qz ?? []).filter((q: any) => !takenGood.has(q.id));

      // 4) delete previous plan for this week (regenerate)
      await supabase.from('study_plans').delete().eq('student_id', student.id).eq('week_start', weekStart);

      const { data: newPlan, error: pErr } = await supabase
        .from('study_plans')
        .insert({ student_id: student.id, week_start: weekStart, grade: student.profile.grade, daily_minutes: dailyMinutes })
        .select()
        .single();
      if (pErr || !newPlan) throw pErr;

      // 5) distribute items across 7 days by minutes budget
      const days: Array<{ used: number; items: any[] }> = Array.from({ length: 7 }, () => ({ used: 0, items: [] }));
      let d = 0;
      const push = (payload: any) => {
        let attempts = 0;
        while (days[d].used + payload.duration_minutes > dailyMinutes && attempts < 7) {
          d = (d + 1) % 7;
          attempts++;
        }
        days[d].items.push(payload);
        days[d].used += payload.duration_minutes;
        d = (d + 1) % 7;
      };

      pendingLessons.slice(0, 21).forEach((l: any) => push({
        item_type: 'lesson', reference_id: l.lesson_id, course_id: l.course_id,
        title: l.title, duration_minutes: l.minutes,
      }));
      quizzes.slice(0, 10).forEach((q: any) => push({
        item_type: 'quiz', reference_id: q.id, course_id: q.course_id,
        title: (q.is_exam ? 'امتحان: ' : 'اختبار: ') + q.title, duration_minutes: q.is_exam ? 40 : 20,
      }));
      weakQuizzes.slice(0, 5).forEach((qid: string) => {
        const q = (qz ?? []).find((x: any) => x.id === qid);
        if (!q) return;
        push({
          item_type: 'review', reference_id: q.id, course_id: q.course_id,
          title: 'مراجعة: ' + q.title, duration_minutes: 25,
        });
      });

      const rows: any[] = [];
      days.forEach((day, i) => {
        day.items.forEach((it, idx) => rows.push({
          plan_id: newPlan.id, student_id: student.id, day_offset: i, order_index: idx, ...it,
        }));
      });
      if (rows.length > 0) {
        const { error: iErr } = await supabase.from('study_plan_items').insert(rows);
        if (iErr) throw iErr;
      }

      toast.success('تم إنشاء خطة المذاكرة!');
      await load();
    } catch (e: any) {
      console.error(e);
      toast.error('تعذر إنشاء الخطة: ' + (e?.message ?? 'خطأ غير معروف'));
    } finally {
      setGenerating(false);
    }
  };

  const updateItem = async (id: string, patch: Partial<Item>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
    await supabase.from('study_plan_items').update(patch).eq('id', id);
  };

  const removeItem = async (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
    await supabase.from('study_plan_items').delete().eq('id', id);
  };

  const addCustomItem = async (dayOffset: number) => {
    if (!plan || !student?.id) return;
    const title = prompt('عنوان المهمة:');
    if (!title) return;
    const { data, error } = await supabase.from('study_plan_items').insert({
      plan_id: plan.id, student_id: student.id, day_offset: dayOffset,
      item_type: 'review', title, duration_minutes: 20,
      order_index: items.filter((i) => i.day_offset === dayOffset).length,
    }).select().single();
    if (error) return toast.error(error.message);
    setItems((prev) => [...prev, data as Item]);
  };

  const stats = useMemo(() => {
    const total = items.length;
    const done = items.filter((i) => i.status === 'done').length;
    const skipped = items.filter((i) => i.status === 'skipped').length;
    const acted = done + skipped;
    return {
      total, done, skipped,
      completion: total ? Math.round((done * 100) / total) : 0,
      adherence: acted ? Math.round((done * 100) / acted) : 0,
      totalMinutes: items.reduce((s, i) => s + i.duration_minutes, 0),
      doneMinutes: items.filter((i) => i.status === 'done').reduce((s, i) => s + i.duration_minutes, 0),
    };
  }, [items]);

  const byDay = useMemo(() => {
    const map: Record<number, Item[]> = {};
    for (let i = 0; i < 7; i++) map[i] = [];
    items.forEach((it) => { map[it.day_offset]?.push(it); });
    return map;
  }, [items]);

  if (loading) {
    return <div className="flex items-center justify-center py-24"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <Sparkles className="w-7 h-7 text-primary" />
            خطة المذاكرة الذكية
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            جدول أسبوعي مخصص حسب صفك وكورساتك وتقدمك
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm flex items-center gap-2 bg-card border rounded-lg px-3 py-2">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <span className="whitespace-nowrap">دقائق/يوم</span>
            <input
              type="number" min={20} max={240} step={10}
              value={dailyMinutes}
              onChange={(e) => setDailyMinutes(Number(e.target.value) || 60)}
              className="w-16 bg-transparent focus:outline-none"
            />
          </label>
          <button
            onClick={generate}
            disabled={generating}
            className="inline-flex items-center gap-2 rounded-lg bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            {plan ? 'إعادة إنشاء' : 'إنشاء خطة'}
          </button>
        </div>
      </div>

      {!plan ? (
        <div className="bg-card border rounded-xl p-8 text-center">
          <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <h3 className="text-lg font-semibold mb-1">لا توجد خطة لهذا الأسبوع</h3>
          <p className="text-sm text-muted-foreground mb-4">
            اضغط "إنشاء خطة" لتوليد جدول مذاكرة أسبوعي مخصص لك
          </p>
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard icon={Target} label="نسبة الإنجاز" value={`${stats.completion}%`} tone="primary" />
            <StatCard icon={TrendingUp} label="نسبة الالتزام" value={`${stats.adherence}%`} tone="success" />
            <StatCard icon={CheckCircle2} label="مهام مكتملة" value={`${stats.done}/${stats.total}`} tone="info" />
            <StatCard icon={Clock} label="دقائق مذاكرة" value={`${stats.doneMinutes}/${stats.totalMinutes}`} tone="warning" />
          </div>

          {/* Days */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {DAY_NAMES.map((name, i) => {
              const dayItems = byDay[i] ?? [];
              const dayMinutes = dayItems.reduce((s, x) => s + x.duration_minutes, 0);
              const dayDone = dayItems.filter((x) => x.status === 'done').length;
              return (
                <div key={i} className="bg-card border rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold">{name}</h3>
                      <p className="text-xs text-muted-foreground">
                        {dayMinutes} دقيقة • {dayDone}/{dayItems.length}
                      </p>
                    </div>
                    <button
                      onClick={() => addCustomItem(i)}
                      className="text-xs text-primary hover:underline inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" /> إضافة
                    </button>
                  </div>
                  {dayItems.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center py-6">يوم راحة 🌿</p>
                  ) : (
                    <ul className="space-y-2">
                      {dayItems.map((it) => (
                        <li key={it.id} className={`group rounded-lg border p-3 text-sm transition ${
                          it.status === 'done' ? 'bg-green-500/5 border-green-500/30' :
                          it.status === 'skipped' ? 'bg-muted/40 opacity-60' : 'bg-background'
                        }`}>
                          <div className="flex items-start gap-2">
                            <button
                              onClick={() => updateItem(it.id, {
                                status: it.status === 'done' ? 'pending' : 'done',
                              } as any)}
                              className="mt-0.5 shrink-0"
                              title="تحديد كمكتمل"
                            >
                              {it.status === 'done'
                                ? <CheckCircle2 className="w-5 h-5 text-green-500" />
                                : <Circle className="w-5 h-5 text-muted-foreground hover:text-primary" />}
                            </button>
                            <div className="flex-1 min-w-0">
                              <p className={`font-medium ${it.status === 'done' ? 'line-through' : ''}`}>
                                {it.title}
                              </p>
                              <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3" /> {it.duration_minutes} د
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-muted">
                                  {it.item_type === 'lesson' ? 'محاضرة' : it.item_type === 'quiz' ? 'اختبار' : 'مراجعة'}
                                </span>
                              </div>
                            </div>
                            <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition">
                              {it.status !== 'skipped' && (
                                <button
                                  onClick={() => updateItem(it.id, { status: 'skipped' })}
                                  className="text-xs text-muted-foreground hover:text-foreground"
                                  title="تخطي"
                                >
                                  <SkipForward className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                onClick={() => removeItem(it.id)}
                                className="text-xs text-muted-foreground hover:text-red-500"
                                title="حذف"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tone }: { icon: any; label: string; value: string; tone: string }) {
  const colors: Record<string, string> = {
    primary: 'text-primary bg-primary/10',
    success: 'text-green-500 bg-green-500/10',
    info: 'text-blue-500 bg-blue-500/10',
    warning: 'text-amber-500 bg-amber-500/10',
  };
  return (
    <div className="bg-card border rounded-xl p-4">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-2 ${colors[tone]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-xl font-bold mt-1">{value}</p>
    </div>
  );
}
