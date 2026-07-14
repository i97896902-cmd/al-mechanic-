import { useEffect, useState } from 'react';
import { Plus, Trash2, Edit3, Save, X, Image as ImageIcon, Search, Eye, EyeOff } from 'lucide-react';
import { supabase, type Subject, type Course } from '../../lib/supabase';

type QB = {
  id: string;
  grade: string;
  course_id: string | null;
  chapter_id: string | null;
  lesson_id: string | null;
  topic: string | null;
  question_text: string;
  image_url: string | null;
  option_a: string;
  option_b: string;
  option_c: string | null;
  option_d: string | null;
  correct_option: 'a' | 'b' | 'c' | 'd';
  explanation: string | null;
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
  is_published: boolean;
  created_at: string;
};

const GRADES = ['الأول الثانوي', 'الثاني الثانوي', 'الثالث الثانوي'];
const empty = (): Partial<QB> => ({
  grade: GRADES[0],
  course_id: null,
  chapter_id: null,
  lesson_id: null,
  topic: '',
  question_text: '',
  image_url: '',
  option_a: '',
  option_b: '',
  option_c: '',
  option_d: '',
  correct_option: 'a',
  explanation: '',
  difficulty: 'medium',
  points: 1,
  is_published: true,
});

type Props = { subjects: Subject[]; showToast: (m: string) => void };

