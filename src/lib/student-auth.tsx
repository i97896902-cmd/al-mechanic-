import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase, type StudentProfile } from './supabase';
import { friendlyMessage, logError } from './errors';

type Student = {
  id: string;
  email: string;
  profile: StudentProfile | null;
};

type StudentAuthContextType = {
  student: Student | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string, grade: string, parentPhone: string, phone?: string) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  redeemCode: (code: string) => Promise<{ error: string | null; success: boolean }>;
};

const StudentAuthContext = createContext<StudentAuthContextType | null>(null);

export function StudentAuthProvider({ children }: { children: ReactNode }) {
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async (uid: string, email: string) => {
    const { data: profile } = await supabase
      .from('student_profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();
    setStudent({ id: uid, email, profile: profile as StudentProfile | null });
  };

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        if (data.session?.user) {
          await loadProfile(data.session.user.id, data.session.user.email || '');
        }
      } catch (error) {
        if (mounted) {
          setStudent(null);
          logError('auth', error, { silent: true, meta: { action: 'initialStudentSession' } });
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    const { data: listener } = supabase.auth.onAuthStateChange((_event: any, session: any) => {
      (async () => {
        try {
          if (session?.user) {
            await loadProfile(session.user.id, session.user.email || '');
          } else {
            setStudent(null);
          }
        } catch (error) {
          setStudent(null);
          logError('auth', error, { silent: true, meta: { action: 'studentAuthStateChange' } });
        }
      })();
    });

    return () => {
      mounted = false;
      listener.subscription?.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, fullName: string, grade: string, parentPhone: string, phone: string = '') => {
    try {
      if (!email || !password) return { error: 'الرجاء إدخال البريد وكلمة المرور' };
      if (password.length < 6) return { error: 'كلمة المرور يجب ألا تقل عن 6 أحرف' };
      if (!fullName?.trim()) return { error: 'الرجاء إدخال الاسم الكامل' };
      if (!grade) return { error: 'الرجاء اختيار الصف الدراسي' };
      if (!parentPhone?.trim()) return { error: 'رقم ولي الأمر مطلوب' };

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName, grade, parent_phone: parentPhone, phone }, emailRedirectTo: window.location.origin },
      });
      if (error) {
        const msg = friendlyMessage('auth', error);
        logError('auth', error, { silent: true, meta: { action: 'signUp', email } });
        return { error: msg };
      }
      if (data.user) {
        const { error: upErr } = await supabase.from('student_profiles').upsert({
          id: data.user.id, full_name: fullName, grade, parent_phone: parentPhone, phone,
        }, { onConflict: 'id' });
        if (upErr) logError('auth', upErr, { silent: true, meta: { action: 'upsert profile' } });
        await loadProfile(data.user.id, email);
      }
      return { error: null };
    } catch (e: any) {
      logError('auth', e, { silent: true, meta: { action: 'signUp' } });
      return { error: friendlyMessage('auth', e) };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      if (!email || !password) return { error: 'الرجاء إدخال البريد وكلمة المرور' };
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        const msg = friendlyMessage('auth', error);
        logError('auth', error, { silent: true, meta: { action: 'signIn', email } });
        return { error: msg };
      }
      if (data.user) await loadProfile(data.user.id, email);
      return { error: null };
    } catch (e: any) {
      logError('auth', e, { silent: true, meta: { action: 'signIn' } });
      return { error: friendlyMessage('auth', e) };
    }
  };

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      logError('auth', e, { silent: true, meta: { action: 'signOut' } });
    } finally {
      setStudent(null);
    }
  };

  const refreshProfile = async () => {
    if (student) {
      try { await loadProfile(student.id, student.email); }
      catch (e) { logError('auth', e, { silent: true, meta: { action: 'refreshProfile' } }); }
    }
  };

  const redeemCode = async (code: string): Promise<{ error: string | null; success: boolean }> => {
    if (!student) return { error: 'يجب تسجيل الدخول أولاً', success: false };
    if (!code?.trim()) return { error: 'الرجاء إدخال كود التفعيل', success: false };
    try {
      const { data, error } = await supabase.rpc('redeem_activation_code', { _code: code.trim() });
      if (error) {
        logError('subscription', error, { silent: true, meta: { action: 'redeemCode' } });
        return { error: friendlyMessage('subscription', error), success: false };
      }
      const res = data as { success: boolean; error?: string } | null;
      if (!res || !res.success) return { error: res?.error || 'الكود غير صالح', success: false };
      await refreshProfile();
      return { error: null, success: true };
    } catch (e: any) {
      logError('subscription', e, { silent: true, meta: { action: 'redeemCode' } });
      return { error: friendlyMessage('subscription', e), success: false };
    }
  };

  return (
    <StudentAuthContext.Provider value={{ student, loading, signUp, signIn, signOut, refreshProfile, redeemCode }}>
      {children}
    </StudentAuthContext.Provider>
  );
}

export function useStudentAuth() {
  const ctx = useContext(StudentAuthContext);
  if (!ctx) throw new Error('useStudentAuth must be used within StudentAuthProvider');
  return ctx;
}
