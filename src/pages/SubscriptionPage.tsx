import { useState } from 'react';
import { Atom, ArrowRight, Ticket, CheckCircle2, AlertCircle, Clock, Crown, Sparkles } from 'lucide-react';
import { useStudentAuth } from '../lib/student-auth';

type Props = {
  onBack: () => void;
};

export default function SubscriptionPage({ onBack }: Props) {
  const { student, redeemCode, signOut } = useStudentAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    if (!code.trim()) { setError('أدخل كود الاشتراك'); return; }
    setLoading(true);
    const { error, success } = await redeemCode(code);
    if (error) setError(error);
    if (success) { setSuccess(true); setCode(''); }
    setLoading(false);
  };

  const profile = student?.profile;
  const isActive = profile?.subscription_active;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-brand-50 dark:from-slate-950 dark:to-brand-950/30">
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-950/80 backdrop-blur-lg border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-600 dark:hover:text-brand-400 transition font-semibold">
            <ArrowRight className="w-4 h-4" /> رجوع
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center">
              <Atom className="w-4.5 h-4.5 text-white" />
            </div>
            <span className="font-display font-bold text-sm">الميكانيكي</span>
          </div>
          <button onClick={async () => { await signOut(); onBack(); }} className="text-sm text-red-500 hover:text-red-600 font-semibold">
            خروج
          </button>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-fade-in">
        {/* Profile card */}
        <div className="card p-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white font-display font-bold text-2xl">
              {(profile?.full_name || student?.email || 'ط').charAt(0).toUpperCase()}
            </div>
            <div className="flex-1">
              <h1 className="font-display font-bold text-lg">{profile?.full_name || 'طالب'}</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">{student?.email}</p>
              {profile?.grade && <span className="badge bg-brand-100 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 mt-1">{profile.grade}</span>}
            </div>
          </div>

          <div className={`rounded-xl p-4 flex items-center gap-3 ${isActive ? 'bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50' : 'bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50'}`}>
            {isActive ? <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0" /> : <Clock className="w-6 h-6 text-amber-500 shrink-0" />}
            <div>
              <p className="font-semibold text-sm">{isActive ? 'اشتراك نشط' : 'لا يوجد اشتراك نشط'}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isActive && profile?.subscription_expires
                  ? `ينتهي في ${new Date(profile.subscription_expires).toLocaleDateString('ar-EG')}`
                  : 'استخدم كود اشتراك لتفعيل الوصول الكامل'}
              </p>
            </div>
          </div>
        </div>

        {/* Redeem code */}
        <div className="card p-6">
          <h2 className="font-display font-bold text-base mb-1 flex items-center gap-2">
            <Ticket className="w-5 h-5 text-accent-500" />
            تفعيل كود الاشتراك
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">أدخل كود الاشتراك الذي حصلت عليه من مستر أحمد العطار</p>

          <form onSubmit={handleRedeem} className="space-y-3">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="XXXX-XXXX-XXXX"
              className="input text-center font-mono text-lg tracking-widest"
              dir="ltr"
              maxLength={20}
            />
            {error && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 text-xs animate-fade-in">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}
            {success && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 text-xs animate-fade-in">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                تم تفعيل الكود بنجاح! اشتراكك الآن نشط.
              </div>
            )}
            <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
              {loading ? 'جاري التفعيل...' : 'تفعيل الكود'}
            </button>
          </form>
        </div>

        {/* Benefits */}
        <div className="card p-6 bg-gradient-to-br from-brand-50 to-white dark:from-brand-950/30 dark:to-slate-900 border-brand-200 dark:border-brand-900/50">
          <h2 className="font-display font-bold text-base mb-3 flex items-center gap-2">
            <Crown className="w-5 h-5 text-accent-500" />
            مزايا الاشتراك
          </h2>
          <div className="space-y-2">
            {[
              'وصول كامل لجميع دروس الفيزياء لكل الصفوف',
              'مشاهدة فيديوهات بجودة عالية مع حفظ التقدم',
              'حل الاختبارات والبنك الالكتروني للأسئلة',
              'متابعة أدائك ونقاطك ومستواك',
              'إشعارات بأوقات الامتحانات والدروس الجديدة',
            ].map((b, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <Sparkles className="w-4 h-4 text-accent-500 shrink-0" />
                {b}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
