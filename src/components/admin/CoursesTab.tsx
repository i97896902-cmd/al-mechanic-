import { useEffect, useState } from 'react';
import { Plus, Trash2, BookOpen, CheckCircle2, Circle, Image as ImageIcon, Loader2, GraduationCap, DollarSign, Eye, EyeOff } from 'lucide-react';
import { supabase, type Subject, type Course } from '../../lib/supabase';

type Props = {
  subjects: Subject[];
  onSaved: () => void;
  showToast: (m: string) => void;
};

const COVER_COLORS = [
  { id: 'blue', label: 'أزرق', gradient: 'from-brand-500 to-brand-700' },
  { id: 'emerald', label: 'أخضر', gradient: 'from-emerald-500 to-emerald-700' },
  { id: 'accent', label: 'برتقالي', gradient: 'from-accent-500 to-accent-700' },
  { id: 'purple', label: 'بنفسجي', gradient: 'from-purple-500 to-purple-700' },
  { id: 'rose', label: 'وردي', gradient: 'from-rose-500 to-rose-700' },
];

const GRADIENT_MAP: Record<string, string> = {
  blue: 'from-brand-500 to-brand-700',
  emerald: 'from-emerald-500 to-emerald-700',
  accent: 'from-accent-500 to-accent-700',
  purple: 'from-purple-500 to-purple-700',
  rose: 'from-rose-500 to-rose-700',
};

