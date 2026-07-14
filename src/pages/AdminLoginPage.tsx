import { useState } from 'react';
import { Atom, Lock, Mail, ArrowRight, AlertCircle, Shield } from 'lucide-react';
import { useAdminAuth } from '../lib/admin-auth';

type Props = {
  onBack: () => void;
};

export default function AdminLoginPage({ onBack }: Props) {
  const { signIn } = useAdminAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await signIn(email, password);
    if (error) {
      setError(error);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-gradient-to-br from-slate-100 to-brand-50 dark:from-slate-950 dark:to-brand-950/30">
      <div className="w-full max-w-md">
        <button onClick={onBack} className="mb-6 text-sm text-slate-500 hover:text-brand-600 dark:hover:text-brand-400 transition font-semibold flex items-center gap-1.5">
          <ArrowRight className="w-4 h-4" />
          رجوع للمنصة
        </button>

        <div className="card p-8 animate-slide-up">
          <div className="text-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-brand-600/30">
              <Atom className="w-8 h-8 text-white" />
            </div>
            <h1 className="font-display font-bold text-xl mb-1">لوحة إدارة الميكانيكي</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">مستر أحمد العطار — الفيزياء</p>
          </div>

          <div className="flex items-center gap-2 p-3 rounded-xl bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300 text-xs mb-5">
            <Shield className="w-4 h-4 shrink-0" />
            <span>منطقة محمية — للأدمن فقط</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">البريد الإلكتروني</label>
              <div className="relative">
                <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="elattar@gmail.com"
                  className="input pr-10"
                  required
                  dir="ltr"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">كلمة المرور</label>
              <div className="relative">
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input pr-10"
                  required
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 text-xs animate-fade-in">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
              {loading ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
