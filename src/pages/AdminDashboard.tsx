import { useEffect, useState } from 'react';
import { Atom, Users, BookOpen, FileText, TrendingUp, LogOut, Send, BarChart3, Award, ArrowRight, Clock, Ticket, Copy, Check, Trash2, CreditCard, Settings as SettingsIcon, Eye, Phone, Smartphone, Store, Video, FileQuestion } from 'lucide-react';
import { supabase, type Subject, type Lesson, type QuizAttempt, type Announcement, type SubscriptionCode, type PaymentConfig, type StudentAnalytics, type StudentExamResult } from '../lib/supabase';
import { useAdminAuth } from '../lib/admin-auth';
import CoursesTab from '../components/admin/CoursesTab';
import VideosTab from '../components/admin/VideosTab';
import ExamsTab from '../components/admin/ExamsTab';
import QuestionBankTab from '../components/admin/QuestionBankTab';

type Props = {
  onBack: () => void;
};

type Tab = 'overview' | 'courses' | 'videos' | 'exams' | 'qbank' | 'announce' | 'codes' | 'payments' | 'students' | 'certificates' | 'settings';

export default function AdminDashboard({ onBack }: Props) {
  const { user, signOut } = useAdminAuth();
  const [tab, setTab] = useState<Tab>('overview');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [, setChapters] = useState<{ id: string; title: string; subject_id: string }[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [, setCodes] = useState<SubscriptionCode[]>([]);
  const [studentCount, setStudentCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const loadAll = async () => {
    const [subjRes, chapRes, lessonRes, attRes, annRes, lbRes, codeRes] = await Promise.all([
      supabase.from('subjects').select('*').order('grade', { ascending: true }),
      supabase.from('chapters').select('id, title, subject_id').order('order', { ascending: true }),
      supabase.from('lessons').select('*'),
      supabase.from('quiz_attempts').select('*').order('created_at', { ascending: false }).limit(10),
      supabase.from('announcements').select('*').order('created_at', { ascending: false }),
      supabase.from('leaderboard').select('*'),
      supabase.from('subscription_codes').select('*').order('created_at', { ascending: false }).limit(20),
    ]);
    setStudentCount((lbRes.data as any[])?.length || 0);
    setSubjects((subjRes.data as Subject[]) || []);
    setChapters((chapRes.data as any[]) || []);
    setLessons((lessonRes.data as Lesson[]) || []);
    setAttempts((attRes.data as QuizAttempt[]) || []);
    setAnnouncements((annRes.data as Announcement[]) || []);
    setStudentCount((lbRes.data as any[])?.length || 0);
    setCodes((codeRes.data as SubscriptionCode[]) || []);
  };

  useEffect(() => {
    (async () => {
      try { await loadAll(); } catch (e) { console.error(e); } finally { setLoading(false); }
    })();
  }, []);

  const handleSignOut = async () => { await signOut(); onBack(); };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse w-8 h-8 rounded-full bg-brand-500" />
      </div>
    );
  }

  const avgScore = attempts.length > 0
    ? Math.round((attempts.reduce((sum, a) => sum + (a.score / a.total) * 100, 0) / attempts.length))
    : 0;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-950/80 backdrop-blur-lg border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-lg">
              <Atom className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display font-bold text-sm sm:text-base leading-tight truncate">لوحة الإدارة</h1>
              <p className="text-[10px] text-slate-500 leading-tight truncate">{user?.fullName || 'مستر أحمد العطار'}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button onClick={onBack} className="btn-ghost px-2.5 py-2 text-xs sm:text-sm" title="عرض المنصة">
              <ArrowRight className="w-4 h-4" /> <span className="hidden sm:inline">عرض المنصة</span>
            </button>
            <button onClick={handleSignOut} className="btn-ghost px-2.5 py-2 text-xs sm:text-sm text-red-600 dark:text-red-400" title="خروج">
              <LogOut className="w-4 h-4" /> <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>

      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 animate-fade-in">
        {/* Quick action buttons */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {([
            { id: 'courses' as Tab, label: 'الكورسات', icon: BookOpen },
            { id: 'videos' as Tab, label: 'الفيديوهات', icon: Video },
            { id: 'exams' as Tab, label: 'الامتحانات', icon: FileQuestion },
            { id: 'payments' as Tab, label: 'المدفوعات', icon: CreditCard },
            { id: 'codes' as Tab, label: 'أكواد الاشتراك', icon: Ticket },
            { id: 'announce' as Tab, label: 'الإعلانات', icon: Send },
          ]).map((q) => {
            const Icon = q.icon;
            return (
              <button key={q.id} onClick={() => setTab(q.id)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-300 transition whitespace-nowrap shrink-0">
                <Icon className="w-4 h-4 text-brand-500" />
                <span className="text-sm font-semibold">{q.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto">
          {([
            { id: 'overview', label: 'نظرة عامة', icon: BarChart3 },
            { id: 'courses', label: 'الكورسات', icon: BookOpen },
            { id: 'videos', label: 'الفيديوهات', icon: Video },
            { id: 'exams', label: 'الامتحانات', icon: FileQuestion },
            { id: 'qbank', label: 'بنك الأسئلة', icon: FileQuestion },
            { id: 'announce', label: 'الإعلانات', icon: Send },
            { id: 'codes', label: 'أكواد الاشتراك', icon: Ticket },
            { id: 'payments', label: 'المدفوعات', icon: CreditCard },
            { id: 'students', label: 'الطلاب', icon: Users },
            { id: 'certificates', label: 'الشهادات', icon: Award },
            { id: 'settings', label: 'الإعدادات', icon: SettingsIcon },
          ] as const).map((t) => {
            const Icon = t.icon;
            return (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`px-4 py-2.5 rounded-xl font-semibold text-sm transition flex items-center gap-2 whitespace-nowrap ${
                  tab === t.id ? 'bg-brand-600 text-white shadow-sm' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-brand-300'
                }`}>
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Toast */}
        {toast && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white px-5 py-3 rounded-xl shadow-lg text-sm font-semibold animate-slide-up">
            {toast}
          </div>
        )}

        {tab === 'overview' && (
          <div className="space-y-6 animate-fade-in">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <AdminStatCard icon={Users} label="عدد الطلاب" value={`${studentCount}`} color="text-brand-500" bg="bg-brand-50 dark:bg-brand-950/30" />
              <AdminStatCard icon={BookOpen} label="إجمالي الدروس" value={`${lessons.length}`} color="text-emerald-500" bg="bg-emerald-50 dark:bg-emerald-950/30" />
              <AdminStatCard icon={FileText} label="الاختبارات المؤداة" value={`${attempts.length}`} color="text-accent-500" bg="bg-accent-50 dark:bg-accent-950/30" />
              <AdminStatCard icon={Award} label="متوسط الدرجات" value={`${avgScore}%`} color="text-purple-500" bg="bg-purple-50 dark:bg-purple-950/30" />
            </div>
            <div className="card p-5">
              <h2 className="font-bold text-sm mb-4 flex items-center gap-2"><BookOpen className="w-4 h-4 text-brand-500" /> توزيع الدروس حسب الصف</h2>
              <div className="space-y-3">
                {subjects.map((s) => (
                  <div key={s.id} className="flex items-center gap-3">
                    <div className="w-40 shrink-0"><p className="text-xs font-semibold truncate">{s.grade}</p></div>
                    <div className="flex-1 h-8 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-brand-500 to-brand-600 rounded-lg flex items-center justify-end pr-3" style={{ width: `${Math.min((s.total_lessons / 30) * 100, 100)}%` }}>
                        <span className="text-xs font-bold text-white">{s.total_lessons}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="card p-5">
              <h2 className="font-bold text-sm mb-3 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-emerald-500" /> آخر الاختبارات</h2>
              <div className="space-y-2">
                {attempts.slice(0, 5).map((a) => {
                  const pct = Math.round((a.score / a.total) * 100);
                  return (
                    <div key={a.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-xs ${pct >= 50 ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600' : 'bg-red-100 dark:bg-red-950/40 text-red-600'}`}>{pct}%</div>
                      <div className="flex-1">
                        <p className="text-xs font-semibold">{a.score}/{a.total} صحيحة</p>
                        <p className="text-[10px] text-slate-400 flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(a.created_at).toLocaleDateString('ar-EG')}</p>
                      </div>
                    </div>
                  );
                })}
                {attempts.length === 0 && <p className="text-xs text-slate-400 text-center py-4">لا توجد اختبارات بعد</p>}
              </div>
            </div>
          </div>
        )}

        {tab === 'courses' && <CoursesTab subjects={subjects} onSaved={async () => { await loadAll(); }} showToast={showToast} />}
        {tab === 'videos' && <VideosTab subjects={subjects} onSaved={async () => { await loadAll(); }} showToast={showToast} />}
        {tab === 'exams' && <ExamsTab subjects={subjects} onSaved={async () => { await loadAll(); }} showToast={showToast} />}
        {tab === 'qbank' && <QuestionBankTab subjects={subjects} showToast={showToast} />}
        {tab === 'announce' && <AnnounceTab announcements={announcements} onCreated={async () => { await loadAll(); showToast('تم إرسال الإعلان بنجاح'); }} showToast={showToast} />}
        {tab === 'codes' && <CodesTab showToast={showToast} />}
        {tab === 'payments' && <PaymentsTab onReviewed={async () => { await loadAll(); showToast('تم تحديث حالة الدفع'); }} showToast={showToast} />}
        {tab === 'students' && <StudentsTab showToast={showToast} />}
        {tab === 'certificates' && <CertificatesTab showToast={showToast} />}
        {tab === 'settings' && <PaymentSettingsTab showToast={showToast} />}
      </div>
    </div>
  );
}

/* ===== Announcements Tab ===== */
function AnnounceTab({ announcements, onCreated, showToast }: {
  announcements: Announcement[];
  onCreated: () => void;
  showToast: (m: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSend = async () => {
    if (!title.trim() || !body.trim()) { showToast('أدخل العنوان والنص'); return; }
    setSaving(true);
    try {
      const { error } = await supabase.from('announcements').insert({ title, body, pinned });
      if (error) { showToast('خطأ: ' + error.message); return; }
      setTitle(''); setBody(''); setPinned(false);
      onCreated();
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    await supabase.from('announcements').delete().eq('id', id);
    onCreated();
    showToast('تم حذف الإعلان');
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="card p-5 space-y-3">
        <h2 className="font-bold text-sm flex items-center gap-2"><Send className="w-4 h-4 text-brand-500" /> إرسال إعلان جماعي</h2>
        <div>
          <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">عنوان الإعلان</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: موعد امتحان الفيزياء" className="input" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">نص الإعلان</label>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="نص الإعلان..." className="input min-h-[100px]" />
        </div>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} className="w-4 h-4 accent-brand-500" />
          <span>تثبيت الإعلان</span>
        </label>
        <button onClick={handleSend} disabled={saving} className="btn-primary w-full py-2.5">
          {saving ? 'جاري الإرسال...' : 'إرسال الإعلان'}
        </button>
      </div>

      <div className="card overflow-hidden">
        <h2 className="font-bold text-sm p-4 border-b border-slate-100 dark:border-slate-800">الإعلانات الحالية</h2>
        {announcements.map((a) => (
          <div key={a.id} className="p-4 border-b border-slate-100 dark:border-slate-800 last:border-0 flex items-start gap-3">
            <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${a.pinned ? 'bg-accent-500' : 'bg-brand-500'}`} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-bold text-sm">{a.title}</h3>
                {a.pinned && <span className="badge bg-accent-100 text-accent-700 dark:bg-accent-900/40 dark:text-accent-300">مثبت</span>}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{a.body}</p>
              <p className="text-[10px] text-slate-400 mt-1">{new Date(a.created_at).toLocaleDateString('ar-EG')}</p>
            </div>
            <button onClick={() => handleDelete(a.id)} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition shrink-0">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
        {announcements.length === 0 && <p className="text-xs text-slate-400 text-center py-6">لا توجد إعلانات</p>}
      </div>
    </div>
  );
}

/* ===== Subscription Codes Tab ===== */
function CodesTab({ showToast }: { showToast: (m: string) => void }) {
  const [codes, setCodes] = useState<any[]>([]);
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<any | null>(null);

  // form
  const [count, setCount] = useState('5');
  const [courseId, setCourseId] = useState('');
  const [maxUses, setMaxUses] = useState('1');
  const [expiresAt, setExpiresAt] = useState('');
  const [note, setNote] = useState('');
  const [filterCourse, setFilterCourse] = useState('all');

  const load = async () => {
    setLoading(true);
    const [codesRes, coursesRes] = await Promise.all([
      supabase.from('subscription_codes').select('*').order('created_at', { ascending: false }).limit(200),
      supabase.from('courses').select('id, title').order('title'),
    ]);
    setCodes((codesRes.data as any[]) || []);
    setCourses((coursesRes.data as any[]) || []);
    if (!courseId && coursesRes.data?.[0]) setCourseId((coursesRes.data as any[])[0].id);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const generateCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) code += chars[Math.floor(Math.random() * chars.length)];
      if (i < 3) code += '-';
    }
    return code;
  };

  const handleGenerate = async () => {
    if (!courseId) { showToast('اختر الكورس المرتبط'); return; }
    const n = parseInt(count) || 1;
    const uses = parseInt(maxUses) || 1;
    if (n < 1 || n > 500) { showToast('العدد يجب أن يكون بين 1 و 500'); return; }
    if (uses < 1) { showToast('عدد مرات الاستخدام يجب أن يكون 1 أو أكثر'); return; }
    setSaving(true);
    try {
      const rows = Array.from({ length: n }).map(() => ({
        code: generateCode(),
        course_id: courseId,
        max_uses: uses,
        uses_count: 0,
        expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
        note: note.trim() || null,
        is_active: true,
      }));
      const { error } = await supabase.from('subscription_codes').insert(rows);
      if (error) { showToast('خطأ: ' + error.message); return; }
      showToast(`تم توليد ${n} كود`);
      setNote('');
      await load();
    } finally { setSaving(false); }
  };

  const startEdit = (c: any) => {
    setEditing(c);
    setCourseId(c.course_id || '');
    setMaxUses(String(c.max_uses ?? 1));
    setExpiresAt(c.expires_at ? new Date(c.expires_at).toISOString().slice(0, 16) : '');
    setNote(c.note || '');
  };

  const saveEdit = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const { error } = await supabase.from('subscription_codes').update({
        course_id: courseId || null,
        max_uses: parseInt(maxUses) || 1,
        expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
        note: note.trim() || null,
      }).eq('id', editing.id);
      if (error) { showToast('خطأ: ' + error.message); return; }
      showToast('تم تحديث الكود');
      setEditing(null); setNote('');
      await load();
    } finally { setSaving(false); }
  };

  const toggleActive = async (c: any) => {
    const { error } = await supabase.from('subscription_codes').update({ is_active: !c.is_active }).eq('id', c.id);
    if (error) { showToast(error.message); return; }
    showToast(c.is_active ? 'تم تعطيل الكود' : 'تم تفعيل الكود');
    await load();
  };

  const removeCode = async (id: string) => {
    if (!confirm('حذف هذا الكود نهائياً؟')) return;
    const { error } = await supabase.from('subscription_codes').delete().eq('id', id);
    if (error) { showToast(error.message); return; }
    showToast('تم الحذف'); await load();
  };

  const copyCode = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const courseMap: Record<string, string> = {};
  courses.forEach((c) => { courseMap[c.id] = c.title; });

  const isExpired = (c: any) => c.expires_at && new Date(c.expires_at) < new Date();
  const isExhausted = (c: any) => (c.uses_count ?? 0) >= (c.max_uses ?? 1);
  const codeStatus = (c: any) => {
    if (!c.is_active) return { label: 'معطّل', cls: 'bg-slate-100 dark:bg-slate-800 text-slate-500' };
    if (isExpired(c)) return { label: 'منتهي', cls: 'bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400' };
    if (isExhausted(c)) return { label: 'مستنفد', cls: 'bg-orange-100 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400' };
    return { label: 'متاح', cls: 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400' };
  };

  const filtered = filterCourse === 'all' ? codes : codes.filter((c) => c.course_id === filterCourse);
  const activeCount = codes.filter((c) => c.is_active && !isExpired(c) && !isExhausted(c)).length;

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="card p-5 space-y-3">
        <h2 className="font-bold text-sm flex items-center gap-2">
          <Ticket className="w-4 h-4 text-accent-500" />
          {editing ? 'تعديل كود' : 'توليد أكواد اشتراك'}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          كل كود يفعّل الكورس المختار فوراً للطالب عند استخدامه.
        </p>
        <div className="grid sm:grid-cols-2 gap-3">
          {!editing && (
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">عدد الأكواد</label>
              <input value={count} onChange={(e) => setCount(e.target.value)} type="number" min="1" max="500" className="input" />
            </div>
          )}
          <div className={editing ? 'sm:col-span-2' : ''}>
            <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">الكورس المرتبط *</label>
            <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className="input">
              <option value="">— اختر كورس —</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">عدد مرات الاستخدام</label>
            <input value={maxUses} onChange={(e) => setMaxUses(e.target.value)} type="number" min="1" className="input" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">تاريخ الانتهاء (اختياري)</label>
            <input value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} type="datetime-local" className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">ملاحظة داخلية (اختياري)</label>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثال: أكواد حملة رمضان" className="input" />
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={editing ? saveEdit : handleGenerate} disabled={saving} className="btn-primary flex-1 py-2.5">
            {saving ? 'جاري الحفظ...' : editing ? 'حفظ التعديلات' : `توليد ${count} كود`}
          </button>
          {editing && (
            <button onClick={() => { setEditing(null); setNote(''); }} className="btn-ghost px-4 py-2.5 border border-slate-200 dark:border-slate-700">إلغاء</button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="card p-3 text-center">
          <p className="text-xs text-slate-400">إجمالي</p>
          <p className="font-display font-bold text-xl">{codes.length}</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-xs text-slate-400">متاحة</p>
          <p className="font-display font-bold text-xl text-emerald-500">{activeCount}</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-xs text-slate-400">استخدامات</p>
          <p className="font-display font-bold text-xl text-brand-500">
            {codes.reduce((s, c) => s + (c.uses_count || 0), 0)}
          </p>
        </div>
      </div>

      {/* Codes list */}
      <div className="card overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
          <h2 className="font-bold text-sm flex-1">الأكواد ({filtered.length})</h2>
          <select value={filterCourse} onChange={(e) => setFilterCourse(e.target.value)} className="input text-xs py-1.5 w-auto">
            <option value="all">جميع الكورسات</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>
        <div className="max-h-[500px] overflow-y-auto">
          {loading ? (
            <p className="text-xs text-slate-400 text-center py-6">جاري التحميل...</p>
          ) : filtered.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">لا توجد أكواد.</p>
          ) : filtered.map((c) => {
            const st = codeStatus(c);
            return (
              <div key={c.id} className="p-3 border-b border-slate-100 dark:border-slate-800 last:border-0 flex flex-wrap items-center gap-2">
                <code className="font-mono text-sm font-bold tracking-wider flex-1 min-w-[140px]" dir="ltr">{c.code}</code>
                <span className="badge bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] max-w-[140px] truncate">
                  {courseMap[c.course_id] || '— بدون كورس —'}
                </span>
                <span className="badge bg-brand-100 dark:bg-brand-950/40 text-brand-600 dark:text-brand-300 text-[10px]">
                  {c.uses_count || 0}/{c.max_uses || 1}
                </span>
                {c.expires_at && (
                  <span className="badge bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 text-[10px]">
                    ينتهي {new Date(c.expires_at).toLocaleDateString('ar-EG')}
                  </span>
                )}
                <span className={`badge text-[10px] ${st.cls}`}>{st.label}</span>
                <button onClick={() => copyCode(c.code, c.id)} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-950/30 transition shrink-0" title="نسخ">
                  {copiedId === c.id ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                </button>
                <button onClick={() => toggleActive(c)} className="btn-ghost px-2 py-1.5 text-[10px]" title={c.is_active ? 'تعطيل' : 'تفعيل'}>
                  {c.is_active ? 'تعطيل' : 'تفعيل'}
                </button>
                <button onClick={() => startEdit(c)} className="btn-ghost px-2 py-1.5 text-[10px]">تعديل</button>
                <button onClick={() => removeCode(c.id)} className="btn-ghost px-2 py-1.5 text-[10px] text-red-500">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ===== Payments Tab ===== */
function PaymentsTab({ onReviewed, showToast }: {
  onReviewed: () => void;
  showToast: (m: string) => void;
}) {
  const [payments, setPayments] = useState<any[]>([]);
  const [courses, setCourses] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'confirmed' | 'rejected'>('pending');

  const loadPayments = async () => {
    // Fetch all payments (admin sees all via RLS)
    const { data: payData } = await supabase.from('payments').select('*').order('created_at', { ascending: false }).limit(50);
    const { data: courseData } = await supabase.from('courses').select('id, title');
    const courseMap: Record<string, string> = {};
    (courseData || []).forEach((c: any) => { courseMap[c.id] = c.title; });

    // Resolve signed URLs for screenshots stored as storage paths
    const enriched = await Promise.all((payData || []).map(async (p: any) => {
      if (p.screenshot_url && !p.screenshot_url.startsWith('http')) {
        const { data: signed } = await supabase.storage
          .from('payment-screenshots')
          .createSignedUrl(p.screenshot_url, 60 * 60);
        return { ...p, screenshot_display_url: signed?.signedUrl || null };
      }
      return { ...p, screenshot_display_url: p.screenshot_url };
    }));

    setCourses(courseMap);
    setPayments(enriched);
    setLoading(false);
  };

  useEffect(() => { loadPayments(); }, []);

  const handleConfirm = async (paymentId: string, studentId: string, courseId: string) => {
    await supabase.from('payments').update({ status: 'confirmed', reviewed_at: new Date().toISOString() }).eq('id', paymentId);
    await supabase.from('course_subscriptions').upsert({
      student_id: studentId,
      course_id: courseId,
      is_subscribed: true,
      subscribed_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      payment_id: paymentId,
    });
    await loadPayments();
    onReviewed();
    showToast('تم تأكيد الدفع وتفعيل الكورس');
  };

  const handleReject = async (paymentId: string, note: string) => {
    await supabase.from('payments').update({ status: 'rejected', reviewed_at: new Date().toISOString(), admin_note: note }).eq('id', paymentId);
    await loadPayments();
    onReviewed();
    showToast('تم رفض الدفع');
  };

  const filtered = filter === 'all' ? payments : payments.filter((p) => p.status === filter);

  const METHOD_LABELS: Record<string, string> = { vodafone: 'فودافون كاش', instapay: 'إنستا باي', fawry: 'فوري' };
  const STATUS_LABELS: Record<string, string> = { pending: 'قيد المراجعة', confirmed: 'مؤكد', rejected: 'مرفوض' };

  const getStatusColor = (status: string): string => {
    if (status === 'confirmed') return 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300';
    if (status === 'rejected') return 'bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-300';
    return 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300';
  };

  if (loading) return <div className="card p-8 text-center text-sm text-slate-400">جاري التحميل...</div>;

  return (
    <div className="space-y-4 animate-fade-in">
      <h2 className="font-bold text-sm flex items-center gap-2"><CreditCard className="w-4 h-4 text-brand-500" /> مراجعة المدفوعات</h2>

      {/* Filter */}
      <div className="flex gap-2">
        {(['pending', 'confirmed', 'rejected', 'all'] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition ${filter === f ? 'bg-brand-600 text-white' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'}`}>
            {f === 'all' ? 'الكل' : STATUS_LABELS[f]}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map((p) => (
          <div key={p.id} className="card p-4">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-sm truncate">{courses[p.course_id] || 'كورس'}</h3>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="badge bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px]">{METHOD_LABELS[p.method] || p.method}</span>
                  <span className={'badge ' + getStatusColor(p.status) + ' text-[10px]'}>{STATUS_LABELS[p.status] || p.status}</span>
                  <span className="text-xs font-bold text-brand-600">{p.amount} جنيه</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">{new Date(p.created_at).toLocaleDateString('ar-EG')} — {new Date(p.created_at).toLocaleTimeString('ar-EG')}</p>
                {p.reference_number && <p className="text-[10px] text-slate-400 mt-1">رقم مرجع: <code className="font-mono" dir="ltr">{p.reference_number}</code></p>}
                {p.sender_phone && <p className="text-[10px] text-slate-500 mt-1">حوّل من: <code className="font-mono" dir="ltr">{p.sender_phone}</code></p>}
                {p.transaction_number && <p className="text-[10px] text-slate-500 mt-1">رقم العملية: <code className="font-mono" dir="ltr">{p.transaction_number}</code></p>}
                <p className="text-[10px] text-slate-400 mt-1">Student ID: <code className="font-mono" dir="ltr">{p.student_id}</code></p>
                {p.admin_note && <p className="text-[10px] text-red-400 mt-1">ملاحظة: {p.admin_note}</p>}
              </div>
            </div>

            {p.screenshot_display_url && (
              <a href={p.screenshot_display_url} target="_blank" rel="noopener noreferrer">
                <img src={p.screenshot_display_url} alt="صورة التحويل" className="w-full max-h-40 object-cover rounded-xl border border-slate-200 dark:border-slate-800 mb-3" />
              </a>
            )}

            {p.status === 'pending' && (
              <div className="flex gap-2">
                <button onClick={() => handleConfirm(p.id, p.student_id, p.course_id)} className="btn-primary flex-1 py-2 text-sm">
                  <Check className="w-4 h-4" /> تأكيد الدفع
                </button>
                <button onClick={() => handleReject(p.id, 'صورة غير واضحة أو مبلغ غير مطابق')} className="btn-ghost px-4 py-2 text-sm text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900">
                  <Trash2 className="w-4 h-4" /> رفض
                </button>
              </div>
            )}
          </div>
        ))}
        {filtered.length === 0 && <p className="text-xs text-slate-400 text-center py-6">لا توجد مدفوعات في هذا التصنيف</p>}
      </div>
    </div>
  );
}

function AdminStatCard({ icon: Icon, label, value, color, bg }: { icon: typeof Users; label: string; value: string; color: string; bg: string }) {
  return (
    <div className="card p-4 flex items-center gap-3">
      <div className={`w-11 h-11 rounded-xl ${bg} flex items-center justify-center shrink-0`}>
        <Icon className={`w-5 h-5 ${color}`} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
        <p className="font-display font-bold text-lg truncate">{value}</p>
      </div>
    </div>
  );
}

/* ===== Students Analytics Tab ===== */
function StudentsTab({ showToast: _showToast }: { showToast: (m: string) => void }) {
  const [students, setStudents] = useState<StudentAnalytics[]>([]);
  const [examResults, setExamResults] = useState<StudentExamResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState<StudentAnalytics | null>(null);
  const [search, setSearch] = useState('');
  const [studentSubs, setStudentSubs] = useState<any[]>([]);

  const load = async () => {
    const [stuRes, examRes] = await Promise.all([
      supabase.rpc('admin_list_students'),
      supabase.from('student_exam_results').select('*').order('created_at', { ascending: false }).limit(100),
    ]);
    setStudents((stuRes.data as StudentAnalytics[]) || []);
    setExamResults((examRes.data as StudentExamResult[]) || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const loadStudentSubs = async (studentId: string) => {
    const { data } = await supabase.from('course_subscriptions').select('*, courses(title)').eq('student_id', studentId);
    setStudentSubs(data || []);
  };

  const filtered = students.filter((s) =>
    !search || s.full_name?.includes(search) || s.email?.includes(search) || s.phone?.includes(search)
  );

  if (loading) return <div className="card p-8 text-center text-sm text-slate-400">جاري التحميل...</div>;

  if (selectedStudent) {
    const studentExams = examResults.filter((e) => e.student_id === selectedStudent.student_id);
    return (
      <div className="space-y-4 animate-fade-in">
        <button onClick={() => setSelectedStudent(null)} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-600 transition font-semibold">
          <ArrowRight className="w-4 h-4" /> رجوع لقائمة الطلاب
        </button>

        <div className="card p-5">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white font-display font-bold text-2xl">
              {(selectedStudent.full_name || 'ط').charAt(0)}
            </div>
            <div className="flex-1">
              <h2 className="font-display font-bold text-lg">{selectedStudent.full_name}</h2>
              <p className="text-sm text-slate-500">{selectedStudent.email}</p>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="badge bg-brand-100 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300">{selectedStudent.grade}</span>
                {selectedStudent.subscription_active && <span className="badge bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">مشترك</span>}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 text-center">
              <Phone className="w-4 h-4 mx-auto mb-1 text-slate-400" />
              <p className="text-[10px] text-slate-400">الهاتف</p>
              <p className="text-xs font-semibold" dir="ltr">{selectedStudent.phone || '—'}</p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 text-center">
              <Users className="w-4 h-4 mx-auto mb-1 text-slate-400" />
              <p className="text-[10px] text-slate-400">ولي الأمر</p>
              <p className="text-xs font-semibold" dir="ltr">{selectedStudent.parent_phone || '—'}</p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 text-center">
              <BookOpen className="w-4 h-4 mx-auto mb-1 text-slate-400" />
              <p className="text-[10px] text-slate-400">دروس شوهدت</p>
              <p className="text-xs font-semibold">{selectedStudent.lessons_watched}</p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 text-center">
              <CreditCard className="w-4 h-4 mx-auto mb-1 text-slate-400" />
              <p className="text-[10px] text-slate-400">اشتراكات نشطة</p>
              <p className="text-xs font-semibold">{selectedStudent.active_subscriptions}</p>
            </div>
          </div>
        </div>

        {/* Subscriptions */}
        <div className="card p-5">
          <h3 className="font-bold text-sm mb-3 flex items-center gap-2"><CreditCard className="w-4 h-4 text-brand-500" /> الاشتراكات ({studentSubs.length})</h3>
          {studentSubs.length > 0 ? (
            <div className="space-y-2">
              {studentSubs.map((s) => (
                <div key={s.id} className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate">{(s.courses as any)?.title || 'كورس'}</p>
                    <p className="text-[10px] text-slate-400">{s.subscribed_at ? new Date(s.subscribed_at).toLocaleDateString('ar-EG') : '—'} → {s.expires_at || '—'}</p>
                  </div>
                  <span className={'badge text-[10px] ' + (s.is_subscribed ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' : 'bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-300')}>
                    {s.is_subscribed ? 'فعال' : 'منتهي'}
                  </span>
                </div>
              ))}
            </div>
          ) : <p className="text-xs text-slate-400 text-center py-4">لا توجد اشتراكات</p>}
        </div>

        {/* Exam results */}
        <div className="card p-5">
          <h3 className="font-bold text-sm mb-3 flex items-center gap-2"><FileText className="w-4 h-4 text-brand-500" /> نتائج الامتحانات ({studentExams.length})</h3>
          {studentExams.length > 0 ? (
            <div className="space-y-2">
              {studentExams.map((e) => (
                <div key={e.id} className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                  <div className={'w-10 h-10 rounded-lg flex items-center justify-center font-bold text-xs ' + (e.passed ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600' : 'bg-red-100 dark:bg-red-950/40 text-red-600')}>
                    {Math.round(e.percentage)}%
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate">{e.quiz_title}</p>
                    <p className="text-[10px] text-slate-400">{e.score}/{e.total} — {new Date(e.created_at).toLocaleDateString('ar-EG')}</p>
                  </div>
                  <span className={'badge text-[10px] ' + (e.passed ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' : 'bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-300')}>
                    {e.passed ? 'ناجح' : 'راسب'}
                  </span>
                </div>
              ))}
            </div>
          ) : <p className="text-xs text-slate-400 text-center py-4">لا توجد امتحانات</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <h2 className="font-bold text-sm flex items-center gap-2"><Users className="w-4 h-4 text-brand-500" /> معلومات الطلاب والمتابعة</h2>

      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="بحث بالاسم أو الهاتف..." className="input" />

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <th className="p-3 text-right font-semibold">الاسم</th>
                <th className="p-3 text-right font-semibold hidden sm:table-cell">الهاتف</th>
                <th className="p-3 text-right font-semibold hidden md:table-cell">الصف</th>
                <th className="p-3 text-center font-semibold">دروس</th>
                <th className="p-3 text-center font-semibold">امتحانات</th>
                <th className="p-3 text-center font-semibold">متوسط</th>
                <th className="p-3 text-center font-semibold">اشتراكات</th>
                <th className="p-3 text-center font-semibold"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.student_id} className="border-b border-slate-100 dark:border-slate-800 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white text-xs font-bold shrink-0">
                        {(s.full_name || 'ط').charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-xs truncate">{s.full_name}</p>
                        <p className="text-[10px] text-slate-400 truncate">{s.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3 hidden sm:table-cell text-xs" dir="ltr">{s.phone || '—'}</td>
                  <td className="p-3 hidden md:table-cell text-xs">{s.grade}</td>
                  <td className="p-3 text-center text-xs font-semibold">{s.lessons_watched}</td>
                  <td className="p-3 text-center text-xs font-semibold">{s.exams_taken}</td>
                  <td className="p-3 text-center">
                    <span className={'badge text-[10px] ' + (s.avg_score >= 60 ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' : 'bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-300')}>
                      {Math.round(s.avg_score)}%
                    </span>
                  </td>
                  <td className="p-3 text-center text-xs font-semibold">{s.active_subscriptions}</td>
                  <td className="p-3 text-center">
                    <button onClick={() => { setSelectedStudent(s); loadStudentSubs(s.student_id); }} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-950/30 transition">
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && <p className="text-xs text-slate-400 text-center py-6">لا يوجد طلاب</p>}
      </div>
    </div>
  );
}

/* ===== Payment Settings Tab ===== */
function PaymentSettingsTab({ showToast }: { showToast: (m: string) => void }) {
  const [vodafone, setVodafone] = useState('');
  const [instapay, setInstapay] = useState('');
  const [fawry, setFawry] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('payment_config').select('*').eq('id', 1).maybeSingle();
      const cfg = data as PaymentConfig | null;
      if (cfg) {
        setVodafone(cfg.vodafone_number);
        setInstapay(cfg.instapay_handle);
        setFawry(cfg.fawry_merchant_code);
      }
      setLoading(false);
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { error } = await supabase.from('payment_config').update({
        vodafone_number: vodafone,
        instapay_handle: instapay,
        fawry_merchant_code: fawry,
        updated_at: new Date().toISOString(),
      }).eq('id', 1);
      if (error) { showToast('خطأ: ' + error.message); return; }
      showToast('تم حفظ إعدادات الدفع بنجاح');
    } finally { setSaving(false); }
  };

  if (loading) return <div className="card p-8 text-center text-sm text-slate-400">جاري التحميل...</div>;

  return (
    <div className="space-y-4 animate-fade-in">
      <h2 className="font-bold text-sm flex items-center gap-2"><SettingsIcon className="w-4 h-4 text-brand-500" /> إعدادات الدفع — بيانات استقبال الأموال</h2>
      <p className="text-xs text-slate-500 dark:text-slate-400">يمكنك تغيير بيانات استقبال الأموال في أي وقت. يتم تحديثها فوراً عند جميع الطلاب.</p>

      <div className="card p-5 space-y-4">
        <div>
          <label className="text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300 flex items-center gap-2"><Smartphone className="w-4 h-4 text-red-500" /> رقم محفظة فودافون كاش</label>
          <input value={vodafone} onChange={(e) => setVodafone(e.target.value)} placeholder="01000000000" className="input" dir="ltr" />
        </div>
        <div>
          <label className="text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300 flex items-center gap-2"><CreditCard className="w-4 h-4 text-purple-500" /> عنوان إنستا باي (IPA)</label>
          <input value={instapay} onChange={(e) => setInstapay(e.target.value)} placeholder="elattar@instapay" className="input" dir="ltr" />
        </div>
        <div>
          <label className="text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300 flex items-center gap-2"><Store className="w-4 h-4 text-amber-500" /> معرف حساب فوري (Merchant Code)</label>
          <input value={fawry} onChange={(e) => setFawry(e.target.value)} placeholder="MEKANYKY" className="input" dir="ltr" />
        </div>
        <button onClick={handleSave} disabled={saving} className="btn-primary w-full py-2.5">
          {saving ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
        </button>
      </div>

      <div className="card p-4 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/50">
        <p className="text-xs text-amber-700 dark:text-amber-300">ملاحظة: عند تغيير أي من هذه البيانات، يتم تحديثها فوراً عند جميع الطلاب في التطبيق.</p>
      </div>
    </div>
  );
}

/* ===== Certificates Tab ===== */
function CertificatesTab({ showToast }: { showToast: (m: string) => void }) {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<any | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [reason, setReason] = useState('');
  const [requiredPoints, setRequiredPoints] = useState(100);
  const [color, setColor] = useState('#4f46e5');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from('certificates').select('*').order('required_points', { ascending: true });
    setRows(data || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const resetForm = () => {
    setEditing(null); setTitle(''); setDescription(''); setReason('');
    setRequiredPoints(100); setColor('#4f46e5'); setIsActive(true);
  };

  const startEdit = (c: any) => {
    setEditing(c); setTitle(c.title); setDescription(c.description || '');
    setReason(c.reason); setRequiredPoints(c.required_points); setColor(c.color); setIsActive(c.is_active);
  };

  const save = async () => {
    if (!title.trim() || !reason.trim() || requiredPoints <= 0) {
      showToast('أكمل الحقول المطلوبة'); return;
    }
    setSaving(true);
    try {
      const payload = { title: title.trim(), description: description.trim() || null, reason: reason.trim(), required_points: requiredPoints, color, is_active: isActive };
      if (editing) {
        const { error } = await supabase.from('certificates').update(payload).eq('id', editing.id);
        if (error) { showToast(error.message); return; }
        showToast('تم تحديث الشهادة');
      } else {
        const { error } = await supabase.from('certificates').insert(payload);
        if (error) { showToast(error.message); return; }
        showToast('تم إنشاء الشهادة');
      }
      resetForm();
      await load();
    } finally { setSaving(false); }
  };

  const remove = async (id: string) => {
    if (!confirm('حذف هذه الشهادة نهائياً؟ سيتم حذفها من جميع الطلاب.')) return;
    const { error } = await supabase.from('certificates').delete().eq('id', id);
    if (error) { showToast(error.message); return; }
    showToast('تم الحذف'); await load();
  };

  return (
    <div className="space-y-4">
      <div className="card p-5 space-y-4">
        <h3 className="font-bold text-sm flex items-center gap-2"><Award className="w-4 h-4 text-amber-500" />
          {editing ? 'تعديل شهادة' : 'إنشاء شهادة جديدة'}
        </h3>
        <div className="grid md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1.5">عنوان الشهادة *</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="input" placeholder="مثال: شهادة التميز" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">النقاط المطلوبة *</label>
            <input type="number" min={1} value={requiredPoints} onChange={(e) => setRequiredPoints(parseInt(e.target.value) || 0)} className="input" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold mb-1.5">سبب الحصول (يظهر على الشهادة) *</label>
            <input value={reason} onChange={(e) => setReason(e.target.value)} className="input" placeholder="مثال: لتحقيقك 500 نقطة على المنصة" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold mb-1.5">وصف داخلي (اختياري)</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="input min-h-[70px]" placeholder="وصف يظهر داخل المنصة" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">اللون</label>
            <div className="flex items-center gap-2">
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-14 h-10 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer" />
              <input value={color} onChange={(e) => setColor(e.target.value)} className="input" dir="ltr" />
            </div>
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="w-4 h-4" />
              مفعّلة (تظهر للطلاب)
            </label>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={save} disabled={saving} className="btn-primary px-5 py-2.5">
            {saving ? 'جاري الحفظ...' : editing ? 'تحديث' : 'إنشاء الشهادة'}
          </button>
          {editing && (
            <button onClick={resetForm} className="btn-ghost px-4 py-2.5 border border-slate-200 dark:border-slate-700">إلغاء</button>
          )}
        </div>
      </div>

      <div className="card p-5">
        <h3 className="font-bold text-sm mb-3 flex items-center gap-2"><Award className="w-4 h-4 text-brand-500" /> الشهادات المتاحة ({rows.length})</h3>
        {loading ? (
          <p className="text-xs text-slate-400 text-center py-6">جاري التحميل...</p>
        ) : rows.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6">لا توجد شهادات بعد</p>
        ) : (
          <div className="space-y-2">
            {rows.map((c) => (
              <div key={c.id} className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${c.color}20`, color: c.color }}>
                  <Award className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm truncate">{c.title}</p>
                    {!c.is_active && <span className="badge bg-slate-100 dark:bg-slate-800 text-slate-500 text-[9px]">معطّلة</span>}
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">{c.reason}</p>
                </div>
                <span className="badge bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-[10px]">{c.required_points} نقطة</span>
                <button onClick={() => startEdit(c)} className="btn-ghost px-3 py-1.5 text-xs">تعديل</button>
                <button onClick={() => remove(c.id)} className="btn-ghost px-2 py-1.5 text-xs text-red-500">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
