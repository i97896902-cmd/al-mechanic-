import { useEffect, useState, useCallback } from 'react';
import { ChevronRight, Clock, CheckCircle2, XCircle, Trophy, RotateCcw, ArrowRight, Zap, Award, Timer, Sigma } from 'lucide-react';
import { supabase, type Quiz, type Question } from '../lib/supabase';
import { useStudentAuth } from '../lib/student-auth';
import { formatDuration } from '../lib/utils';
import { awardPoints } from '../lib/points';

type Props = {
  quizId: string;
  onBack: () => void;
};

type Phase = 'intro' | 'taking' | 'result';

export default function QuizPage({ quizId, onBack }: Props) {
  const { student } = useStudentAuth();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [phase, setPhase] = useState<Phase>('intro');
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<number, any>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data: q } = await supabase.from('quizzes').select('*').eq('id', quizId).maybeSingle();
        setQuiz(q as Quiz);
        const { data: qs } = await supabase.from('questions').select('*').eq('quiz_id', quizId).order('order', { ascending: true });
        setQuestions((qs as Question[]) || []);
        if (q) setTimeLeft(q.time_limit);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [quizId]);

  // Timer
  useEffect(() => {
    if (phase !== 'taking' || !quiz?.time_limit) return;
    if (timeLeft <= 0) { submitQuiz(); return; }
    const t = setTimeout(() => setTimeLeft((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, timeLeft, quiz]);

  const submitQuiz = useCallback(async () => {
    setSubmitting(true);
    let score = 0;
    questions.forEach((q, i) => {
      if (isCorrect(q, answers[i])) score++;
    });
    const total = questions.length;
    const timeTaken = (quiz?.time_limit || 0) - timeLeft;

    try {
      const answersJson = questions.map((q, i) => ({
        questionId: q.id,
        answer: answers[i],
        correct: isCorrect(q, answers[i]),
      }));
      await supabase.from('quiz_attempts').insert({
        quiz_id: quizId,
        score,
        total,
        time_taken: timeTaken,
        answers: answersJson,
        student_id: student?.id || null,
      });

      // Update stats: XP + quizzes_taken (scoped to current student)
      if (student?.id) {
        const xpGain = score * 50;
        const { data: stats } = await supabase.from('stats').select('*').eq('student_id', student.id).maybeSingle();
        if (stats) {
          const newLevel = Math.floor((stats.xp + xpGain) / 500) + 1;
          await supabase.from('stats').update({
            xp: stats.xp + xpGain,
            level: newLevel,
            quizzes_taken: stats.quizzes_taken + 1,
          }).eq('student_id', student.id);
        } else {
          await supabase.from('stats').insert({
            student_id: student.id,
            xp: score * 50,
            level: 1,
            quizzes_taken: 1,
          });
        }

        // Reward points (deduplicated per quiz on the server)
        const basePoints = 10 + score * 5;
        await awardPoints('quiz_attempt', basePoints, quizId, 'حل الامتحان');
        const pct = total > 0 ? Math.round((score / total) * 100) : 0;
        if (pct >= 90) {
          await awardPoints('quiz_high_score', 50, quizId, 'أداء متميز في الامتحان');
        }
      }

    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
      setPhase('result');
    }
  }, [answers, questions, quiz, quizId, timeLeft]);

  const startQuiz = () => { setPhase('taking'); setCurrent(0); setAnswers({}); };

  const selectAnswer = (val: any) => {
    setAnswers((prev) => ({ ...prev, [current]: val }));
  };

  const next = () => {
    if (current < questions.length - 1) setCurrent((c) => c + 1);
    else submitQuiz();
  };

  const prev = () => {
    if (current > 0) setCurrent((c) => c - 1);
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6">
        <div className="animate-pulse bg-slate-200 dark:bg-slate-800 rounded-2xl h-64" />
      </div>
    );
  }

  if (!quiz) return null;

  // INTRO
  if (phase === 'intro') {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 pb-20 md:pb-6 animate-fade-in">
        <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-600 dark:hover:text-brand-400 transition font-semibold mb-4">
          <ChevronRight className="w-4 h-4" /> رجوع
        </button>

        <div className="card p-6 text-center bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-950/30 dark:to-slate-900 border-emerald-200 dark:border-emerald-900/50">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-emerald-500/30">
            {quiz.is_exam ? <Timer className="w-8 h-8 text-white" /> : <Trophy className="w-8 h-8 text-white" />}
          </div>
          <h1 className="font-display font-bold text-xl mb-1">{quiz.title}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">{quiz.description || 'اختبر فهمك للدرس'}</p>
          {quiz.is_exam && <span className="badge bg-red-100 dark:bg-red-950/50 text-red-700 dark:text-red-300 mb-3">امتحان — درجة النجاح {quiz.passing_score}%</span>}

          <div className="grid grid-cols-3 gap-3 mb-6">
            <div className="rounded-xl bg-white dark:bg-slate-800 p-3">
              <p className="text-xs text-slate-400">الأسئلة</p>
              <p className="font-display font-bold text-xl">{questions.length}</p>
            </div>
            <div className="rounded-xl bg-white dark:bg-slate-800 p-3">
              <p className="text-xs text-slate-400">الوقت</p>
              <p className="font-display font-bold text-xl">{formatDuration(quiz.time_limit)}</p>
            </div>
            <div className="rounded-xl bg-white dark:bg-slate-800 p-3">
              <p className="text-xs text-slate-400">النقاط</p>
              <p className="font-display font-bold text-xl text-accent-500">{questions.length * 50}</p>
            </div>
          </div>

          <button onClick={startQuiz} className="btn-primary w-full py-3 text-base">
            {quiz.is_exam ? 'بدء الامتحان' : 'ابدأ الاختبار'} <ArrowRight className="w-5 h-5 rotate-180" />
          </button>
        </div>
      </div>
    );
  }

  // RESULT
  if (phase === 'result') {
    const score = questions.filter((q, i) => isCorrect(q, answers[i])).length;
    const total = questions.length;
    const pct = Math.round((score / total) * 100);
    const xpGain = score * 50;
    const passed = pct >= (quiz.passing_score || 50);

    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 pb-20 md:pb-6 animate-fade-in space-y-4">
        <div className={`card p-6 text-center ${passed ? 'bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-950/30 dark:to-slate-900 border-emerald-200 dark:border-emerald-900/50' : 'bg-gradient-to-br from-red-50 to-white dark:from-red-950/30 dark:to-slate-900 border-red-200 dark:border-red-900/50'}`}>
          <div className={`w-20 h-20 rounded-full ${passed ? 'bg-emerald-500' : 'bg-red-500'} flex items-center justify-center mx-auto mb-4 shadow-lg`}>
            {passed ? <Trophy className="w-10 h-10 text-white" /> : <XCircle className="w-10 h-10 text-white" />}
          </div>
          <h1 className="font-display font-bold text-2xl mb-1">{passed ? 'أحسنت!' : 'حاول مرة أخرى'}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">أجبت بشكل صحيح على {score} من {total} أسئلة</p>

          <div className="flex items-center justify-center gap-2 mb-4">
            <div className={`font-display font-bold text-5xl ${passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>{pct}%</div>
          </div>

          <div className="flex items-center justify-center gap-2 text-sm font-semibold text-accent-600 dark:text-accent-400">
            <Zap className="w-4 h-4" /> +{xpGain} XP
          </div>
        </div>

        {/* Review answers */}
        <div className="space-y-3">
          <h2 className="font-bold text-sm flex items-center gap-2 px-1">
            <Award className="w-4 h-4 text-brand-500" /> مراجعة الإجابات
          </h2>
          {questions.map((q, i) => {
            const correct = isCorrect(q, answers[i]);
            const userAns = answers[i];
            return (
              <div key={q.id} className={`card p-4 border-r-4 ${correct ? 'border-r-emerald-500' : 'border-r-red-500'}`}>
                <div className="flex items-start gap-2 mb-2">
                  {correct ? <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" /> : <XCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />}
                  <div className="flex-1">
                    <p className="font-semibold text-sm mb-1">{i + 1}. {q.prompt}</p>
                    {q.type === 'mcq' || q.type === 'truefalse' ? (
                      <div className="space-y-1">
                        {q.options.map((opt, oi) => {
                          const isUser = userAns === oi;
                          const isAnswer = q.answer[0] === oi;
                          return (
                            <div key={oi} className={`text-xs px-2.5 py-1.5 rounded-lg flex items-center gap-2 ${
                              isAnswer ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 font-semibold' :
                              isUser ? 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300' :
                              'text-slate-500 dark:text-slate-400'
                            }`}>
                              <span>{opt}</span>
                              {isAnswer && <CheckCircle2 className="w-3.5 h-3.5 mr-auto" />}
                              {isUser && !isAnswer && <XCircle className="w-3.5 h-3.5 mr-auto" />}
                            </div>
                          );
                        })}
                      </div>
                    ) : q.type === 'ordering' ? (
                      <div className="text-xs space-y-1">
                        <p className="text-slate-500">ترتيبك: {Array.isArray(userAns) ? userAns.map((idx: number) => q.options[idx]).join(' ← ') : 'لم تجب'}</p>
                        <p className="text-emerald-600 dark:text-emerald-400 font-semibold">الصحيح: {q.options.map((_, oi) => q.options[q.answer[oi] ?? oi]).join(' ← ')}</p>
                      </div>
                    ) : null}
                    {q.formula && (
                      <div className="mt-2 p-2.5 rounded-lg bg-brand-50 dark:bg-brand-950/30 text-xs text-brand-700 dark:text-brand-300">
                        <span className="font-bold">القانون: </span><code className="font-mono" dir="ltr">{q.formula}</code>
                      </div>
                    )}
                    {q.explanation && (
                      <div className="mt-2 p-2.5 rounded-lg bg-brand-50 dark:bg-brand-950/30 text-xs text-brand-700 dark:text-brand-300">
                        <span className="font-bold">شرح خطوات الحل: </span>{q.explanation}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex gap-3">
          <button onClick={() => { setPhase('intro'); setCurrent(0); setAnswers({}); if (quiz) setTimeLeft(quiz.time_limit); }} className="btn-ghost flex-1 py-2.5 border border-slate-200 dark:border-slate-700">
            <RotateCcw className="w-4 h-4" /> إعادة
          </button>
          <button onClick={onBack} className="btn-primary flex-1 py-2.5">
            تم
          </button>
        </div>
      </div>
    );
  }

  // TAKING
  const q = questions[current];
  const answered = answers[current] !== undefined;
  const progress = ((current + (answered ? 1 : 0)) / questions.length) * 100;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 pb-20 md:pb-6 animate-fade-in space-y-4">
      {/* Header with timer */}
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="text-sm text-slate-500 hover:text-red-500 transition font-semibold">
          إنهاء
        </button>
        {quiz.time_limit > 0 && (
          <div className={`flex items-center gap-1.5 font-mono font-bold text-sm px-3 py-1.5 rounded-xl ${timeLeft < 60 ? 'bg-red-100 text-red-600 dark:bg-red-950/40 dark:text-red-400 animate-pulse' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
            <Clock className="w-4 h-4" />
            {formatDuration(timeLeft)}
          </div>
        )}
      </div>

      {/* Progress bar */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-semibold text-slate-500">السؤال {current + 1} من {questions.length}</span>
          <span className="text-xs text-slate-400">{Math.round(progress)}%</span>
        </div>
        <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div className="h-full bg-brand-500 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Question */}
      <div className="card p-5 animate-slide-up" key={current}>
        <div className="flex items-center gap-2 mb-3">
          <span className="badge bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {q.type === 'mcq' ? 'اختيار من متعدد' : q.type === 'truefalse' ? 'صح وخطأ' : 'ترتيب'}
          </span>
          <span className={`badge ${q.difficulty === 'easy' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' : q.difficulty === 'hard' ? 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'}`}>
            {q.difficulty === 'easy' ? 'سهل' : q.difficulty === 'hard' ? 'صعب' : 'متوسط'}
          </span>
        </div>

        <h2 className="font-display font-bold text-lg mb-4">{q.prompt}</h2>

        {q.formula && (
          <div className="mb-4 p-3 rounded-xl bg-brand-50 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800">
            <div className="flex items-center gap-2 mb-1">
              <Sigma className="w-4 h-4 text-brand-500" />
              <span className="text-xs font-semibold text-brand-600 dark:text-brand-400">القانون</span>
            </div>
            <code className="font-mono text-sm text-brand-700 dark:text-brand-300" dir="ltr">{q.formula}</code>
          </div>
        )}

        {q.image_url && <img src={q.image_url} alt="مسألة" className="rounded-xl mb-4 max-h-64 object-cover w-full" />}

        {q.type === 'ordering' ? (
          <OrderingQuestion question={q} value={answers[current]} onChange={selectAnswer} />
        ) : (
          <div className="space-y-2">
            {q.options.map((opt, oi) => {
              const selected = answers[current] === oi;
              return (
                <button
                  key={oi}
                  onClick={() => selectAnswer(oi)}
                  className={`w-full p-3.5 rounded-xl border-2 text-right font-semibold text-sm transition-all flex items-center gap-3 ${
                    selected
                      ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                      : 'border-slate-200 dark:border-slate-700 hover:border-brand-300 dark:hover:border-brand-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition ${
                    selected ? 'border-brand-500 bg-brand-500' : 'border-slate-300 dark:border-slate-600'
                  }`}>
                    {selected && <div className="w-2.5 h-2.5 rounded-full bg-white" />}
                  </div>
                  {opt}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Nav */}
      <div className="flex items-center justify-between gap-3">
        <button onClick={prev} disabled={current === 0} className="btn-ghost px-4 py-2.5 disabled:opacity-30">
          <ChevronRight className="w-4 h-4" /> السابق
        </button>
        <div className="flex gap-1.5">
          {questions.map((_, i) => (
            <div key={i} className={`w-2 h-2 rounded-full transition ${i === current ? 'bg-brand-500 w-6' : answers[i] !== undefined ? 'bg-brand-300 dark:bg-brand-700' : 'bg-slate-200 dark:bg-slate-700'}`} />
          ))}
        </div>
        <button onClick={next} disabled={!answered || submitting} className="btn-primary px-4 py-2.5">
          {current === questions.length - 1 ? (submitting ? 'جاري التصحيح...' : 'إنهاء') : 'التالي'} <ChevronRight className="w-4 h-4 rotate-180" />
        </button>
      </div>
    </div>
  );
}

function OrderingQuestion({ question, value, onChange }: { question: Question; value: any; onChange: (v: any) => void }) {
  const [order, setOrder] = useState<number[]>(value || question.options.map((_, i) => i));

  useEffect(() => {
    onChange(order);
  }, [order]);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length) return;
    const next = [...order];
    [next[from], next[to]] = [next[to], next[from]];
    setOrder(next);
  };

  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">رتب العناصر بالترتيب الصحيح:</p>
      {order.map((optIdx, pos) => (
        <div key={pos} className="flex items-center gap-2 p-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
          <div className="w-7 h-7 rounded-lg bg-brand-500 text-white font-bold flex items-center justify-center shrink-0 text-sm">
            {pos + 1}
          </div>
          <span className="flex-1 text-sm font-semibold">{question.options[optIdx]}</span>
          <div className="flex flex-col gap-0.5">
            <button onClick={() => move(pos, pos - 1)} className="w-6 h-5 rounded flex items-center justify-center text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition disabled:opacity-30" disabled={pos === 0}>
              ▲
            </button>
            <button onClick={() => move(pos, pos + 1)} className="w-6 h-5 rounded flex items-center justify-center text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition disabled:opacity-30" disabled={pos === order.length - 1}>
              ▼
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function isCorrect(q: Question, userAns: any): boolean {
  if (userAns === undefined || userAns === null) return false;
  if (q.type === 'mcq' || q.type === 'truefalse') {
    return userAns === q.answer[0];
  }
  if (q.type === 'ordering') {
    if (!Array.isArray(userAns)) return false;
    return userAns.length === q.answer.length && userAns.every((v: any, i: number) => v === q.answer[i]);
  }
  return false;
}
