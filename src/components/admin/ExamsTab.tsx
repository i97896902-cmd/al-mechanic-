import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, FileText, Clock, Target, CheckCircle2, Circle, ListOrdered, HelpCircle, Award, BookOpen, GraduationCap, Image as ImageIcon, X, Pencil, ArrowUp, ArrowDown, Loader2, ArrowRight, Settings2 } from 'lucide-react';
import { supabase, type Subject, type Quiz, type Question, type Course, type Lesson } from '../../lib/supabase';

type Props = {
  subjects: Subject[];
  onSaved: () => void;
  showToast: (m: string) => void;
};

type LinkType = 'course' | 'lesson' | 'standalone';

type QuestionForm = {
  prompt: string;
  type: 'mcq' | 'truefalse';
  options: string[];
  correctIndex: number;
  explanation: string;
  formula: string;
  difficulty: string;
  points: string;
  imagePath: string;
};

const EMPTY_QFORM: QuestionForm = {
  prompt: '',
  type: 'mcq',
  options: ['', '', '', ''],
  correctIndex: 0,
  explanation: '',
  formula: '',
  difficulty: 'medium',
  points: '1',
  imagePath: '',
};

export default function ExamsTab({ subjects: _subjects, onSaved, showToast }: Props) {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [questionCounts, setQuestionCounts] = useState<Record<string, number>>({});
  const [questionsByQuiz, setQuestionsByQuiz] = useState<Record<string, Question[]>>({});
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expandedQuiz, setExpandedQuiz] = useState<string | null>(null);
  const [showQuestionForm, setShowQuestionForm] = useState<string | null>(null);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [linkType, setLinkType] = useState<LinkType>('standalone');
  const [linkedCourseId, setLinkedCourseId] = useState('');
  const [linkedLessonId, setLinkedLessonId] = useState('');
  const [timeLimit, setTimeLimit] = useState('10');
  const [passingScore, setPassingScore] = useState('50');
  const [isExam, setIsExam] = useState(false);

  const [qForm, setQForm] = useState<QuestionForm>(EMPTY_QFORM);

  useEffect(() => { loadAll(); }, []);

  const resolveImageUrl = async (path: string) => {
    if (!path || imageUrls[path]) return;
    const { data } = await supabase.storage.from('lecture-attachments').createSignedUrl(path, 3600);
    if (data?.signedUrl) setImageUrls((prev) => ({ ...prev, [path]: data.signedUrl }));
  };

  const loadAll = async () => {
    const [quizRes, courseRes, lessonRes] = await Promise.all([
      supabase.from('quizzes').select('*').order('title', { ascending: true }),
      supabase.from('courses').select('*').order('title', { ascending: true }),
      supabase.from('lessons').select('*').order('title', { ascending: true }),
    ]);
    const quizData = (quizRes.data as Quiz[]) || [];
    setQuizzes(quizData);
    setCourses((courseRes.data as Course[]) || []);
    setLessons((lessonRes.data as Lesson[]) || []);

    if (quizData.length > 0) {
      const { data: qData } = await supabase.from('questions').select('quiz_id');
      const counts: Record<string, number> = {};
      (qData || []).forEach((q: any) => { counts[q.quiz_id] = (counts[q.quiz_id] || 0) + 1; });
      setQuestionCounts(counts);
    }
    setLoading(false);
  };

  const loadQuestionsForQuiz = async (quizId: string) => {
    const { data } = await supabase.from('questions').select('*').eq('quiz_id', quizId).order('order', { ascending: true });
    const list = (data as Question[]) || [];
    setQuestionsByQuiz((prev) => ({ ...prev, [quizId]: list }));
    list.forEach((q) => { if (q.image_url) resolveImageUrl(q.image_url); });
  };

  const handleSave = async () => {
    if (!title.trim()) { showToast('يرجى إدخال عنوان الامتحان'); return; }
    setSaving(true);
    try {
      const insert: any = {
        title: title.trim(),
        description: description.trim() || '',
        time_limit: (parseInt(timeLimit) || 10) * 60,
        passing_score: parseInt(passingScore) || 50,
        is_exam: isExam,
        course_id: linkType === 'course' && linkedCourseId ? linkedCourseId : null,
        lesson_id: linkType === 'lesson' && linkedLessonId ? linkedLessonId : null,
        chapter_id: null,
      };
      const { error } = await supabase.from('quizzes').insert(insert);
      if (error) { showToast('خطأ: ' + error.message); return; }
      showToast('تم إنشاء الامتحان بنجاح');
      setTitle(''); setDescription(''); setLinkType('standalone'); setLinkedCourseId(''); setLinkedLessonId('');
      setTimeLimit('10'); setPassingScore('50'); setIsExam(false);
      setShowForm(false);
      await loadAll();
      onSaved();
    } finally { setSaving(false); }
  };

  const handleDeleteQuiz = async (id: string) => {
    if (!confirm('هل تريد حذف الامتحان وجميع أسئلته؟')) return;
    await supabase.from('questions').delete().eq('quiz_id', id);
    await supabase.from('quizzes').delete().eq('id', id);
    showToast('تم حذف الامتحان');
    await loadAll();
    onSaved();
  };

  const handleToggleExpand = (quizId: string) => {
    if (expandedQuiz === quizId) {
      setExpandedQuiz(null);
      setShowQuestionForm(null);
      setEditingQuestionId(null);
    } else {
      setExpandedQuiz(quizId);
      if (!questionsByQuiz[quizId]) loadQuestionsForQuiz(quizId);
    }
  };

  const resetQForm = () => { setQForm(EMPTY_QFORM); setEditingQuestionId(null); };

  const handleQTypeChange = (type: 'mcq' | 'truefalse') => {
    if (type === 'truefalse') setQForm((p) => ({ ...p, type, options: ['صح', 'خطأ'], correctIndex: 0 }));
    else setQForm((p) => ({ ...p, type, options: ['', '', '', ''], correctIndex: 0 }));
  };

  const handleOptionChange = (index: number, value: string) => {
    setQForm((prev) => {
      const newOptions = [...prev.options];
      newOptions[index] = value;
      return { ...prev, options: newOptions };
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, quizId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { showToast('حجم الصورة يجب أن يكون أقل من 5MB'); return; }
    setUploadingImg(true);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `questions/${quizId}/${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from('lecture-attachments').upload(path, file, { upsert: true, contentType: file.type });
      if (error) { showToast('خطأ في رفع الصورة: ' + error.message); return; }
      setQForm((prev) => ({ ...prev, imagePath: path }));
      await resolveImageUrl(path);
      showToast('تم رفع الصورة');
    } finally {
      setUploadingImg(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const startEditQuestion = (q: Question) => {
    const correctIdx = Array.isArray(q.answer) ? (q.answer as number[])[0] ?? 0 : 0;
    const opts = q.options && q.options.length > 0 ? [...q.options] : ['', '', '', ''];
    while (opts.length < 4 && q.type === 'mcq') opts.push('');
    setQForm({
      prompt: q.prompt || '',
      type: (q.type as 'mcq' | 'truefalse') || 'mcq',
      options: q.type === 'truefalse' ? ['صح', 'خطأ'] : opts,
      correctIndex: correctIdx,
      explanation: q.explanation || '',
      formula: q.formula || '',
      difficulty: q.difficulty || 'medium',
      points: String((q as any).points ?? 1),
      imagePath: q.image_url || '',
    });
    setEditingQuestionId(q.id);
    setShowQuestionForm(q.quiz_id!);
    if (q.image_url) resolveImageUrl(q.image_url);
  };

  const handleSaveQuestion = async (quizId: string) => {
    if (!qForm.prompt.trim()) { showToast('يرجى إدخال نص السؤال'); return; }
    if (qForm.type === 'mcq') {
      const filled = qForm.options.filter((o) => o.trim());
      if (filled.length < 2) { showToast('يرجى إدخال خيارين على الأقل'); return; }
      if (!qForm.options[qForm.correctIndex]?.trim()) { showToast('يرجى تحديد إجابة صحيحة من الخيارات المعبأة'); return; }
    }
    setSavingQuestion(true);
    try {
      const options = qForm.type === 'truefalse' ? ['صح', 'خطأ'] : qForm.options.map((o) => o.trim()).filter((o) => o);
      const points = Math.max(1, parseInt(qForm.points) || 1);
      const payload: any = {
        quiz_id: quizId,
        type: qForm.type,
        prompt: qForm.prompt.trim(),
        image_url: qForm.imagePath || null,
        options,
        answer: [qForm.correctIndex],
        explanation: qForm.explanation.trim() || null,
        difficulty: qForm.difficulty,
        formula: qForm.formula.trim() || null,
        points,
      };

      if (editingQuestionId) {
        const { error } = await supabase.from('questions').update(payload).eq('id', editingQuestionId);
        if (error) { showToast('خطأ: ' + error.message); return; }
        showToast('تم تحديث السؤال');
      } else {
        const { count } = await supabase.from('questions').select('*', { count: 'exact', head: true }).eq('quiz_id', quizId);
        payload.order = (count || 0) + 1;
        const { error } = await supabase.from('questions').insert(payload);
        if (error) { showToast('خطأ: ' + error.message); return; }
        showToast('تمت إضافة السؤال');
        setQuestionCounts((prev) => ({ ...prev, [quizId]: (prev[quizId] || 0) + 1 }));
      }
      resetQForm();
      setShowQuestionForm(null);
      await loadQuestionsForQuiz(quizId);
      onSaved();
    } finally { setSavingQuestion(false); }
  };

  const handleDeleteQuestion = async (quizId: string, questionId: string) => {
    if (!confirm('حذف السؤال؟')) return;
    await supabase.from('questions').delete().eq('id', questionId);
    // resequence
    const remaining = (questionsByQuiz[quizId] || []).filter((q) => q.id !== questionId);
    await Promise.all(remaining.map((q, i) => supabase.from('questions').update({ order: i + 1 }).eq('id', q.id)));
    await loadQuestionsForQuiz(quizId);
    setQuestionCounts((prev) => ({ ...prev, [quizId]: Math.max((prev[quizId] || 1) - 1, 0) }));
    showToast('تم حذف السؤال');
    onSaved();
  };

  const moveQuestion = async (quizId: string, index: number, direction: -1 | 1) => {
    const list = [...(questionsByQuiz[quizId] || [])];
    const swap = index + direction;
    if (swap < 0 || swap >= list.length) return;
    [list[index], list[swap]] = [list[swap], list[index]];
    setQuestionsByQuiz((prev) => ({ ...prev, [quizId]: list }));
    setReorderingId(list[index].id);
    try {
      await Promise.all(list.map((q, i) => supabase.from('questions').update({ order: i + 1 }).eq('id', q.id)));
      onSaved();
    } finally { setReorderingId(null); }
  };

  const formatTimeLimit = (seconds: number) => `${Math.round(seconds / 60)} دقيقة`;

  const getQuizLinkLabel = (quiz: Quiz) => {
    if (quiz.course_id) return courses.find((c) => c.id === quiz.course_id)?.title || 'كورس محذوف';
    if (quiz.lesson_id) return lessons.find((l) => l.id === quiz.lesson_id)?.title || 'درس محذوف';
    return 'مستقل';
  };

  const getQuizLinkIcon = (quiz: Quiz) => quiz.course_id ? GraduationCap : quiz.lesson_id ? BookOpen : FileText;

  const DIFFICULTY_LABELS: Record<string, string> = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };
  const DIFFICULTY_COLORS: Record<string, string> = {
    easy: 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300',
    medium: 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300',
    hard: 'bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-300',
  };

  const currentQuiz = expandedQuiz ? quizzes.find((q) => q.id === expandedQuiz) : null;

  // ============ Focused "Questions Manager" view ============
  if (currentQuiz) {
    const LinkIcon = getQuizLinkIcon(currentQuiz);
    const quiz = currentQuiz;
    const quizQuestions = questionsByQuiz[quiz.id] || [];
    const totalPoints = quizQuestions.reduce((sum, q) => sum + ((q as any).points || 1), 0);
    return (
      <div className="space-y-4 animate-fade-in">
        <button onClick={() => { setExpandedQuiz(null); setShowQuestionForm(null); setEditingQuestionId(null); }}
          className="btn-ghost px-3 py-2 text-xs font-semibold">
          <ArrowRight className="w-4 h-4" /> رجوع لقائمة الامتحانات
        </button>

        <div className="card p-5">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <Settings2 className="w-5 h-5 text-brand-500" />
                <h2 className="font-bold text-base">إدارة أسئلة: {quiz.title}</h2>
                {quiz.is_exam ? (
                  <span className="badge bg-accent-100 dark:bg-accent-900/40 text-accent-700 dark:text-accent-300 text-[9px]"><Award className="w-2.5 h-2.5" /> امتحان</span>
                ) : (
                  <span className="badge bg-brand-100 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 text-[9px]"><FileText className="w-2.5 h-2.5" /> اختبار</span>
                )}
              </div>
              {quiz.description && <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">{quiz.description}</p>}
              <div className="flex items-center gap-3 flex-wrap text-[11px] text-slate-500">
                <span className="flex items-center gap-1"><LinkIcon className="w-3 h-3" /> {getQuizLinkLabel(quiz)}</span>
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {formatTimeLimit(quiz.time_limit || 600)}</span>
                <span className="flex items-center gap-1"><Target className="w-3 h-3" /> نجاح {quiz.passing_score || 50}%</span>
                <span className="flex items-center gap-1"><HelpCircle className="w-3 h-3" /> {quizQuestions.length} سؤال</span>
                {totalPoints > 0 && <span className="flex items-center gap-1"><Award className="w-3 h-3" /> {totalPoints} درجة</span>}
              </div>
            </div>
            <button onClick={() => {
              if (showQuestionForm === quiz.id) { setShowQuestionForm(null); resetQForm(); }
              else { setShowQuestionForm(quiz.id); resetQForm(); }
            }} className="btn-primary px-4 py-2 text-sm">
              <Plus className="w-4 h-4" /> {showQuestionForm === quiz.id && !editingQuestionId ? 'إلغاء' : 'إضافة سؤال جديد'}
            </button>
          </div>
        </div>

        {showQuestionForm === quiz.id && (
          <div className="card p-5 space-y-3 animate-slide-up border-2 border-brand-200 dark:border-brand-800">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-brand-700 dark:text-brand-300">
                {editingQuestionId ? '✏️ تعديل السؤال' : '➕ سؤال جديد'}
              </p>
              {editingQuestionId && (
                <button onClick={() => { resetQForm(); setShowQuestionForm(null); }} className="text-xs text-slate-500 hover:text-slate-700">إلغاء التعديل</button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">نص السؤال *</label>
              <textarea value={qForm.prompt} onChange={(e) => setQForm((prev) => ({ ...prev, prompt: e.target.value }))} placeholder="اكتب نص السؤال هنا..." className="input min-h-[70px]" />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">صورة السؤال (اختياري)</label>
              {qForm.imagePath ? (
                <div className="relative inline-block">
                  {imageUrls[qForm.imagePath] ? (
                    <img src={imageUrls[qForm.imagePath]} alt="preview" className="max-h-40 rounded-lg border border-slate-200 dark:border-slate-700" />
                  ) : (
                    <div className="w-40 h-24 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center"><Loader2 className="w-4 h-4 animate-spin text-slate-400" /></div>
                  )}
                  <button onClick={() => setQForm((prev) => ({ ...prev, imagePath: '' }))} className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center shadow">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => fileRef.current?.click()} disabled={uploadingImg}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 hover:border-brand-400 hover:text-brand-600 transition">
                  {uploadingImg ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
                  {uploadingImg ? 'جاري الرفع...' : 'رفع صورة (اختياري، أقل من 5MB)'}
                </button>
              )}
              <input ref={fileRef} type="file" accept="image/*" onChange={(e) => handleImageUpload(e, quiz.id)} className="hidden" />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">نوع السؤال</label>
              <div className="flex gap-2">
                <button type="button" onClick={() => handleQTypeChange('mcq')} className={`flex-1 px-3 py-2 rounded-xl border transition font-semibold text-xs ${qForm.type === 'mcq' ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300' : 'border-slate-200 dark:border-slate-700 text-slate-500'}`}>اختيار من متعدد</button>
                <button type="button" onClick={() => handleQTypeChange('truefalse')} className={`flex-1 px-3 py-2 rounded-xl border transition font-semibold text-xs ${qForm.type === 'truefalse' ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300' : 'border-slate-200 dark:border-slate-700 text-slate-500'}`}>صح / خطأ</button>
              </div>
            </div>

            {qForm.type === 'mcq' ? (
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">الخيارات (اضغط الدائرة لتحديد الإجابة الصحيحة) *</label>
                <div className="space-y-2">
                  {qForm.options.map((opt, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <button type="button" onClick={() => setQForm((prev) => ({ ...prev, correctIndex: i }))} className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center">
                        {qForm.correctIndex === i ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <Circle className="w-5 h-5 text-slate-300" />}
                      </button>
                      <input value={opt} onChange={(e) => handleOptionChange(i, e.target.value)} placeholder={`الخيار ${i + 1}`} className="input text-sm flex-1" />
                      {qForm.options.length > 2 && (
                        <button type="button" onClick={() => setQForm((prev) => {
                          const opts = prev.options.filter((_, idx) => idx !== i);
                          const ci = prev.correctIndex === i ? 0 : (prev.correctIndex > i ? prev.correctIndex - 1 : prev.correctIndex);
                          return { ...prev, options: opts, correctIndex: Math.min(ci, opts.length - 1) };
                        })} className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition" title="حذف الخيار">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => setQForm((prev) => ({ ...prev, options: [...prev.options, ''] }))}
                  className="mt-2 text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" /> إضافة خيار آخر
                </button>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">الإجابة الصحيحة</label>
                <div className="flex gap-3">
                  {['صح', 'خطأ'].map((label, i) => (
                    <button key={label} type="button" onClick={() => setQForm((prev) => ({ ...prev, correctIndex: i }))} className={`flex-1 px-4 py-2.5 rounded-xl border transition font-semibold text-sm ${qForm.correctIndex === i ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300' : 'border-slate-200 dark:border-slate-700 text-slate-500'}`}>{label}</button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">الدرجة *</label>
                <input value={qForm.points} onChange={(e) => setQForm((prev) => ({ ...prev, points: e.target.value }))} type="number" min="1" className="input" dir="ltr" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">الصعوبة</label>
                <select value={qForm.difficulty} onChange={(e) => setQForm((prev) => ({ ...prev, difficulty: e.target.value }))} className="input">
                  <option value="easy">سهل</option>
                  <option value="medium">متوسط</option>
                  <option value="hard">صعب</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">صيغة (اختياري)</label>
                <input value={qForm.formula} onChange={(e) => setQForm((prev) => ({ ...prev, formula: e.target.value }))} placeholder="F = ma" className="input" dir="ltr" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">الشرح (اختياري)</label>
              <textarea value={qForm.explanation} onChange={(e) => setQForm((prev) => ({ ...prev, explanation: e.target.value }))} placeholder="شرح الإجابة..." className="input min-h-[50px]" />
            </div>

            <button onClick={() => handleSaveQuestion(quiz.id)} disabled={savingQuestion} className="btn-primary w-full py-2.5">
              {savingQuestion ? 'جاري الحفظ...' : (editingQuestionId ? 'تحديث السؤال' : 'حفظ السؤال')}
            </button>
          </div>
        )}

        <div className="card p-5">
          <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 mb-3">
            <ListOrdered className="w-4 h-4" /> قائمة الأسئلة ({quizQuestions.length})
          </h4>
          {quizQuestions.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">لا توجد أسئلة بعد. اضغط "إضافة سؤال جديد" لإنشاء أول سؤال.</p>
          ) : (
            <div className="space-y-2">
              {quizQuestions.map((q, qi) => (
                <div key={q.id} className={`rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 transition ${editingQuestionId === q.id ? 'ring-2 ring-brand-400' : ''}`}>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-bold text-slate-400">#{qi + 1}</span>
                      <span className="badge bg-brand-100 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 text-[9px]">
                        {q.type === 'mcq' ? 'اختيار' : 'صح/خطأ'}
                      </span>
                      <span className="badge bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-[9px]">
                        <Award className="w-2.5 h-2.5" /> {(q as any).points || 1} درجة
                      </span>
                      {q.difficulty && (
                        <span className={`badge text-[9px] ${DIFFICULTY_COLORS[q.difficulty] || DIFFICULTY_COLORS.medium}`}>
                          {DIFFICULTY_LABELS[q.difficulty] || q.difficulty}
                        </span>
                      )}
                      {q.formula && (
                        <span className="badge bg-purple-100 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 text-[9px] font-mono" dir="ltr">{q.formula}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button onClick={() => moveQuestion(quiz.id, qi, -1)} disabled={qi === 0 || reorderingId === q.id} className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-950/30 transition disabled:opacity-30" title="تحريك لأعلى">
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => moveQuestion(quiz.id, qi, 1)} disabled={qi === quizQuestions.length - 1 || reorderingId === q.id} className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-950/30 transition disabled:opacity-30" title="تحريك لأسفل">
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => startEditQuestion(q)} className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-950/30 transition" title="تعديل">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleDeleteQuestion(quiz.id, q.id)} className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition" title="حذف">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs font-semibold mb-2 whitespace-pre-wrap">{q.prompt}</p>
                  {q.image_url && imageUrls[q.image_url] && (
                    <img src={imageUrls[q.image_url]} alt="سؤال" className="max-h-32 rounded-lg border border-slate-200 dark:border-slate-700 mb-2" />
                  )}
                  {q.options && q.options.length > 0 && (
                    <div className="space-y-1">
                      {q.options.map((opt: string, oi: number) => {
                        const isCorrect = (q.answer || []).includes(oi);
                        return (
                          <div key={oi} className={`flex items-center gap-2 text-xs px-2.5 py-1.5 rounded-lg ${isCorrect ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'}`}>
                            {isCorrect ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> : <Circle className="w-3.5 h-3.5 text-slate-300 shrink-0" />}
                            <span>{opt}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {q.explanation && <p className="text-[10px] text-slate-400 mt-2 italic">الشرح: {q.explanation}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============ Quizzes list view ============
  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-sm flex items-center gap-2">
          <Award className="w-4 h-4 text-brand-500" /> إدارة الامتحانات والأسئلة
        </h2>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary px-4 py-2 text-sm">
          <Plus className="w-4 h-4" /> {showForm ? 'إغلاق' : 'إنشاء امتحان'}
        </button>
      </div>

      {showForm && (
        <div className="card p-5 space-y-4 animate-slide-up">
          <h3 className="font-bold text-sm">إنشاء امتحان / اختبار جديد</h3>
          <div>
            <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">عنوان الامتحان *</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: امتحان الفصل الأول — الميكانيكا" className="input" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">وصف الامتحان</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="وصف مختصر..." className="input min-h-[60px]" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">ربط بـ</label>
            <div className="flex gap-2 mb-3">
              {([['course', GraduationCap, 'كورس'], ['lesson', BookOpen, 'درس'], ['standalone', FileText, 'مستقل']] as const).map(([val, Icon, label]) => (
                <button key={val} type="button" onClick={() => setLinkType(val)}
                  className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border transition font-semibold text-xs ${linkType === val ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300' : 'border-slate-200 dark:border-slate-700 text-slate-500'}`}>
                  <Icon className="w-4 h-4" /> {label}
                </button>
              ))}
            </div>
            {linkType === 'course' && (
              <select value={linkedCourseId} onChange={(e) => setLinkedCourseId(e.target.value)} className="input">
                <option value="">اختر الكورس</option>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            )}
            {linkType === 'lesson' && (
              <select value={linkedLessonId} onChange={(e) => setLinkedLessonId(e.target.value)} className="input">
                <option value="">اختر الدرس</option>
                {lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
              </select>
            )}
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">الوقت (بالدقائق)</label>
              <input value={timeLimit} onChange={(e) => setTimeLimit(e.target.value)} type="number" min="1" className="input" dir="ltr" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">درجة النجاح (%)</label>
              <input value={passingScore} onChange={(e) => setPassingScore(e.target.value)} type="number" min="0" max="100" className="input" dir="ltr" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={isExam} onChange={(e) => setIsExam(e.target.checked)} className="w-4 h-4 accent-brand-500" />
            <span>امتحان (بدلاً من اختبار عادي)</span>
          </label>
          <button onClick={handleSave} disabled={saving} className="btn-primary w-full py-2.5">
            {saving ? 'جاري الحفظ...' : 'حفظ الامتحان'}
          </button>
        </div>
      )}

      {loading ? (
        <div className="card p-8 text-center text-sm text-slate-400">جاري التحميل...</div>
      ) : quizzes.length === 0 ? (
        <div className="card p-8 text-center text-sm text-slate-400">
          <Award className="w-10 h-10 mx-auto mb-2 text-slate-300" />
          لا توجد امتحانات بعد. اضغط "إنشاء امتحان" لإنشاء أول امتحان.
        </div>
      ) : (
        <div className="space-y-3">
          {quizzes.map((quiz) => {
            const LinkIcon = getQuizLinkIcon(quiz);
            return (
              <div key={quiz.id} className="card overflow-hidden">
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-bold text-sm">{quiz.title}</h3>
                        {quiz.is_exam ? (
                          <span className="badge bg-accent-100 dark:bg-accent-900/40 text-accent-700 dark:text-accent-300 text-[9px]"><Award className="w-2.5 h-2.5" /> امتحان</span>
                        ) : (
                          <span className="badge bg-brand-100 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 text-[9px]"><FileText className="w-2.5 h-2.5" /> اختبار</span>
                        )}
                      </div>
                      {quiz.description && <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-2">{quiz.description}</p>}
                      <div className="flex items-center gap-3 flex-wrap text-[10px] text-slate-400">
                        <span className="flex items-center gap-1"><LinkIcon className="w-3 h-3" /> {getQuizLinkLabel(quiz)}</span>
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {formatTimeLimit(quiz.time_limit || 600)}</span>
                        <span className="flex items-center gap-1"><Target className="w-3 h-3" /> نجاح {quiz.passing_score || 50}%</span>
                        <span className="flex items-center gap-1"><HelpCircle className="w-3 h-3" /> {questionCounts[quiz.id] || 0} سؤال</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => handleToggleExpand(quiz.id)} className="btn-primary px-3 py-2 text-xs font-semibold">
                        <Settings2 className="w-3.5 h-3.5" /> إدارة الأسئلة
                      </button>
                      <button onClick={() => handleDeleteQuiz(quiz.id)} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition shrink-0">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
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