export default function QuestionBankTab({ showToast }: Props) {
  const [rows, setRows] = useState<QB[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<QB> | null>(null);
  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState<string>('all');

  const load = async () => {
    setLoading(true);
    const [{ data }, { data: c }] = await Promise.all([
      supabase.from('question_bank').select('*').order('created_at', { ascending: false }),
      supabase.from('courses').select('*'),
    ]);
    setRows((data as QB[]) || []);
    setCourses((c as Course[]) || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!editing) return;
    if (!editing.question_text?.trim() || !editing.option_a?.trim() || !editing.option_b?.trim()) {
      showToast('اكمل نص السؤال والخيارين الأول والثاني');
      return;
    }
    const payload: any = {
      grade: editing.grade,
      course_id: editing.course_id || null,
      chapter_id: editing.chapter_id || null,
      lesson_id: editing.lesson_id || null,
      topic: editing.topic?.trim() || null,
      question_text: editing.question_text.trim(),
      image_url: editing.image_url?.trim() || null,
      option_a: editing.option_a.trim(),
      option_b: editing.option_b.trim(),
      option_c: editing.option_c?.trim() || null,
      option_d: editing.option_d?.trim() || null,
      correct_option: editing.correct_option || 'a',
      explanation: editing.explanation?.trim() || null,
      difficulty: editing.difficulty || 'medium',
      points: Number(editing.points) || 1,
      is_published: editing.is_published ?? true,
    };
    let error;
    if (editing.id) {
      ({ error } = await supabase.from('question_bank').update(payload).eq('id', editing.id));
    } else {
      ({ error } = await supabase.from('question_bank').insert(payload));
    }
    if (error) return showToast('خطأ: ' + error.message);
    showToast('تم الحفظ');
    setEditing(null);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm('حذف هذا السؤال؟')) return;
    const { error } = await supabase.from('question_bank').delete().eq('id', id);
    if (error) return showToast(error.message);
    showToast('تم الحذف');
    load();
  };

  const togglePublish = async (r: QB) => {
    await supabase.from('question_bank').update({ is_published: !r.is_published }).eq('id', r.id);
    load();
  };

  const filtered = rows.filter((r) => {
    if (gradeFilter !== 'all' && r.grade !== gradeFilter) return false;
    if (search && !r.question_text.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setEditing(empty())} className="btn-primary px-4 py-2 text-sm">
          <Plus className="w-4 h-4" /> سؤال جديد
        </button>
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث في الأسئلة..."
            className="w-full pr-10 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm"
          />
        </div>
        <select
          value={gradeFilter}
          onChange={(e) => setGradeFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm"
        >
          <option value="all">كل الصفوف</option>
          {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
        <span className="text-xs text-slate-500 me-auto">{filtered.length} سؤال</span>
      </div>

      {loading ? (
        <div className="card p-8 text-center text-sm text-slate-400 animate-pulse">جاري التحميل...</div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">لا توجد أسئلة.</div>
      ) : (
        <div className="grid gap-2">
          {filtered.map((r) => (
            <div key={r.id} className="card p-4 flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-100 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300">
                    {r.grade}
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
                    {r.difficulty === 'easy' ? 'سهل' : r.difficulty === 'hard' ? 'صعب' : 'متوسط'}
                  </span>
                  {r.topic && <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">{r.topic}</span>}
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">{r.points} نقطة</span>
                  {!r.is_published && <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600">مخفي</span>}
                </div>
                <p className="text-sm font-semibold line-clamp-2">{r.question_text}</p>
                <p className="text-[11px] text-slate-500 mt-1">الإجابة الصحيحة: {r.correct_option.toUpperCase()}</p>
              </div>
              <div className="flex flex-col gap-1">
                <button onClick={() => togglePublish(r)} className="btn-ghost p-1.5" title={r.is_published ? 'إخفاء' : 'نشر'}>
                  {r.is_published ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4 text-slate-400" />}
                </button>
                <button onClick={() => setEditing(r)} className="btn-ghost p-1.5"><Edit3 className="w-4 h-4" /></button>
                <button onClick={() => remove(r.id)} className="btn-ghost p-1.5 text-rose-600"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 animate-fade-in" onClick={() => setEditing(null)}>
          <div onClick={(e) => e.stopPropagation()} className="bg-white dark:bg-slate-950 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-5 py-3 flex items-center justify-between">
              <h3 className="font-display font-bold">{editing.id ? 'تعديل سؤال' : 'سؤال جديد'}</h3>
              <button onClick={() => setEditing(null)} className="btn-ghost p-1.5"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold">الصف *</label>
                  <select value={editing.grade} onChange={(e) => setEditing({ ...editing, grade: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm">
                    {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold">الكورس (اختياري)</label>
                  <select value={editing.course_id || ''} onChange={(e) => setEditing({ ...editing, course_id: e.target.value || null })}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm">
                    <option value="">— بدون كورس —</option>
                    {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold">الموضوع</label>
                  <input value={editing.topic || ''} onChange={(e) => setEditing({ ...editing, topic: e.target.value })}
                    placeholder="مثلاً: الحركة، الكهرباء"
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-semibold">الصعوبة</label>
                  <select value={editing.difficulty} onChange={(e) => setEditing({ ...editing, difficulty: e.target.value as any })}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm">
                    <option value="easy">سهل</option>
                    <option value="medium">متوسط</option>
                    <option value="hard">صعب</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold">النقاط</label>
                  <input type="number" min={1} value={editing.points} onChange={(e) => setEditing({ ...editing, points: Number(e.target.value) })}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm" />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold">نص السؤال *</label>
                <textarea value={editing.question_text || ''} onChange={(e) => setEditing({ ...editing, question_text: e.target.value })}
                  rows={3}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm" />
              </div>

              <div>
                <label className="text-xs font-semibold flex items-center gap-1"><ImageIcon className="w-3.5 h-3.5" /> رابط صورة (اختياري)</label>
                <input value={editing.image_url || ''} onChange={(e) => setEditing({ ...editing, image_url: e.target.value })}
                  placeholder="https://..."
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm" dir="ltr" />
              </div>

              {(['a', 'b', 'c', 'd'] as const).map((k) => (
                <div key={k} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing({ ...editing, correct_option: k })}
                    className={`w-9 h-9 rounded-lg font-bold text-xs shrink-0 border-2 transition ${
                      editing.correct_option === k
                        ? 'bg-emerald-500 text-white border-emerald-500'
                        : 'border-slate-200 dark:border-slate-800 hover:border-emerald-300'
                    }`}
                    title="اختر كإجابة صحيحة"
                  >
                    {k.toUpperCase()}
                  </button>
                  <input
                    value={(editing as any)[`option_${k}`] || ''}
                    onChange={(e) => setEditing({ ...editing, [`option_${k}`]: e.target.value } as any)}
                    placeholder={`الاختيار ${k.toUpperCase()}${k === 'a' || k === 'b' ? ' *' : ' (اختياري)'}`}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>
              ))}

              <div>
                <label className="text-xs font-semibold">شرح الإجابة (اختياري)</label>
                <textarea value={editing.explanation || ''} onChange={(e) => setEditing({ ...editing, explanation: e.target.value })}
                  rows={2}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm" />
              </div>

              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={editing.is_published ?? true} onChange={(e) => setEditing({ ...editing, is_published: e.target.checked })} />
                منشور للطلاب
              </label>
            </div>
            <div className="sticky bottom-0 bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 px-5 py-3 flex justify-end gap-2">
              <button onClick={() => setEditing(null)} className="btn-ghost px-4 py-2 text-sm">إلغاء</button>
              <button onClick={save} className="btn-primary px-4 py-2 text-sm"><Save className="w-4 h-4" /> حفظ</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
