import { useEffect, useRef, useState, useCallback } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize, Settings, ChevronRight, FileText, BookOpen, ListChecks, CheckCircle2, Clock, Lock } from 'lucide-react';
import { supabase, type Lesson, type LessonProgress, type Quiz, type Course } from '../lib/supabase';
import { useStudentAuth } from '../lib/student-auth';
import { formatDuration } from '../lib/utils';
import QuestionBankRunner from '../components/QuestionBankRunner';
import { awardPoints } from '../lib/points';

type Props = {
  lessonId: string;
  onBack: () => void;
  onOpenQuiz: (quizId: string) => void;
};

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export default function VideoPlayer({ lessonId, onBack, onOpenQuiz }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hideControlsTimer = useRef<number | undefined>(undefined);
  const { student } = useStudentAuth();

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [progress, setProgress] = useState<LessonProgress | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [subjectTitle, setSubjectTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [courseInfo, setCourseInfo] = useState<Course | null>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showSpeed, setShowSpeed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [completed, setCompleted] = useState(false);

  // Load lesson data
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const { data: lessonData } = await supabase
          .from('lessons')
          .select('*, chapter:chapters(subject_id)')
          .eq('id', lessonId)
          .maybeSingle();
        if (!lessonData) return;
        const l = lessonData as Lesson;
        // Resolve video URL: uploaded file in storage (signed) or external URL
        let resolvedVideoUrl = l.video_url;
        if (l.video_source_type === 'upload' && l.video_file_path) {
          const { data: signed } = await supabase.storage.from('lecture-videos').createSignedUrl(l.video_file_path, 60 * 60 * 4);
          if (signed?.signedUrl) resolvedVideoUrl = signed.signedUrl;
        }
        setLesson({ ...l, video_url: resolvedVideoUrl });

        const subjId = (lessonData as any).chapter?.subject_id;
        if (subjId) {
          const { data: subj } = await supabase.from('subjects').select('title').eq('id', subjId).maybeSingle();
          if (subj) setSubjectTitle((subj as any).title);
        }

        // Check course subscription
        const { data: clData } = await supabase.from('course_lessons').select('course_id').eq('lesson_id', lessonId).limit(1).maybeSingle();
        if (clData) {
          const { data: courseData } = await supabase.from('courses').select('*').eq('id', (clData as any).course_id).maybeSingle();
          setCourseInfo(courseData as Course | null);
          if (student && courseData) {
            const { data: subData } = await supabase.from('course_subscriptions').select('*').eq('student_id', student.id).eq('course_id', courseData.id).eq('is_subscribed', true).maybeSingle();
            setIsSubscribed(!!subData);
          }
        } else {
          setIsSubscribed(true); // Free lesson (not part of any paid course)
        }

        const { data: prog } = student
          ? await supabase.from('lesson_progress').select('*').eq('lesson_id', lessonId).eq('student_id', student.id).maybeSingle()
          : { data: null };
        setProgress(prog as LessonProgress | null);
        setCompleted(prog?.completed || false);

        const { data: q } = await supabase.from('quizzes').select('*').eq('lesson_id', lessonId).maybeSingle();
        setQuiz(q as Quiz | null);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [lessonId]);

  // Detect embeddable video sources (YouTube / Vimeo / Google Drive)
  const getEmbedUrl = (url: string): string | null => {
    if (!url) return null;
    // YouTube
    const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
    if (yt) return `https://www.youtube.com/embed/${yt[1]}?rel=0&modestbranding=1`;
    // Vimeo
    const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
    // Google Drive
    const gd = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/);
    if (gd) return `https://drive.google.com/file/d/${gd[1]}/preview`;
    return null;
  };

  // Resume position
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !progress || progress.position === 0) return;
    const onLoaded = () => {
      v.currentTime = progress.position;
    };
    v.addEventListener('loadedmetadata', onLoaded);
    return () => v.removeEventListener('loadedmetadata', onLoaded);
  }, [progress]);

  // Save progress periodically
  const saveProgress = useCallback(async (position: number, isCompleted: boolean) => {
    if (!student?.id) return;
    try {
      if (progress) {
        await supabase.from('lesson_progress').update({ position, completed: isCompleted, updated_at: new Date().toISOString() }).eq('id', progress.id);
      } else {
        const { data } = await supabase.from('lesson_progress').insert({ lesson_id: lessonId, position, completed: isCompleted, student_id: student.id }).select('*').maybeSingle();
        setProgress(data as LessonProgress);
        // First-time engagement: reward the student for starting to watch
        awardPoints('lesson_watch', 5, lessonId, 'بدء مشاهدة الدرس');
      }
      if (isCompleted) {
        // Duplicate awards are ignored server-side via unique(student, source, reference)
        awardPoints('lesson_complete', 30, lessonId, 'إكمال الدرس');
      }
    } catch (e) {
      console.error(e);
    }
  }, [progress, lessonId, student]);


  // Video event handlers
  const onTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    setCurrentTime(v.currentTime);
    if (v.buffered.length > 0) setBuffered(v.buffered.end(v.buffered.length - 1));

    // Auto-complete at 90%
    if (!completed && v.duration > 0 && v.currentTime / v.duration >= 0.9) {
      setCompleted(true);
      saveProgress(Math.floor(v.currentTime), true);
    }
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) { v.play(); setPlaying(true); }
    else { v.pause(); setPlaying(false); }
  };

  const onSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const v = videoRef.current;
    if (!v || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const pct = 1 - x / rect.width; // RTL: invert
    v.currentTime = pct * duration;
  };

  const changeSpeed = (s: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = s;
    setSpeed(s);
    setShowSpeed(false);
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const onVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = videoRef.current;
    if (!v) return;
    const vol = parseFloat(e.target.value);
    v.volume = vol;
    setVolume(vol);
    setMuted(vol === 0);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
      setFullscreen(true);
    } else {
      document.exitFullscreen();
      setFullscreen(false);
    }
  };

  useEffect(() => {
    const onFsChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const showControlsTemp = () => {
    setShowControls(true);
    if (hideControlsTimer.current) clearTimeout(hideControlsTimer.current);
    hideControlsTimer.current = window.setTimeout(() => {
      if (playing) setShowControls(false);
    }, 3000);
  };

  // Save on unmount
  useEffect(() => {
    return () => {
      const v = videoRef.current;
      if (v) saveProgress(Math.floor(v.currentTime), completed);
    };
  }, [completed, saveProgress]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
        <div className="animate-pulse bg-slate-200 dark:bg-slate-800 rounded-2xl h-80 mb-4" />
      </div>
    );
  }

  if (!lesson) return null;

  // Subscription gate
  if (courseInfo && !isSubscribed) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8 animate-fade-in">
        <button onClick={onBack} className="mb-4 flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-600 dark:hover:text-brand-400 transition font-semibold">
          <ChevronRight className="w-4 h-4" /> رجوع للكورس
        </button>
        <div className="card p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/40 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8 text-amber-500" />
          </div>
          <h2 className="font-display font-bold text-xl mb-2">هذا الدرس ضمن كورس مدفوع</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">الكورس: {courseInfo.title}</p>
          <p className="font-display font-bold text-2xl text-brand-600 mb-4">{courseInfo.price} جنيه</p>
          <p className="text-xs text-slate-400 mb-6">يجب الاشتراك في الكورس أولاً لفتح جميع الدروس</p>
          <button onClick={onBack} className="btn-primary px-6 py-2.5">رجوع للكورسات</button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 space-y-4 pb-20 md:pb-6 animate-fade-in">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-600 dark:hover:text-brand-400 transition font-semibold">
        <ChevronRight className="w-4 h-4" />
        رجوع للكورس
      </button>

      {/* Video player */}
      {(() => {
        const embedUrl = lesson.video_source_type === 'url' ? getEmbedUrl(lesson.video_url || '') : null;
        if (embedUrl) {
          return (
            <div className="relative aspect-video rounded-2xl overflow-hidden bg-black">
              <iframe
                src={embedUrl}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                title={lesson.title}
              />
              {completed && (
                <div className="absolute top-3 right-3 badge bg-emerald-500 text-white shadow-lg">
                  <CheckCircle2 className="w-3.5 h-3.5" /> مكتمل
                </div>
              )}
            </div>
          );
        }
        return (
      <div
        ref={containerRef}
        className="relative aspect-video rounded-2xl overflow-hidden bg-black group"
        onMouseMove={showControlsTemp}
        onMouseLeave={() => playing && setShowControls(false)}
      >
        <video
          ref={videoRef}
          src={lesson.video_url}
          className="w-full h-full"
          playsInline
          preload="metadata"
          crossOrigin="anonymous"
          onClick={togglePlay}
          onTimeUpdate={onTimeUpdate}
          onLoadedMetadata={() => { const v = videoRef.current; if (v) setDuration(v.duration); }}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => { setPlaying(false); setCompleted(true); saveProgress(duration, true); }}
          onError={() => console.error('Video failed to load:', lesson.video_url)}
        />

        {/* Center play button */}
        {!playing && (
          <button
            onClick={togglePlay}
            className="absolute inset-0 flex items-center justify-center bg-black/20 hover:bg-black/30 transition"
          >
            <div className="w-20 h-20 rounded-full bg-white/30 backdrop-blur-md flex items-center justify-center hover:scale-110 transition-transform">
              <Play className="w-10 h-10 text-white fill-white mr-1" />
            </div>
          </button>
        )}

        {/* Controls bar */}
        <div className={`absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent px-4 pt-12 pb-3 transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0'}`}>
          {/* Progress bar */}
          <div className="relative h-1.5 bg-white/20 rounded-full mb-3 cursor-pointer group/bar" onClick={onSeek}>
            <div className="absolute inset-y-0 right-0 bg-white/30 rounded-full" style={{ width: `${(buffered / duration) * 100}%` }} />
            <div className="absolute inset-y-0 right-0 bg-brand-500 rounded-full" style={{ width: `${(currentTime / duration) * 100}%` }} />
            <div
              className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-brand-500 shadow-lg opacity-0 group-hover/bar:opacity-100 transition"
              style={{ right: `${(currentTime / duration) * 100}%`, transform: 'translate(50%, -50%)' }}
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button onClick={togglePlay} className="w-9 h-9 rounded-lg flex items-center justify-center text-white hover:bg-white/10 transition">
                {playing ? <Pause className="w-5 h-5 fill-white" /> : <Play className="w-5 h-5 fill-white" />}
              </button>
              <div className="flex items-center gap-1.5">
                <button onClick={toggleMute} className="w-9 h-9 rounded-lg flex items-center justify-center text-white hover:bg-white/10 transition">
                  {muted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={muted ? 0 : volume}
                  onChange={onVolumeChange}
                  className="w-16 h-1 accent-white cursor-pointer"
                />
              </div>
              <span className="text-xs text-white font-mono tabular-nums">
                {formatDuration(currentTime)} / {formatDuration(duration)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Speed selector */}
              <div className="relative">
                <button onClick={() => setShowSpeed(!showSpeed)} className="px-2.5 h-9 rounded-lg flex items-center gap-1 text-white text-xs font-semibold hover:bg-white/10 transition">
                  <Settings className="w-4 h-4" />
                  {speed}x
                </button>
                {showSpeed && (
                  <div className="absolute bottom-full mb-2 left-0 bg-black/90 backdrop-blur-md rounded-xl py-1.5 min-w-[100px] shadow-xl">
                    {SPEEDS.map((s) => (
                      <button
                        key={s}
                        onClick={() => changeSpeed(s)}
                        className={`w-full px-3 py-1.5 text-xs font-semibold text-right hover:bg-white/10 transition ${s === speed ? 'text-brand-400' : 'text-white'}`}
                      >
                        {s}x {s === 1 && '(عادي)'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button onClick={toggleFullscreen} className="w-9 h-9 rounded-lg flex items-center justify-center text-white hover:bg-white/10 transition">
                {fullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Completed badge */}
        {completed && (
          <div className="absolute top-3 right-3 badge bg-emerald-500 text-white shadow-lg">
            <CheckCircle2 className="w-3.5 h-3.5" /> مكتمل
          </div>
        )}
      </div>
        );
      })()}

      {/* Lesson info */}
      <div className="card p-5">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div>
            {subjectTitle && <span className="badge bg-brand-100 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300 mb-2">{subjectTitle}</span>}
            <h1 className="font-display font-bold text-xl">{lesson.title}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{lesson.description}</p>
          </div>
          <div className="flex items-center gap-1 text-xs text-slate-400 shrink-0">
            <Clock className="w-4 h-4" />
            {formatDuration(lesson.duration)}
          </div>
        </div>

        {/* Tabs: Summary / PDF / Quiz */}
        <div className="grid grid-cols-3 gap-2 mt-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-center">
            <BookOpen className="w-5 h-5 mx-auto mb-1 text-brand-500" />
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">ملخص الدرس</p>
          </div>
          <a
            href={lesson.attachment_url || lesson.pdf_url || '#'}
            target={lesson.attachment_url || lesson.pdf_url ? '_blank' : undefined}
            rel="noopener noreferrer"
            onClick={(e) => !lesson.attachment_url && !lesson.pdf_url && e.preventDefault()}
            className={`rounded-xl border p-3 text-center transition block ${lesson.attachment_url || lesson.pdf_url ? 'border-slate-200 dark:border-slate-800 hover:border-brand-300 dark:hover:border-brand-700 cursor-pointer' : 'border-slate-100 dark:border-slate-800/50 opacity-50'}`}
          >
            {lesson.attachment_url || lesson.pdf_url ? <FileText className="w-5 h-5 mx-auto mb-1 text-accent-500" /> : <Lock className="w-5 h-5 mx-auto mb-1 text-slate-400" />}
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">مرفقات الدرس</p>
          </a>
          <button
            onClick={() => quiz && onOpenQuiz(quiz.id)}
            className={`rounded-xl border p-3 text-center transition ${quiz ? 'border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 cursor-pointer' : 'border-slate-100 dark:border-slate-800/50 opacity-50'}`}
          >
            <ListChecks className="w-5 h-5 mx-auto mb-1 text-emerald-500" />
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">اختبار</p>
          </button>
        </div>
      </div>

      {/* Summary */}
      {lesson.summary && (
        <div className="card p-5">
          <h2 className="font-bold text-sm mb-2 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-brand-500" />
            ملخص الدرس
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{lesson.summary}</p>
        </div>
      )}

      {/* Quiz CTA */}
      {quiz && (
        <button onClick={() => onOpenQuiz(quiz.id)} className="card card-hover p-5 w-full text-right bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-950/30 dark:to-slate-900 border-emerald-200 dark:border-emerald-900/50">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-500 flex items-center justify-center shrink-0">
              <ListChecks className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-sm">{quiz.title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{quiz.description || 'اختبر فهمك للدرس'}</p>
            </div>
            <ChevronRight className="w-5 h-5 text-emerald-500" />
          </div>
        </button>
      )}
      {/* Lesson question bank */}
      <QuestionBankRunner filters={{ lesson_id: lessonId }} title="أسئلة على هذا الدرس" compact />
    </div>
  );
}
