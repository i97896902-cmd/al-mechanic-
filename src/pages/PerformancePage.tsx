import { useEffect, useState } from 'react';
import { Flame, Clock, BookOpen, Award, Zap, TrendingUp, Trophy, Medal, Star, Target, Rocket, BookCheck, GraduationCap, ClipboardCheck, UserCog } from 'lucide-react';
import { supabase, type Stats, type Badge, type LeaderboardEntry, type QuizAttempt, type LessonProgress } from '../lib/supabase';
import { levelFromXp, formatHours } from '../lib/utils';
import Skeleton, { CardSkeleton } from '../components/Skeleton';

export default function PerformancePage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [earnedBadgeIds, setEarnedBadgeIds] = useState<string[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [progress, setProgress] = useState<LessonProgress[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data: sess } = await supabase.auth.getSession();
        const uid = sess?.session?.user?.id;

        const [statsRes, badgesRes, sbRes, lbRes, attRes, progRes] = await Promise.all([
          uid
            ? supabase.from('stats').select('*').eq('student_id', uid).maybeSingle()
            : Promise.resolve({ data: null }),
          supabase.from('badges').select('*'),
          uid
            ? supabase.from('student_badges').select('*').eq('student_id', uid)
            : Promise.resolve({ data: [] }),
          supabase.from('leaderboard').select('*').order('xp', { ascending: false }),
          uid
            ? supabase.from('quiz_attempts').select('*').eq('student_id', uid).order('created_at', { ascending: false }).limit(5)
            : Promise.resolve({ data: [] }),
          uid
            ? supabase.from('lesson_progress').select('*').eq('student_id', uid)
            : Promise.resolve({ data: [] }),
        ]);
        setStats(statsRes.data as Stats);
        setBadges((badgesRes.data as Badge[]) || []);
        setEarnedBadgeIds(((sbRes.data as any[]) || []).map((s) => s.badge_id));
        setLeaderboard((lbRes.data as LeaderboardEntry[]) || []);
        setAttempts((attRes.data as QuizAttempt[]) || []);
        setProgress((progRes.data as LessonProgress[]) || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);


  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-4">
        <Skeleton className="h-32 w-full" />
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const level = levelFromXp(stats.xp);
  const completedLessons = progress.filter((p) => p.completed).length;
  const avgScore = attempts.length > 0
    ? Math.round((attempts.reduce((sum, a) => sum + (a.score / a.total) * 100, 0) / attempts.length))
    : 0;
  const myRank = leaderboard.findIndex((e) => e.is_current_student) + 1;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-20 md:pb-6 animate-fade-in">
      <div>
        <h1 className="font-display font-bold text-2xl mb-1">أدائي</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">تتبع تقدمك وإنجازاتك</p>
      </div>

      {/* Level card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 p-6 text-white shadow-xl">
        <div className="absolute top-0 left-0 w-48 h-48 bg-white/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
        <div className="relative flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center font-display font-bold text-3xl">
              {level.level}
            </div>
            <div>
              <p className="text-brand-200 text-sm">المستوى الحالي</p>
              <p className="font-display font-bold text-2xl">{stats.xp.toLocaleString('ar-EG')} XP</p>
              <p className="text-xs text-brand-200 mt-1">{level.current} / {level.needed} XP للمستوى {level.level + 1}</p>
            </div>
          </div>
          <div className="text-center">
            <p className="text-brand-200 text-sm">ترتيبك</p>
            <p className="font-display font-bold text-3xl">#{myRank}</p>
            <p className="text-xs text-brand-200">من {leaderboard.length} طالب</p>
          </div>
        </div>
        <div className="mt-4 h-2.5 bg-white/20 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-accent-400 to-accent-500 rounded-full transition-all duration-500" style={{ width: `${level.progress}%` }} />
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Flame} label="السلسلة" value={`${stats.streak} يوم`} color="text-orange-500" bg="bg-orange-50 dark:bg-orange-950/30" />
        <StatCard icon={Clock} label="ساعات المذاكرة" value={formatHours(Number(stats.hours_studied))} color="text-brand-500" bg="bg-brand-50 dark:bg-brand-950/30" />
        <StatCard icon={BookOpen} label="دروس مكتملة" value={`${completedLessons}`} color="text-emerald-500" bg="bg-emerald-50 dark:bg-emerald-950/30" />
        <StatCard icon={Target} label="متوسط الدرجات" value={`${avgScore}%`} color="text-accent-500" bg="bg-accent-50 dark:bg-accent-950/30" />
      </div>

      {/* Badges */}
      <section>
        <h2 className="font-display font-bold text-lg flex items-center gap-2 mb-3">
          <Award className="w-5 h-5 text-accent-500" />
          الشارات والإنجازات
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {badges.map((b) => {
            const earned = earnedBadgeIds.includes(b.id);
            const Icon = iconForBadge(b.icon);
            return (
              <div key={b.id} className={`card p-4 text-center transition ${earned ? 'border-accent-200 dark:border-accent-900/50 bg-gradient-to-br from-accent-50 to-white dark:from-accent-950/30 dark:to-slate-900' : 'opacity-50'}`}>
                <div className={`w-14 h-14 rounded-2xl mx-auto mb-2 flex items-center justify-center ${earned ? 'bg-gradient-to-br from-accent-400 to-accent-600 shadow-lg shadow-accent-500/30' : 'bg-slate-200 dark:bg-slate-800'}`}>
                  <Icon className={`w-7 h-7 ${earned ? 'text-white' : 'text-slate-400'}`} />
                </div>
                <p className="font-bold text-xs">{b.title}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{b.description}</p>
                {earned && <span className="badge bg-accent-100 text-accent-700 dark:bg-accent-900/40 dark:text-accent-300 mt-2">مكتسب</span>}
              </div>
            );
          })}
        </div>
      </section>

      {/* Leaderboard */}
      <section>
        <h2 className="font-display font-bold text-lg flex items-center gap-2 mb-3">
          <Trophy className="w-5 h-5 text-amber-500" />
          ترتيب الطلاب
        </h2>
        <div className="card overflow-hidden">
          {leaderboard.map((entry, i) => {
            const isMe = entry.is_current_student;
            const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : null;
            return (
              <div key={entry.id} className={`flex items-center gap-3 p-3.5 border-b border-slate-100 dark:border-slate-800 last:border-0 transition ${isMe ? 'bg-brand-50 dark:bg-brand-950/30' : ''}`}>
                <div className="w-8 text-center font-display font-bold text-lg shrink-0">
                  {medal || <span className="text-slate-400 text-sm">{i + 1}</span>}
                </div>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${isMe ? 'bg-brand-500 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                  {entry.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`font-semibold text-sm ${isMe ? 'text-brand-700 dark:text-brand-300' : ''}`}>{entry.name} {isMe && <span className="text-xs">(أنت)</span>}</p>
                </div>
                <div className="flex items-center gap-1 text-sm font-bold text-slate-500 dark:text-slate-400">
                  <Zap className="w-3.5 h-3.5 text-accent-500" />
                  {entry.xp.toLocaleString('ar-EG')}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent attempts */}
      {attempts.length > 0 && (
        <section>
          <h2 className="font-display font-bold text-lg flex items-center gap-2 mb-3">
            <TrendingUp className="w-5 h-5 text-brand-500" />
            آخر الاختبارات
          </h2>
          <div className="space-y-2">
            {attempts.map((a) => {
              const pct = Math.round((a.score / a.total) * 100);
              const passed = pct >= 50;
              return (
                <div key={a.id} className="card p-4 flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${passed ? 'bg-emerald-100 dark:bg-emerald-950/40' : 'bg-red-100 dark:bg-red-950/40'}`}>
                    <span className={`font-display font-bold ${passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>{pct}%</span>
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{a.score} / {a.total} إجابة صحيحة</p>
                    <p className="text-xs text-slate-400">استغرق {Math.floor(a.time_taken / 60)}:{(a.time_taken % 60).toString().padStart(2, '0')}</p>
                  </div>
                  {passed ? <Medal className="w-5 h-5 text-emerald-500" /> : <Star className="w-5 h-5 text-slate-300" />}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Parent Report */}
      <section className="card p-5">
        <h2 className="font-display font-bold text-base mb-1 flex items-center gap-2">
          <UserCog className="w-5 h-5 text-brand-500" />
          تقرين ولي الأمر
        </h2>
        <p className="text-xs text-slate-400 mb-4">تقرين شامل عن أداء الطالب في الامتحانات</p>

        <div className="grid sm:grid-cols-3 gap-3 mb-4">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 text-center">
            <p className="text-xs text-slate-400">عدد الامتحانات</p>
            <p className="font-display font-bold text-lg">{attempts.length}</p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 text-center">
            <p className="text-xs text-slate-400">أعلى درجة</p>
            <p className="font-display font-bold text-lg text-emerald-500">
              {attempts.length > 0 ? `${Math.max(...attempts.map(a => Math.round((a.score / a.total) * 100)))}%` : '—'}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 text-center">
            <p className="text-xs text-slate-400">متوسط الدرجات</p>
            <p className="font-display font-bold text-lg text-brand-500">
              {attempts.length > 0 ? `${Math.round(attempts.reduce((s, a) => s + (a.score / a.total) * 100, 0) / attempts.length)}%` : '—'}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          {attempts.map((a) => {
            const pct = Math.round((a.score / a.total) * 100);
            const passed = pct >= 60;
            return (
              <div key={a.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-xs ${passed ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600' : 'bg-red-100 dark:bg-red-950/40 text-red-600'}`}>
                  {pct}%
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold">{a.score}/{a.total} صحيحة</p>
                  <p className="text-[10px] text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(a.created_at).toLocaleDateString('ar-EG')}
                  </p>
                </div>
                <span className={`badge text-[10px] ${passed ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' : 'bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-300'}`}>
                  {passed ? 'ناجح' : 'راسب'}
                </span>
              </div>
            );
          })}
          {attempts.length === 0 && <p className="text-xs text-slate-400 text-center py-4">لا توجد امتحانات بعد</p>}
        </div>
      </section>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color, bg }: { icon: typeof Flame; label: string; value: string; color: string; bg: string }) {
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

function iconForBadge(name: string) {
  const map: Record<string, typeof Award> = { Award, Rocket, BookCheck, GraduationCap, ClipboardCheck, Trophy, Flame, Star, Medal };
  return map[name] || Award;
}