export default function CoursesTab({ subjects, onSaved, showToast }: Props) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [lessonCounts, setLessonCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [price, setPrice] = useState('');
  const [coverColor, setCoverColor] = useState('blue');
  const [thumbnailUrl, setThumbnailUrl] = useState('');

  const loadCourses = async () => {
    setLoading(true);
    const { data: courseData } = await supabase.from('courses').select('*').order('created_at', { ascending: false });
    const courses = (courseData as Course[]) || [];
    setCourses(courses);

    if (courses.length > 0) {
      const { data: clData } = await supabase.from('course_lessons').select('course_id');
      const counts: Record<string, number> = {};
      (clData || []).forEach((cl: any) => {
        counts[cl.course_id] = (counts[cl.course_id] || 0) + 1;
      });
      setLessonCounts(counts);
    }
    setLoading(false);
  };

  useEffect(() => { loadCourses(); }, []);

  const handleThumbUpload = async (file: File) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { showToast('حجم الصورة يجب ألا يتجاوز 5 ميجابايت'); return; }
    if (!file.type.startsWith('image/')) { showToast('الملف يجب أن يكون صورة'); return; }
    setUploadingThumb(true);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const filePath = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from('course-thumbnails').upload(filePath, file, { cacheControl: '3600', upsert: false });
      if (error) { showToast('خطأ في رفع الصورة: ' + error.message); return; }
      const { data: pubData } = supabase.storage.from('course-thumbnails').getPublicUrl(filePath);
      setThumbnailUrl(pubData.publicUrl);
      showToast('تم رفع الصورة بنجاح');
    } finally { setUploadingThumb(false); }
  };

  const handleSave = async () => {
    if (!title.trim()) { showToast('يرجى إدخال عنوان الكورس'); return; }
    setSaving(true);
    try {
      const { error } = await supabase.from('courses').insert({
        title: title.trim(),
        description: description.trim(),
        subject_id: subjectId || null,
        price: parseFloat(price) || 0,
        cover_color: coverColor,
        thumbnail_url: thumbnailUrl || null,
        is_published: false,
        is_active: true,
      });
      if (error) { showToast('خطأ: ' + error.message); return; }
      showToast('تم إنشاء الكورس بنجاح');
      setTitle(''); setDescription(''); setSubjectId(''); setPrice(''); setCoverColor('blue'); setThumbnailUrl('');
      setShowForm(false);
      await loadCourses();
      onSaved();
    } finally { setSaving(false); }
  };

  const handleTogglePublished = async (course: Course) => {
    const newVal = !course.is_published;
    await supabase.from('courses').update({ is_published: newVal }).eq('id', course.id);
    setCourses((prev) => prev.map((c) => c.id === course.id ? { ...c, is_published: newVal } : c));
    showToast(newVal ? 'تم نشر الكورس' : 'تم إلغاء نشر الكورس');
    onSaved();
  };

  const handleToggleActive = async (course: Course) => {
    const newVal = !course.is_active;
    await supabase.from('courses').update({ is_active: newVal }).eq('id', course.id);
    setCourses((prev) => prev.map((c) => c.id === course.id ? { ...c, is_active: newVal } : c));
    showToast(newVal ? 'تم تفعيل الكورس' : 'تم إيقاف الكورس');
    onSaved();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('course_lessons').delete().eq('course_id', id);
    await supabase.from('courses').delete().eq('id', id);
    setDeleteConfirm(null);
    showToast('تم حذف الكورس');
    await loadCourses();
    onSaved();
  };

  const publishedCount = courses.filter((c) => c.is_published).length;
  const totalRevenue = courses.filter((c) => c.is_active && c.is_published).reduce((sum, c) => sum + (c.price || 0), 0);

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-sm flex items-center gap-2">
          <GraduationCap className="w-4 h-4 text-brand-500" /> إدارة الكورسات
        </h2>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary px-4 py-2 text-sm">
          <Plus className="w-4 h-4" /> {showForm ? 'إغلاق' : 'إضافة كورس'}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="card p-3 text-center">
          <p className="text-xs text-slate-400">إجمالي الكورسات</p>
          <p className="font-display font-bold text-xl">{courses.length}</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-xs text-slate-400">منشور</p>
          <p className="font-display font-bold text-xl text-emerald-500">{publishedCount}</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-xs text-slate-400">الإيراد المتوقع</p>
          <p className="font-display font-bold text-xl text-brand-600">{totalRevenue} ج</p>
        </div>
      </div>

      {showForm && (
        <div className="card p-5 space-y-4 animate-slide-up">
          <h3 className="font-bold text-sm">إنشاء كورس جديد</h3>

          <div>
            <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">عنوان الكورس *</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: ميكانيكا الصف الأول الثانوي" className="input" />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">وصف الكورس</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="وصف مختصر للكورس..." className="input min-h-[80px]" />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">المادة / الصف (اختياري)</label>
              <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="input">
                <option value="">بدون مادة</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.grade} — {s.title}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">السعر (جنيه مصري)</label>
              <input value={price} onChange={(e) => setPrice(e.target.value)} type="number" min="0" placeholder="200" className="input" dir="ltr" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">لون الغلاف</label>
            <div className="flex gap-2 flex-wrap">
              {COVER_COLORS.map((c) => (
                <button key={c.id} type="button" onClick={() => setCoverColor(c.id)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition ${coverColor === c.id ? 'border-brand-500 ring-2 ring-brand-500/30' : 'border-slate-200 dark:border-slate-700'}`}>
                  <div className={`w-5 h-5 rounded-full bg-gradient-to-br ${c.gradient}`} />
                  <span className="text-xs font-semibold">{c.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">صورة مصغرة (اختياري)</label>
            <div className="flex items-center gap-4">
              <div className={`w-24 h-24 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0 ${thumbnailUrl ? '' : 'bg-slate-100 dark:bg-slate-800'}`}>
                {thumbnailUrl ? (
                  <img src={thumbnailUrl} alt="معاينة" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon className="w-8 h-8 text-slate-300" />
                  </div>
                )}
              </div>
              <div className="flex-1 space-y-2">
                <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleThumbUpload(f); }} className="input text-xs" disabled={uploadingThumb} />
                {uploadingThumb && <p className="text-xs text-slate-400 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> جاري رفع الصورة...</p>}
                {thumbnailUrl && <p className="text-xs text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> تم رفع الصورة</p>}
              </div>
            </div>
          </div>

          <button onClick={handleSave} disabled={saving} className="btn-primary w-full py-2.5">
            {saving ? 'جاري الحفظ...' : 'حفظ الكورس'}
          </button>
        </div>
      )}

      {loading ? (
        <div className="card p-8 text-center text-sm text-slate-400">جاري التحميل...</div>
      ) : courses.length === 0 ? (
        <div className="card p-8 text-center text-sm text-slate-400">
          <GraduationCap className="w-10 h-10 mx-auto mb-2 text-slate-300" />
          لا توجد كورسات بعد. اضغط "إضافة كورس" لإنشاء أول كورس.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {courses.map((course) => {
            const gradient = GRADIENT_MAP[course.cover_color] || GRADIENT_MAP.blue;
            const subj = subjects.find((s) => s.id === course.subject_id);
            return (
              <div key={course.id} className="card card-hover overflow-hidden">
                <div className="h-32 relative">
                  {course.thumbnail_url ? (
                    <img src={course.thumbnail_url} alt={course.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className={`w-full h-full bg-gradient-to-br ${gradient}`} />
                  )}
                  <div className="absolute top-2 right-2 flex gap-1.5">
                    {course.is_published ? (
                      <span className="badge bg-emerald-500/90 text-white backdrop-blur"><Eye className="w-3 h-3" /> منشور</span>
                    ) : (
                      <span className="badge bg-slate-500/90 text-white backdrop-blur"><EyeOff className="w-3 h-3" /> غير منشور</span>
                    )}
                  </div>
                  <div className="absolute bottom-2 left-2">
                    <span className="badge bg-white/90 text-brand-700 backdrop-blur font-bold">
                      <DollarSign className="w-3 h-3" /> {course.price} ج
                    </span>
                  </div>
                </div>

                <div className="p-4 space-y-3">
                  <div>
                    <h3 className="font-bold text-sm">{course.title}</h3>
                    {subj && <p className="text-[10px] text-brand-500 font-semibold mt-0.5">{subj.grade} — {subj.title}</p>}
                    {course.description && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{course.description}</p>}
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{lessonCounts[course.id] || 0} درس</span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                      <button onClick={() => handleTogglePublished(course)}
                        className="flex items-center gap-1.5 text-xs font-semibold transition"
                        title="تبديل النشر">
                        {course.is_published ? (
                          <span className="text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> منشور</span>
                        ) : (
                          <span className="text-slate-400 flex items-center gap-1"><Circle className="w-4 h-4" /> غير منشور</span>
                        )}
                      </button>
                      <button onClick={() => handleToggleActive(course)}
                        className="flex items-center gap-1.5 text-xs font-semibold transition"
                        title="تبديل التفعيل">
                        {course.is_active ? (
                          <span className="text-brand-600 flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> مفعّل</span>
                        ) : (
                          <span className="text-slate-400 flex items-center gap-1"><Circle className="w-4 h-4" /> متوقف</span>
                        )}
                      </button>
                    </div>
                    {deleteConfirm === course.id ? (
                      <div className="flex items-center gap-1">
                        <button onClick={() => handleDelete(course.id)} className="text-xs font-bold text-red-600 px-2 py-1 rounded-lg bg-red-50 dark:bg-red-950/30">تأكيد</button>
                        <button onClick={() => setDeleteConfirm(null)} className="text-xs text-slate-400 px-2 py-1">إلغاء</button>
                      </div>
                    ) : (
                      <button onClick={() => setDeleteConfirm(course.id)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition shrink-0">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
