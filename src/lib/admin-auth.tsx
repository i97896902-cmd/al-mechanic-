import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from './supabase';
import { friendlyMessage, logError } from './errors';

type AdminUser = {
  id: string;
  email: string;
  fullName: string;
};

type AdminAuthContextType = {
  user: AdminUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
};

const AdminAuthContext = createContext<AdminAuthContextType | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  const checkAdminRole = async (userId: string) => {
    const { data, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .eq('role', 'admin')
      .maybeSingle();
    if (error) throw error;
    return Boolean(data);
  };

  const setAdminFromSessionUser = async (sessionUser: any) => {
    const isAdmin = await checkAdminRole(sessionUser.id);
    if (!isAdmin) {
      setUser(null);
      return;
    }
    setUser({
      id: sessionUser.id,
      email: sessionUser.email || '',
      fullName: sessionUser.user_metadata?.full_name || 'مستر أحمد العطار',
    });
  };

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        if (data.session?.user) {
          await setAdminFromSessionUser(data.session.user);
        }
      } catch (error) {
        if (mounted) {
          setUser(null);
          logError('admin', error, { silent: true, meta: { action: 'initialAdminSession' } });
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    const { data: listener } = supabase.auth.onAuthStateChange((_event: any, session: any) => {
      (async () => {
        try {
          if (session?.user) {
            await setAdminFromSessionUser(session.user);
          } else {
            setUser(null);
          }
        } catch (error) {
          setUser(null);
          logError('admin', error, { silent: true, meta: { action: 'adminAuthStateChange' } });
        }
      })();
    });

    return () => {
      mounted = false;
      listener.subscription?.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      if (data.user) {
        // Verify this account has the admin role; otherwise sign it out.
        const isAdmin = await checkAdminRole(data.user.id);
        if (!isAdmin) {
          await supabase.auth.signOut();
          return { error: 'هذا الحساب غير مصرح له بالدخول للوحة التحكم' };
        }
        setUser({
          id: data.user.id,
          email: data.user.email || '',
          fullName: (data.user.user_metadata as any)?.full_name || 'مستر أحمد العطار',
        });
      }
      return { error: null };
    } catch (e: any) {
      logError('admin', e, { silent: true, meta: { action: 'adminSignIn' } });
      return { error: friendlyMessage('admin', e) };
    }
  };

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      logError('admin', error, { silent: true, meta: { action: 'adminSignOut' } });
    } finally {
      setUser(null);
    }
  };

  return (
    <AdminAuthContext.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return ctx;
}
