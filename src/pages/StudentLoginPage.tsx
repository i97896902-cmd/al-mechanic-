import { useState } from 'react';
import { Atom, Lock, Mail, ArrowRight, AlertCircle, User, GraduationCap, Phone, UserPlus, LogIn } from 'lucide-react';
import { useStudentAuth } from '../lib/student-auth';

type Props = {
  onBack: () => void;
};

const GRADES = ['الصف الأول الثانوي', 'الصف الثاني الثانوي', 'الصف الثالث الثانوي'];

export default function StudentLoginPage({ onBack }: Props) {
  const { signIn, signUp } = useStudentAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [grade, setGrade] = useState(GRADES[2]);
  const [phone, setPhone] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === 'signup') {
      if (!parentPhone.trim() || parentPhone.trim().length < 8) {
        setError('رقم هاتف ولي الأمر مطلوب');
        return;
      }
      if (!grade) {
        setError('اختر الصف الدراسي');
        return;
      }
    }
    setLoading(true);
    if (mode === 'login') {
      const { error } = await signIn(email, password);
      if (error) { setError(error); setLoading(false); }
    } else {
      const { error } = await signUp(email, password, fullName, grade, parentPhone, phone);
      if (error) { setError(error); setLoading(false); }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-gradient-to-br from-slate-100 to-brand-50 dark:from-slate-950 dark:to-brand-950/30">
      <div className="w-full max-w-md">
        <button onClick={onBack} className="mb-6 text-sm text-slate-500 hover:text-brand-600 dark:hover:text-brand-400 transition font-semibold flex items-center gap-1.5">
          <ArrowRight className="w-4 h-4" />
          رجوع للرئيسية
        </button>

        <div className="card p-8 animate-slide-up">
          <div className="text-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-brand-600/30">
              <Atom className="w-8 h-8 text-white" />
            </div>
            <h1 className="font-display font-bold text-xl mb-1">الميكانيكي — الفيزياء</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">مستر أحمد العطار</p>
          </div>

          {/* Mode toggle */}
          <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl mb-5">
            <button
              onClick={() => { setMode('login'); setError(null); }}
              className={`flex-1 py-2.5 rounded-lg font-semibold text-sm transition flex items-center justify-center gap-2 ${mode === 'login' ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm' : 'text-slate-500'}`}
            >
              <LogIn className="w-4 h-4" /> دخول
            </button>
            <button
              onClick={() => { setMode('signup'); setError(null); }}
              className={`flex-1 py-2.5 rounded-lg font-semibold text-sm transition flex items-center justify-center gap-2 ${mode === 'signup' ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm' : 'text-slate-500'}`}
            >
              <UserPlus className="w-4 h-4" /> حساب جديد
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <FormField icon={User} label="الاسم الكامل">
                  <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="اسمك الكامل" className="input pr-10" required />
                </FormField>
                <FormField icon={Phone} label="رقم هاتف الطالب (اختياري)">
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01xxxxxxxxx" className="input pr-10" dir="ltr" />
                </FormField>
                <FormField icon={Phone} label="رقم هاتف ولي الأمر *">
                  <input value={parentPhone} onChange={(e) => setParentPhone(e.target.value)} placeholder="01xxxxxxxxx" className="input pr-10" dir="ltr" required minLength={8} />
                </FormField>
                <FormField icon={GraduationCap} label="الصف الدراسي">
                  <select value={grade} onChange={(e) => setGrade(e.target.value)} className="input pr-10">
                    {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </FormField>
              </>
            )}

            <FormField icon={Mail} label="البريد الإلكتروني">
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="example@gmail.com" className="input pr-10" required dir="ltr" />
            </FormField>

            <FormField icon={Lock} label="كلمة المرور">
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="input pr-10" required minLength={6} />
            </FormField>

            {error && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 text-xs animate-fade-in">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
              {loading ? 'جاري...' : mode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب'}
            </button>
          </form>

          {mode === 'signup' && (
            <p className="text-xs text-slate-400 text-center mt-4">
              بإنشاء حساب فأنت توافق على شروط استخدام منصة الميكانيكي
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function FormField({ icon: Icon, label, children }: { icon: typeof Mail; label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">{label}</label>
      <div className="relative">
        <Icon className="absolute right-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400 z-10" />
        {children}
      </div>
    </div>
  );
}
