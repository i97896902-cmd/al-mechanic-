import { useEffect, useMemo, useState } from 'react';
import { Check, X, Sparkles, RefreshCw, Trophy, HelpCircle, ChevronRight, Filter } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStudentAuth } from '../lib/student-auth';

export type QBQuestion = {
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
};

type Filters = {
  grade?: string;
  course_id?: string;
  chapter_id?: string;
  lesson_id?: string;
};

type Props = {
  filters?: Filters;
  compact?: boolean;
  showFilters?: boolean;
  title?: string;
};

const DIFF_LABEL: Record<string, string> = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };
const DIFF_COLOR: Record<string, string> = {
  easy: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
  medium: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
  hard: 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',
};

export default function QuestionBankRunner({ filters, compact, showFilters, title }: Props) {
  const { student } = useStudentAuth();
  const [all, setAll] = useState<QBQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [difficulty, setDifficulty] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [topic, setTopic] = useState<string>('all');
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<'a' | 'b' | 'c' | 'd' | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  useEffect(() => {
    (async () => {
      setLoading(true);
      let q = supabase.from('question_bank').select('*').eq('is_published', true);
      if (filters?.grade) q = q.eq('grade', filters.grade);
      if (filters?.course_id) q = q.eq('course_id', filters.course_id);
      if (filters?.chapter_id) q = q.eq('chapter_id', filters.chapter_id);
      if (filters?.lesson_id) q = q.eq('lesson_id', filters.lesson_id);
      const { data } = await q.order('created_at', { ascending: false }).limit(500);
      setAll((data as QBQuestion[]) || []);
      setLoading(false);
    })();
  }, [filters?.grade, filters?.course_id, filters?.chapter_id, filters?.lesson_id]);

  const topics = useMemo(() => Array.from(new Set(all.map((q) => q.topic).filter(Boolean))) as string[], [all]);

  const filtered = useMemo(() => {
    return all.filter((q) => (difficulty === 'all' || q.difficulty === difficulty) && (topic === 'all' || q.topic === topic));
  }, [all, difficulty, topic]);

  const shuffled = useMemo(() => {
    const arr = [...filtered];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered.length, difficulty, topic]);

  useEffect(() => {
    setIdx(0);
    setSelected(null);
    setRevealed(false);
    setScore({ correct: 0, total: 0 });
  }, [difficulty, topic, filters?.grade, filters?.course_id, filters?.chapter_id, filters?.lesson_id]);

  const current = shuffled[idx];

  const submit = async () => {
    if (!selected || !current || revealed) return;
    const ok = selected === current.correct_option;
    setRevealed(true);
    setScore((s) => ({ correct: s.correct + (ok ? 1 : 0), total: s.total + 1 }));
    if (student) {
      await supabase.from('question_bank_attempts').insert({
        student_id: student.id,
        question_id: current.id,
        selected_option: selected,
        is_correct: ok,
      });
    }
  };

  const next = () => {
    setSelected(null);
    setRevealed(false);
    setIdx((i) => (i + 1) % Math.max(shuffled.length, 1));
  };

  const restart = () => {
    setIdx(0);
    setSelected(null);
    setRevealed(false);
    setScore({ correct: 0, total: 0 });
  };

  if (loading) {
    return (
      <div className={`card ${compact ? 'p-4' : 'p-8'} animate-pulse text-center text-sm text-slate-400`}>
        جاري تحميل الأسئلة...
      </div>
    );
  }

  if (shuffled.length === 0) {
    return (
      <div className={`card ${compact ? 'p-6' : 'p-10'} text-center`}>
        <HelpCircle className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
        <p className="text-sm text-slate-500 dark:text-slate-400">لا توجد أسئلة متاحة حسب المعايير الحالية.</p>
      </div>
    );
  }

  const options: Array<{ key: 'a' | 'b' | 'c' | 'd'; text: string | null }> = [
    { key: 'a', text: current.option_a },
    { key: 'b', text: current.option_b },
    { key: 'c', text: current.option_c },
    { key: 'd', text: current.option_d },
  ].filter((o) => o.text && o.text.trim().length > 0) as any;

  return (
    <div className="space-y-3">
      {title && (
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-brand-500" />
          <h3 className="font-display font-bold">{title}</h3>
        </div>
      )}

      {showFilters && (
        <div className="card p-3 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Filter className="w-3.5 h-3.5" /> تصفية:
          </div>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as any)}
            className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
          >
            <option value="all">كل المستويات</option>
            <option value="easy">سهل</option>
            <option value="medium">متوسط</option>
            <option value="hard">صعب</option>
          </select>
          {topics.length > 0 && (
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
            >
              <option value="all">كل المواضيع</option>
              {topics.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          )}
          <div className="ms-auto flex items-center gap-2 text-xs">
            <span className="px-2 py-1 rounded-lg bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-300 font-bold">
              <Trophy className="w-3.5 h-3.5 inline -mt-0.5" /> {score.correct}/{score.total}
            </span>
            <span className="text-slate-400">{idx + 1} / {shuffled.length}</span>
          </div>
        </div>
      )}

      <div className={`card ${compact ? 'p-4' : 'p-6'}`}>
        <div className="flex items-center gap-2 mb-3">
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${DIFF_COLOR[current.difficulty]}`}>
            {DIFF_LABEL[current.difficulty]}
          </span>
          {current.topic && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {current.topic}
            </span>
          )}
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
            {current.points} نقطة
          </span>
        </div>

        <p className="font-bold text-base sm:text-lg leading-relaxed mb-3">{current.question_text}</p>

        {current.image_url && (
          <img src={current.image_url} alt="" className="max-h-64 rounded-xl mb-4 object-contain mx-auto border border-slate-200 dark:border-slate-800" />
        )}

        <div className="space-y-2">
          {options.map((o) => {
            const isSelected = selected === o.key;
            const isCorrect = current.correct_option === o.key;
            let cls = 'border-slate-200 dark:border-slate-800 hover:border-brand-300';
            if (revealed && isCorrect) cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30';
            else if (revealed && isSelected && !isCorrect) cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/30';
            else if (isSelected) cls = 'border-brand-500 bg-brand-50 dark:bg-brand-950/30';
            return (
              <button
                key={o.key}
                onClick={() => !revealed && setSelected(o.key)}
                disabled={revealed}
                className={`w-full text-right p-3 rounded-xl border-2 transition flex items-center gap-3 ${cls}`}
              >
                <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold text-xs flex items-center justify-center shrink-0">
                  {o.key.toUpperCase()}
                </span>
                <span className="flex-1 text-sm">{o.text}</span>
                {revealed && isCorrect && <Check className="w-5 h-5 text-emerald-600" />}
                {revealed && isSelected && !isCorrect && <X className="w-5 h-5 text-rose-600" />}
              </button>
            );
          })}
        </div>

        {revealed && current.explanation && (
          <div className="mt-4 p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-sm">
            <p className="font-bold text-blue-700 dark:text-blue-300 mb-1">الشرح</p>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{current.explanation}</p>
          </div>
        )}

        <div className="mt-4 flex items-center gap-2">
          {!revealed ? (
            <button
              onClick={submit}
              disabled={!selected}
              className="btn-primary px-4 py-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              تحقق من الإجابة
            </button>
          ) : (
            <button onClick={next} className="btn-primary px-4 py-2 text-sm">
              السؤال التالي <ChevronRight className="w-4 h-4" />
            </button>
          )}
          <button onClick={restart} className="btn-ghost px-3 py-2 text-xs">
            <RefreshCw className="w-3.5 h-3.5" /> إعادة
          </button>
          {!showFilters && (
            <span className="ms-auto text-xs text-slate-400">{idx + 1} / {shuffled.length}</span>
          )}
        </div>
      </div>
    </div>
  );
}
