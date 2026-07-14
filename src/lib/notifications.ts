import { useEffect, useState } from 'react';
import { supabase } from './supabase';

export type Notification = {
  id: string;
  student_id: string;
  type: 'payment_approved' | 'payment_rejected' | 'new_lesson' | 'new_quiz' | 'new_exam' | 'certificate_earned' | 'announcement';
  title: string;
  body: string | null;
  reference_id: string | null;
  is_read: boolean;
  created_at: string;
};

export function useNotifications(userId: string | undefined) {
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const unread = items.filter((n) => !n.is_read).length;

  useEffect(() => {
    if (!userId) { setItems([]); setLoading(false); return; }
    let cancelled = false;

    const load = async () => {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (!cancelled) { setItems((data as Notification[]) || []); setLoading(false); }
    };
    load();

    const channel = supabase
      .channel(`notif-${userId}-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `student_id=eq.${userId}` }, () => {
        load();
      })
      .subscribe();

    return () => { cancelled = true; supabase.removeChannel(channel); };
  }, [userId]);

  const markAllRead = async () => {
    await supabase.rpc('mark_all_notifications_read');
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const markRead = async (id: string) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  return { items, unread, loading, markAllRead, markRead };
}
