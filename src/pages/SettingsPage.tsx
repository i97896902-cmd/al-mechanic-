import { useState } from 'react';
import { Moon, Sun, Type, Bell, Globe, Shield, User, ChevronLeft, LogOut, Ticket, Check, KeyRound, Loader2 } from 'lucide-react';
import { useSettings } from '../lib/settings';
import { useStudentAuth } from '../lib/student-auth';
import { supabase } from '../lib/supabase';

type Props = {
  onOpenSubscription: () => void;
};

export default function SettingsPage({ onOpenSubscription }: Props) {
  const { theme, toggleTheme, fontSize, setFontSize } = useSettings();
  const { student, signOut, refreshProfile } = useStudentAuth();
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [editName, setEditName] = useState(student?.profile?.full_name || '');
  const [editPhone, setEditPhone] = useState(student?.profile?.parent_phone || '');
  const [editGrade, setEditGrade] = useState(student?.profile?.grade || '');
  const [saving, setSaving] = useState(false);

  const [showPwd, setShowPwd] = useState(false);
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSaveProfile = async () => {
    if (!student) return;
    setSaving(true);
    try {
      await supabase.from('student_profiles').update({
        full_name: editName,
        parent_phone: editPhone,
        grade: editGrade,
      }).eq('id', student.id);
      await refreshProfile();
      setShowProfileEdit(false);
    } finally { setSaving(false); }
  };

  const handleChangePassword = async () => {
    setPwdMsg(null);
    if (newPwd.length < 6) { setPwdMsg({ type: 'err', text: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' }); return; }
    if (newPwd !== confirmPwd) { setPwdMsg({ type: 'err', text: 'كلمتا المرور غير متطابقتين' }); return; }
    setPwdSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPwd });
      if (error) { setPwdMsg({ type: 'err', text: error.message }); return; }
      setPwdMsg({ type: 'ok', text: 'تم تغيير كلمة المرور بنجاح' });
      setNewPwd(''); setConfirmPwd('');
    } finally { setPwdSaving(false); }
  };


  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-20 md:pb-6 animate-fade-in">
      <div>
        <h1 className="font-display font-bold text-2xl mb-1">الإعدادات</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">خصص تجربتك في منصة الميكانيكي</p>
      </div>

      {/* Profile */}
      <section className="card p-5">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white font-display font-bold text-2xl">
            {(student?.profile?.full_name || student?.email || 'ط').charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <h2 className="font-display font-bold text-lg">{student?.profile?.full_name || 'طالب'}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">{student?.email || 'غير مسجل'}</p>
            {student?.profile?.grade && <span className="badge bg-brand-100 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 mt-1">{student.profile.grade}</span>}
          </div>
          {student && (
            <button onClick={() => { setEditName(student.profile?.full_name || ''); setShowProfileEdit(!showProfileEdit); }} className="btn-ghost px-3 py-2 border border-slate-200 dark:border-slate-700 text-sm">
              {showProfileEdit ? 'إغلاق' : 'تعديل'}
            </button>
          )}
        </div>

        {showProfileEdit && student && (
          <div className="mt-4 space-y-3 animate-slide-up">
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">الاسم</label>
              <input value={editName} onChange={(e) => setEditName(e.target.value)} className="input" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">رقم ولي الأمر</label>
              <input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder="01xxxxxxxxx" className="input" dir="ltr" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">الصف الدراسي</label>
              <select value={editGrade} onChange={(e) => setEditGrade(e.target.value)} className="input">
                <option value="">اختر الصف</option>
                <option value="الصف الأول الثانوي">الصف الأول الثانوي</option>
                <option value="الصف الثاني الثانوي">الصف الثاني الثانوي</option>
                <option value="الصف الثالث الثانوي">الصف الثالث الثانوي</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">البريد الإلكتروني</label>
              <input value={student.email} disabled className="input opacity-60" dir="ltr" />
            </div>
            <button onClick={handleSaveProfile} disabled={saving} className="btn-primary w-full py-2.5">
              {saving ? 'جاري الحفظ...' : 'حفظ التغييرات'}
            </button>
          </div>
        )}

        {student?.profile?.subscription_active && (
          <div className="mt-3 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 flex items-center gap-2 text-xs">
            <Check className="w-4 h-4 text-emerald-500" />
            <span className="text-emerald-700 dark:text-emerald-300 font-semibold">الاشتراك نشط</span>
            {student.profile.subscription_expires && <span className="text-slate-400">— ينتهي {new Date(student.profile.subscription_expires).toLocaleDateString('ar-EG')}</span>}
          </div>
        )}
      </section>


      {/* Password change */}
      {student && (
        <section className="card overflow-hidden">
          <button onClick={() => { setShowPwd(!showPwd); setPwdMsg(null); }} className="w-full px-5 py-4 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition text-right">
            <div className="w-10 h-10 rounded-xl bg-brand-100 dark:bg-brand-950/40 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5 text-brand-500" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-sm">تغيير كلمة المرور</p>
              <p className="text-xs text-slate-400 mt-0.5">حدّث كلمة مرور حسابك بأمان</p>
            </div>
            <ChevronLeft className={`w-5 h-5 text-slate-400 transition ${showPwd ? 'rotate-90' : ''}`} />
          </button>
          {showPwd && (
            <div className="px-5 pb-5 space-y-3 animate-slide-up border-t border-slate-100 dark:border-slate-800 pt-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">كلمة المرور الجديدة</label>
                <input type="password" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} placeholder="6 أحرف على الأقل" className="input" dir="ltr" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">تأكيد كلمة المرور</label>
                <input type="password" value={confirmPwd} onChange={(e) => setConfirmPwd(e.target.value)} className="input" dir="ltr" />
              </div>
              {pwdMsg && (
                <div className={`text-xs p-2.5 rounded-lg ${pwdMsg.type === 'ok' ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300' : 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'}`}>{pwdMsg.text}</div>
              )}
              <button onClick={handleChangePassword} disabled={pwdSaving} className="btn-primary w-full py-2.5">
                {pwdSaving ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'حفظ كلمة المرور الجديدة'}
              </button>
            </div>
          )}
        </section>
      )}


      {/* Subscription */}
      {student && (
        <button onClick={onOpenSubscription} className="card card-hover p-5 w-full text-right bg-gradient-to-br from-accent-50 to-white dark:from-accent-950/30 dark:to-slate-900 border-accent-200 dark:border-accent-900/50">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-accent-500 flex items-center justify-center shrink-0">
              <Ticket className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-sm">تفعيل كود اشتراك</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">أدخل كود الاشتراك لتفعيل الوصول الكامل</p>
            </div>
            <ChevronLeft className="w-5 h-5 text-accent-500" />
          </div>
        </button>
      )}

      {/* Appearance */}
      <section className="card overflow-hidden">
        <h2 className="font-bold text-sm px-5 pt-4 pb-2 text-slate-500 dark:text-slate-400">المظهر</h2>
        <button onClick={toggleTheme} className="w-full px-5 py-3.5 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition border-t border-slate-100 dark:border-slate-800">
          <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
            {theme === 'light' ? <Moon className="w-4.5 h-4.5 text-slate-600" /> : <Sun className="w-4.5 h-4.5 text-amber-500" />}
          </div>
          <div className="flex-1 text-right">
            <p className="font-semibold text-sm">الوضع الليلي</p>
            <p className="text-xs text-slate-400">{theme === 'dark' ? 'مفعّل' : 'غير مفعّل'}</p>
          </div>
          <div className={`w-11 h-6 rounded-full transition ${theme === 'dark' ? 'bg-brand-500' : 'bg-slate-200'}`}>
            <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform mt-0.5 ${theme === 'dark' ? 'translate-x-0.5' : 'translate-x-5'}`} />
          </div>
        </button>
        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
              <Type className="w-4.5 h-4.5 text-slate-600" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-sm">حجم الخط</p>
              <p className="text-xs text-slate-400">اضبط حجم النص</p>
            </div>
          </div>
          <div className="flex gap-2">
            {(['sm', 'md', 'lg'] as const).map((size) => (
              <button key={size} onClick={() => setFontSize(size)}
                className={`flex-1 py-2 rounded-xl font-semibold text-sm transition ${fontSize === size ? 'bg-brand-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>
                {size === 'sm' ? 'صغير' : size === 'md' ? 'متوسط' : 'كبير'}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Preferences */}
      <section className="card overflow-hidden">
        <h2 className="font-bold text-sm px-5 pt-4 pb-2 text-slate-500 dark:text-slate-400">التفضيلات</h2>
        <button onClick={() => setNotifEnabled(!notifEnabled)} className="w-full px-5 py-3.5 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition border-t border-slate-100 dark:border-slate-800">
          <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
            <Bell className="w-4.5 h-4.5 text-slate-600" />
          </div>
          <div className="flex-1 text-right">
            <p className="font-semibold text-sm">الإشعارات</p>
            <p className="text-xs text-slate-400">تنبيهات الدروس والامتحانات</p>
          </div>
          <div className={`w-11 h-6 rounded-full transition ${notifEnabled ? 'bg-brand-500' : 'bg-slate-200'}`}>
            <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform mt-0.5 ${notifEnabled ? 'translate-x-0.5' : 'translate-x-5'}`} />
          </div>
        </button>
        <div className="px-5 py-3.5 flex items-center gap-3 border-t border-slate-100 dark:border-slate-800">
          <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
            <Globe className="w-4.5 h-4.5 text-slate-600" />
          </div>
          <div className="flex-1 text-right">
            <p className="font-semibold text-sm">اللغة</p>
            <p className="text-xs text-slate-400">العربية</p>
          </div>
        </div>
        <div className="px-5 py-3.5 flex items-center gap-3 border-t border-slate-100 dark:border-slate-800">
          <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
            <Shield className="w-4.5 h-4.5 text-slate-600" />
          </div>
          <div className="flex-1 text-right">
            <p className="font-semibold text-sm">الخصوصية والأمان</p>
            <p className="text-xs text-slate-400">إعدادات الأمان</p>
          </div>
        </div>
      </section>

      {/* Account */}
      {student ? (
        <section className="card overflow-hidden">
          <h2 className="font-bold text-sm px-5 pt-4 pb-2 text-slate-500 dark:text-slate-400">الحساب</h2>
          <button onClick={async () => await signOut()} className="w-full px-5 py-3.5 flex items-center gap-3 hover:bg-red-50 dark:hover:bg-red-950/30 transition border-t border-slate-100 dark:border-slate-800 text-red-600 dark:text-red-400">
            <div className="w-9 h-9 rounded-lg bg-red-100 dark:bg-red-950/40 flex items-center justify-center">
              <LogOut className="w-4.5 h-4.5" />
            </div>
            <span className="font-semibold text-sm">تسجيل الخروج</span>
          </button>
        </section>
      ) : (
        <section className="card p-5 text-center">
          <User className="w-10 h-10 mx-auto mb-2 text-slate-300" />
          <p className="text-sm text-slate-500 mb-3">سجل دخولك للوصول لكل المميزات</p>
          <button onClick={onOpenSubscription} className="btn-primary px-6 py-2.5">تسجيل الدخول</button>
        </section>
      )}

      <p className="text-center text-xs text-slate-400 py-2">الميكانيكي — منصة مستر أحمد العطار للفيزياء | الإصدار 1.0</p>
    </div>
  );
}
