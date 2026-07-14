import { useEffect, useState, useRef } from 'react';
import { Plus, Trash2, Play, Link2, Upload, Paperclip, Loader2, ArrowUp, ArrowDown, Video, FileText, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { supabase, type Subject, type Course, type Lesson, type Chapter } from '../../lib/supabase';

type Props = {
  subjects: Subject[];
  onSaved: () => void;
  showToast: (m: string) => void;
};

type VideoSourceMode = 'url' | 'upload';
type UploadStatus = 'idle' | 'uploading' | 'done' | 'error';

export default function VideosTab({ subjects, onSaved, showToast }: Props) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [courseLessons, setCourseLessons] = useState<{ lesson: Lesson; order: number; cl_id: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedChapter, setSelectedChapter] = useState('');
  const [videoMode, setVideoMode] = useState<VideoSourceMode>('url');
  const [videoUrl, setVideoUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [duration, setDuration] = useState('');

  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>('idle');
  const [uploadedFilePath, setUploadedFilePath] = useState('');
  const simulateRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [uploadingAttachment, setUploadingAttachment] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: courseData } = await supabase.from('courses').select('*').order('title', { ascending: true });
      const cs = (courseData as Course[]) || [];
      setCourses(cs);
      if (cs.length > 0 && !selectedCourseId) setSelectedCourseId(cs[0].id);
      const { data: chapData } = await supabase.from('chapters').select('*').order('order', { ascending: true });
      setChapters((chapData as Chapter[]) || []);
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (!selectedCourseId) { setCourseLessons([]); return; }
    loadCourseLessons(selectedCourseId);
  }, [selectedCourseId]);

  const loadCourseLessons = async (courseId: string) => {
    const { data: clData } = await supabase.from('course_lessons').select('id, lesson_id, order').eq('course_id', courseId).order('order', { ascending: true });
    if (!clData || clData.length === 0) { setCourseLessons([]); return; }
    const lessonIds = (clData as any[]).map((cl) => cl.lesson_id);
    const { data: lessonData } = await supabase.from('lessons').select('*').in('id', lessonIds);
    const lessonMap: Record<string, Lesson> = {};
    (lessonData as Lesson[] || []).forEach((l) => { lessonMap[l.id] = l; });
    const result = (clData as any[]).map((cl) => ({
      lesson: lessonMap[cl.lesson_id],
      order: cl.order,
      cl_id: cl.id,
    })).filter((item) => item.lesson);
    setCourseLessons(result);
  };

  const formatDuration = (seconds: number) => {
    if (!seconds || seconds <= 0) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  const handleVideoFileSelect = (file: File) => {
    setUploadFile(file);
    setUploadProgress(0);
    setUploadStatus('idle');
    setUploadedFilePath('');
  };

  const startVideoUpload = async (): Promise<string | null> => {
    if (!uploadFile) return null;
    setUploadStatus('uploading');
    setUploadProgress(0);

    const ext = uploadFile.name.split('.').pop() || 'mp4';
    const filePath = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    let usingSimulated = false;
    let uploadPromise: Promise<any>;

    try {
      const uploadArgs: any = { cacheControl: '3600', upsert: false };
      uploadArgs.onUploadProgress = (event: any) => {
        if (event && event.loaded && event.total) {
          const pct = Math.round((event.loaded / event.total) * 100);
          setUploadProgress(pct);
        }
      };
      uploadPromise = supabase.storage.from('lecture-videos').upload(filePath, uploadFile, uploadArgs);
    } catch {
      usingSimulated = true;
      uploadPromise = supabase.storage.from('lecture-videos').upload(filePath, uploadFile, { cacheControl: '3600', upsert: false });
    }

    if (usingSimulated || true) {
      let simPct = 0;
      simulateRef.current = setInterval(() => {
        simPct = Math.min(simPct + Math.random() * 8 + 2, 92);
        setUploadProgress((prev) => (prev < 90 ? Math.round(simPct) : prev));
      }, 400);
    }

    try {
      const { error } = await uploadPromise;
      if (simulateRef.current) { clearInterval(simulateRef.current); simulateRef.current = null; }
      if (error) { setUploadStatus('error'); setUploadProgress(0); showToast('خطأ في رفع الفيديو: ' + error.message); return null; }
      setUploadProgress(100);
      setUploadStatus('done');
      setUploadedFilePath(filePath);
      return filePath;
    } catch (err: any) {
      if (simulateRef.current) { clearInterval(simulateRef.current); simulateRef.current = null; }
      setUploadStatus('error');
      setUploadProgress(0);
      showToast('خطأ في رفع الفيديو: ' + (err.message || 'غير معروف'));
      return null;
    }
  };

  const handleAttachmentUpload = async (file: File) => {
    setAttachmentFile(file);
    setUploadingAttachment(true);
    try {
      const ext = file.name.split('.').pop() || 'pdf';
      const filePath = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from('lecture-attachments').upload(filePath, file, { cacheControl: '3600', upsert: false });
      if (error) { showToast('خطأ في رفع المرفق: ' + error.message); return; }
      const { data: pubData } = supabase.storage.from('lecture-attachments').getPublicUrl(filePath);
      setAttachmentUrl(pubData.publicUrl);
      showToast('تم رفع المرفق بنجاح');
    } finally { setUploadingAttachment(false); }
  };

  const resetForm = () => {
    setTitle(''); setDescription(''); setSelectedChapter(''); setVideoMode('url');
    setVideoUrl(''); setSummary(''); setDuration('');
    setUploadFile(null); setUploadProgress(0); setUploadStatus('idle'); setUploadedFilePath('');
    setAttachmentFile(null); setAttachmentUrl('');
  };

  const handleSave = async () => {
    if (!title.trim()) { showToast('يرجى إدخال عنوان الفيديو'); return; }
    if (!selectedCourseId) { showToast('يرجى اختيار كورس'); return; }
    if (videoMode === 'url' && !videoUrl.trim()) { showToast('يرجى إدخال رابط الفيديو'); return; }
    if (videoMode === 'upload' && !uploadFile && !uploadedFilePath) { showToast('يرجى رفع ملف الفيديو'); return; }

    setSaving(true);
    try {
      let finalVideoFilePath: string | null = uploadedFilePath;
      if (videoMode === 'upload' && uploadFile && !uploadedFilePath) {
        finalVideoFilePath = await startVideoUpload();
        if (!finalVideoFilePath) { setSaving(false); return; }
      }

      const lessonInsert: any = {
        title: title.trim(),
        description: description.trim() || '',
        chapter_id: selectedChapter || null,
        video_source_type: videoMode,
        video_url: videoMode === 'url' ? videoUrl.trim() : null,
        video_file_path: videoMode === 'upload' ? finalVideoFilePath : null,
        pdf_url: null,
        attachment_url: attachmentUrl || null,
        summary: summary.trim() || '',
        duration: parseInt(duration) || 0,
        order: 0,
        is_new: true,
      };

      const { data: lessonData, error: lessonError } = await supabase.from('lessons').insert(lessonInsert).select('id').single();
      if (lessonError) { showToast('خطأ: ' + lessonError.message); setSaving(false); return; }

      const lessonId = (lessonData as any).id;
      const { count } = await supabase.from('course_lessons').select('*', { count: 'exact', head: true }).eq('course_id', selectedCourseId);
      const nextOrder = (count || 0) + 1;

      const { error: clError } = await supabase.from('course_lessons').insert({
        course_id: selectedCourseId,
        lesson_id: lessonId,
        order: nextOrder,
      });
      if (clError) { showToast('خطأ في ربط الدرس بالكورس: ' + clError.message); setSaving(false); return; }

      showToast('تمت إضافة الفيديو بنجاح');
      resetForm();
      setShowForm(false);
      await loadCourseLessons(selectedCourseId);
      onSaved();
    } finally { setSaving(false); }
  };

  const handleDeleteLesson = async (clId: string, lessonId: string) => {
    await supabase.from('course_lessons').delete().eq('id', clId);
    await supabase.from('lessons').delete().eq('id', lessonId);
    await loadCourseLessons(selectedCourseId);
    showToast('تم حذف الفيديو');
    onSaved();
  };

  const handleReorder = async (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === courseLessons.length - 1) return;
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    const current = courseLessons[index];
    const swap = courseLessons[swapIndex];
    await supabase.from('course_lessons').update({ order: swap.order }).eq('id', current.cl_id);
    await supabase.from('course_lessons').update({ order: current.order }).eq('id', swap.cl_id);
    await loadCourseLessons(selectedCourseId);
  };

  const selectedCourse = courses.find((c) => c.id === selectedCourseId);

  const chaptersGrouped = subjects.map((s) => ({
    subject: s,
    chapters: chapters.filter((c) => c.subject_id === s.id),
  })).filter((g) => g.chapters.length > 0);

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-sm flex items-center gap-2">
          <Video className="w-4 h-4 text-brand-500" /> إدارة الفيديوهات والمحاضرات
        </h2>
      </div>

      {loading ? (
        <div className="card p-8 text-center text-sm text-slate-400">جاري التحميل...</div>
      ) : courses.length === 0 ? (
        <div className="card p-8 text-center text-sm text-slate-400">
          <Video className="w-10 h-10 mx-auto mb-2 text-slate-300" />
          لا توجد كورسات. أنشئ كورساً أولاً من تبويب الكورسات.
        </div>
      ) : (
        <>
          <div className="card p-4">
            <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">اختر الكورس</label>
            <select value={selectedCourseId} onChange={(e) => setSelectedCourseId(e.target.value)} className="input">
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>

          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-400">
              {selectedCourse ? `${courseLessons.length} فيديو في "${selectedCourse.title}"` : ''}
            </div>
            <button onClick={() => setShowForm(!showForm)} className="btn-primary px-4 py-2 text-sm">
              <Plus className="w-4 h-4" /> {showForm ? 'إغلاق' : 'إضافة فيديو'}
            </button>
          </div>

          {showForm && (
            <div className="card p-5 space-y-4 animate-slide-up">
              <h3 className="font-bold text-sm">إضافة فيديو جديد {selectedCourse ? `إلى "${selectedCourse.title}"` : ''}</h3>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">عنوان الفيديو *</label>
                <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: شرح قوانين نيوتن" className="input" />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">وصف الفيديو</label>
                <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="وصف مختصر" className="input" />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">الفصل (اختياري)</label>
                <select value={selectedChapter} onChange={(e) => setSelectedChapter(e.target.value)} className="input">
                  <option value="">بدون فصل</option>
                  {chaptersGrouped.map((g) => (
                    <optgroup key={g.subject.id} label={g.subject.grade}>
                      {g.chapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">مصدر الفيديو</label>
                <div className="flex gap-2 mb-3">
                  <button type="button" onClick={() => setVideoMode('url')}
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border transition font-semibold text-sm ${videoMode === 'url' ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300' : 'border-slate-200 dark:border-slate-700 text-slate-500'}`}>
                    <Link2 className="w-4 h-4" /> رابط خارجي
                  </button>
                  <button type="button" onClick={() => setVideoMode('upload')}
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border transition font-semibold text-sm ${videoMode === 'upload' ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300' : 'border-slate-200 dark:border-slate-700 text-slate-500'}`}>
                    <Upload className="w-4 h-4" /> رفع ملف
                  </button>
                </div>

                {videoMode === 'url' ? (
                  <input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://drive.google.com/... أو YouTube أو MP4" className="input" dir="ltr" />
                ) : (
                  <div className="space-y-3">
                    <input type="file" accept="video/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleVideoFileSelect(f); }} className="input text-xs" />
                    {uploadFile && uploadStatus !== 'done' && (
                      <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                        <FileText className="w-5 h-5 text-brand-500 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold truncate">{uploadFile.name}</p>
                          <p className="text-[10px] text-slate-400">{formatFileSize(uploadFile.size)}</p>
                        </div>
                        {uploadStatus === 'uploading' && <Loader2 className="w-4 h-4 animate-spin text-brand-500 shrink-0" />}
                        {uploadStatus === 'error' && <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />}
                        <button onClick={() => { setUploadFile(null); setUploadProgress(0); setUploadStatus('idle'); }} className="text-slate-400 hover:text-red-500 shrink-0">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {uploadStatus === 'uploading' && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500 font-semibold">جاري رفع الفيديو...</span>
                          <span className="font-bold text-brand-600">{uploadProgress}%</span>
                        </div>
                        <div className="h-2.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-brand-500 to-brand-600 rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                        </div>
                      </div>
                    )}

                    {uploadStatus === 'done' && (
                      <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30">
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">تم رفع الفيديو بنجاح</p>
                          <p className="text-[10px] text-emerald-600 dark:text-emerald-400 truncate">{uploadFile?.name}</p>
                        </div>
                      </div>
                    )}

                    {uploadStatus === 'error' && (
                      <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/30">
                        <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
                        <p className="text-xs font-semibold text-red-700 dark:text-red-300">فشل رفع الفيديو. حاول مرة أخرى.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">ملخص المحاضرة</label>
                <textarea value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="ملخص المحاضرة..." className="input min-h-[80px]" />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">المدة (بالثواني)</label>
                <input value={duration} onChange={(e) => setDuration(e.target.value)} type="number" min="0" placeholder="600" className="input" dir="ltr" />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">مرفق (PDF / ورقة عمل — اختياري)</label>
                <div className="space-y-2">
                  <input type="file" accept=".pdf,.doc,.docx,.zip,image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleAttachmentUpload(f); }} className="input text-xs" disabled={uploadingAttachment} />
                  {uploadingAttachment && <p className="text-xs text-slate-400 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> جاري رفع المرفق...</p>}
                  {attachmentFile && attachmentUrl && (
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30">
                      <Paperclip className="w-4 h-4 text-emerald-500 shrink-0" />
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 truncate flex-1">{attachmentFile.name}</p>
                      <button onClick={() => { setAttachmentFile(null); setAttachmentUrl(''); }} className="text-slate-400 hover:text-red-500 shrink-0">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <button onClick={handleSave} disabled={saving} className="btn-primary w-full py-2.5">
                {saving ? 'جاري الحفظ...' : 'حفظ الفيديو'}
              </button>
            </div>
          )}

          {courseLessons.length === 0 ? (
            <div className="card p-8 text-center text-sm text-slate-400">
              <Play className="w-10 h-10 mx-auto mb-2 text-slate-300" />
              لا توجد فيديوهات في هذا الكورس بعد.
            </div>
          ) : (
            <div className="card overflow-hidden">
              {courseLessons.map((item, index) => {
                const lesson = item.lesson;
                return (
                  <div key={item.cl_id} className="p-4 border-b border-slate-100 dark:border-slate-800 last:border-0 flex items-center gap-3">
                    <div className="flex flex-col gap-0.5 shrink-0">
                      <button onClick={() => handleReorder(index, 'up')} disabled={index === 0}
                        className="w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-950/30 disabled:opacity-30 disabled:cursor-not-allowed transition">
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleReorder(index, 'down')} disabled={index === courseLessons.length - 1}
                        className="w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-950/30 disabled:opacity-30 disabled:cursor-not-allowed transition">
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="w-9 h-9 rounded-lg bg-brand-50 dark:bg-brand-950/30 flex items-center justify-center shrink-0">
                      <Play className="w-4 h-4 text-brand-500" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{lesson.title}</p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Play className="w-3 h-3" /> {formatDuration(lesson.duration || 0)}
                        </span>
                        {lesson.video_source_type === 'url' ? (
                          <span className="badge bg-brand-100 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 text-[9px]">
                            <Link2 className="w-2.5 h-2.5" /> رابط
                          </span>
                        ) : (
                          <span className="badge bg-accent-100 dark:bg-accent-900/40 text-accent-700 dark:text-accent-300 text-[9px]">
                            <Upload className="w-2.5 h-2.5" /> مرفوع
                          </span>
                        )}
                        {lesson.attachment_url && (
                          <span className="badge bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[9px]">
                            <Paperclip className="w-2.5 h-2.5" /> مرفق
                          </span>
                        )}
                      </div>
                    </div>

                    <button onClick={() => handleDeleteLesson(item.cl_id, lesson.id)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition shrink-0">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
