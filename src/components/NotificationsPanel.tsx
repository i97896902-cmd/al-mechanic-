import { useEffect, useMemo, useState } from 'react';
import { Bell, X, CheckCheck, CheckCircle2, XCircle, Video, FileQuestion, Award, Megaphone } from 'lucide-react';
import { useNotifications, type Notification } from '../lib/notifications';
import { useStudentAuth } from '../lib/student-auth';
import { supabase, type Announcement } from '../lib/supabase';
import { formatRelativeDate } from '../lib/utils';

type Props = { open: boolean; onClose: () => void };

const ICONS: Record<string, { Ic: typeof Bell; color: string; bg: string }> = {
  payment_approved: { Ic: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  payment_rejected: { Ic: XCircle, color: 'text-red-500', bg: 'bg-red-500/10' },
  new_lesson: { Ic: Video, color: 'text-brand-500', bg: 'bg-brand-500/10' },
  new_quiz: { Ic: FileQuestion, color: 'text-amber-500', bg: 'bg-amber-500/10' },
  new_exam: { Ic: FileQuestion, color: 'text-accent-500', bg: 'bg-accent-500/10' },
  certificate_earned: { Ic: Award, color: 'text-purple-500', bg: 'bg-purple-500/10' },
  announcement: { Ic: Megaphone, color: 'text-sky-500', bg: 'bg-sky-500/10' },
};

export default function NotificationsPanel({ open, onClose }: Props) {
  const { student } = useStudentAuth();
  const { items, unread, markAllRead, markRead } = useNotifications(student?.id);
  const [ann, setAnn] = useState<Announcement[]>([]);

  useEffect(() => {
    if (!open) return;
    (async () => {
      const { data } = await supabase.from('announcements').select('*').order('pinned', { ascending: false }).order('created_at', { ascending: false }).limit(20);
      setAnn((data as Announcement[]) || []);
    })();
  }, [open]);

  const combined = useMemo(() => {
    const asNotif = ann.map<Notification>((a) => ({
      id: `ann-${a.id}`,
      student_id: '',
      type: 'announcement',
      title: a.title,
      body: a.body,
      reference_id: null,
      is_read: true,
      created_at: a.created_at,
    }));
    return [...items, ...asNotif].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [items, ann]);

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <aside className="fixed top-0 left-0 bottom-0 z-50 w-full max-w-md bg-white dark:bg-slate-900 shadow-2xl animate-slide-in flex flex-col">
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-brand-500" />
            <h2 className="font-display font-bold text-lg">الإشعارات</h2>
            {unread > 0 && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-accent-500 text-white">{unread}</span>}
          </div>
          <div className="flex items-center gap-1">
            {unread > 0 && (
              <button onClick={markAllRead} className="text-xs font-semibold text-brand-600 dark:text-brand-400 px-2.5 py-1.5 rounded-lg hover:bg-brand-50 dark:hover:bg-brand-950/30 flex items-center gap-1">
                <CheckCheck className="w-4 h-4" /> تعليم الكل كمقروء
              </button>
            )}
            <button onClick={onClose} className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 transition">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {combined.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 py-16">
              <Bell className="w-12 h-12 mb-3 opacity-50" />
              <p className="text-sm">لا توجد إشعارات بعد</p>
            </div>
          ) : (
            combined.map((n) => {
              const cfg = ICONS[n.type] || ICONS.announcement;
              const Ic = cfg.Ic;
              return (
                <button
                  key={n.id}
                  onClick={() => !n.is_read && !n.id.startsWith('ann-') && markRead(n.id)}
                  className={`w-full text-right p-3.5 rounded-xl border transition flex items-start gap-3 ${
                    n.is_read
                      ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40'
                      : 'border-brand-200 dark:border-brand-900/40 bg-brand-50/60 dark:bg-brand-950/20'
                  }`}
                >
                  <div className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${cfg.bg}`}>
                    <Ic className={`w-5 h-5 ${cfg.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <h3 className="font-semibold text-sm">{n.title}</h3>
                      {!n.is_read && <span className="w-2 h-2 rounded-full bg-brand-500 shrink-0" />}
                    </div>
                    {n.body && <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{n.body}</p>}
                    <p className="text-[10px] text-slate-400 mt-1.5">{formatRelativeDate(n.created_at.split('T')[0])}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
}
