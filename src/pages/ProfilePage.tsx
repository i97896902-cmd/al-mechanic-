import { useEffect, useRef, useState } from 'react';
import { User, Mail, Phone, GraduationCap, BookOpen, KeyRound, Camera, Check, AlertCircle, Loader2, Users, Trophy, Star, Award, Lock, Sparkles, Medal } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStudentAuth } from '../lib/student-auth';
import { levelFromPoints } from '../lib/points';
import CertificateModal, { type CertificatePayload } from '../components/CertificateModal';

const GRADES = ['الصف الأول الثانوي', 'الصف الثاني الثانوي', 'الصف الثالث الثانوي'];

type CertRow = {
  id: string;
  title: string;
  description: string | null;
  reason: string;
  required_points: number;
  color: string;
  is_active: boolean;
};

type EarnedRow = {
  id: string;
  certificate_id: string;
  serial: string;
  awarded_at: string;
};

export default function ProfilePage() {
  const { student, refreshProfile } = useStudentAuth();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [grade, setGrade] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [signedAvatar, setSignedAvatar] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [courses, setCourses] = useState<any[]>([]);
  const [certificates, setCertificates] = useState<CertRow[]>([]);
  const [earned, setEarned] = useState<EarnedRow[]>([]);
  const [rank, setRank] = useState<number | null>(null);
  const [openCert, setOpenCert] = useState<CertificatePayload | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const totalPoints = (student?.profile as any)?.total_points ?? 0;
  const { level, inLevel, pct } = levelFromPoints(totalPoints);

  useEffect(() => {
    if (!student) return;
    setFullName(student.profile?.full_name || '');
    setPhone(student.profile?.phone || '');
    setParentPhone(student.profile?.parent_phone || '');
    setGrade(student.profile?.grade || GRADES[2]);
    setAvatarUrl(student.profile?.avatar_url || '');
  }, [student]);

  useEffect(() => {
    (async () => {
      if (!avatarUrl) { setSignedAvatar(''); return; }
      const { data } = await supabase.storage.from('avatars').createSignedUrl(avatarUrl, 3600);
      setSignedAvatar(data?.signedUrl || '');
    })();
  }, [avatarUrl]);

  useEffect(() => {
    (async () => {
      if (!student) return;
      const [subsRes, certsRes, earnedRes, lbRes] = await Promise.all([
        supabase.from('course_subscriptions').select('*, courses(id, title, thumbnail_url, price)').eq('student_id', student.id).eq('is_subscribed', true),
        supabase.from('certificates').select('*').eq('is_active', true).order('required_points', { ascending: true }),
        supabase.from('student_certificates').select('*').eq('student_id', student.id),
        supabase.rpc('student_leaderboard', { _limit: 500 }),
      ]);
      setCourses(subsRes.data || []);
      setCertificates((certsRes.data as CertRow[]) || []);
      setEarned((earnedRes.data as EarnedRow[]) || []);
      const rows = (lbRes.data as any[]) || [];
      const me = rows.find((r) => r.student_id === student.id);
      setRank(me?.rank ?? null);
    })();
  }, [student, totalPoints]);

  if (!student) return null;

  const initial = (fullName || student.email || 'ط').charAt(0).toUpperCase();
  const earnedMap = new Map(earned.map((e) => [e.certificate_id, e]));

  const openCertificate = (c: CertRow) => {
    const e = earnedMap.get(c.id);
    if (!e) return;
    setOpenCert({
      id: c.id,
      serial: e.serial,
      title: c.title,
      reason: c.reason,
      color: c.color,
      studentName: fullName || 'طالب',
      awardedAt: e.awarded_at,
    });
  };

  const handleSave = async () => {
    setMsg(null);
    if (!fullName.trim()) { setMsg({ type: 'err', text: 'الاسم مطلوب' }); return; }
    if (!parentPhone.trim() || parentPhone.trim().length < 8) { setMsg({ type: 'err', text: 'رقم ولي الأمر مطلوب' }); return; }
    setSaving(true);
    try {
      const { error } = await supabase.from('student_profiles').update({
        full_name: fullName.trim(),
        phone: phone.trim(),
        parent_phone: parentPhone.trim(),
        grade,
      }).eq('id', student.id);
      if (error) { setMsg({ type: 'err', text: error.message }); return; }
      await refreshProfile();
      setMsg({ type: 'ok', text: 'تم حفظ التعديلات بنجاح' });
    } finally { setSaving(false); }
  };

  const handleAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !student) return;
    if (file.size > 5 * 1024 * 1024) { setMsg({ type: 'err', text: 'حجم الصورة أقل من 5MB' }); return; }
    setUploading(true);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `${student.id}/avatar-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('avatars').upload(path, file, { upsert: true, contentType: file.type });
      if (upErr) { setMsg({ type: 'err', text: upErr.message }); return; }
      await supabase.from('student_profiles').update({ avatar_url: path }).eq('id', student.id);
      setAvatarUrl(path);
      await refreshProfile();
      setMsg({ type: 'ok', text: 'تم تحديث صورة الملف الشخصي' });
    } finally { setUploading(false); if (fileRef.current) fileRef.current.value = ''; }
  };

  const handleChangePassword = async () => {
    setPwdMsg(null);
    if (newPwd.length < 6) { setPwdMsg({ type: 'err', text: 'كلمة المرور 6 أحرف على الأقل' }); return; }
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
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-20 md:pb-6 space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display font-bold text-2xl mb-1">حسابي الشخصي</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">إدارة بياناتك، نقاطك، وشهاداتك</p>
      </div>

      {/* Header card */}
      <section className="card p-6">
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="relative">
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white font-display font-bold text-4xl overflow-hidden shadow-lg shadow-brand-600/30">
              {signedAvatar ? (
                <img src={signedAvatar} alt="avatar" className="w-full h-full object-cover" />
              ) : initial}
            </div>
            <button onClick={() => fileRef.current?.click()} disabled={uploading} className="absolute -bottom-1 -right-1 w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 shadow flex items-center justify-center hover:bg-slate-50 transition">
              {uploading ? <Loader2 className="w-4 h-4 animate-spin text-brand-500" /> : <Camera className="w-4 h-4 text-slate-600 dark:text-slate-300" />}
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleAvatar} className="hidden" />
          </div>
          <div className="flex-1 text-center sm:text-right">
            <h2 className="font-display font-bold text-xl">{fullName || 'طالب'}</h2>
            <p className="text-sm text-slate-500">{student.email}</p>
            <div className="flex items-center gap-2 mt-2 justify-center sm:justify-start flex-wrap">
              <span className="badge bg-brand-100 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300"><GraduationCap className="w-3.5 h-3.5" /> {grade || 'صف غير محدد'}</span>
              <span className="badge bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"><BookOpen className="w-3.5 h-3.5" /> {courses.length} كورس</span>
              <span className="badge bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300"><Award className="w-3.5 h-3.5" /> {earned.length} شهادة</span>
            </div>
          </div>
        </div>
      </section>

      {/* Points / Level / Rank */}
      <section className="card p-5 bg-gradient-to-br from-amber-50 via-white to-brand-50 dark:from-amber-950/20 dark:via-slate-900 dark:to-brand-950/20 border-amber-200/60 dark:border-amber-900/40">
        <div className="grid grid-cols-3 gap-3 mb-4">
          <StatBox icon={Star} label="النقاط" value={totalPoints.toLocaleString('ar-EG')} color="text-amber-500" />
          <StatBox icon={Trophy} label="المستوى" value={String(level)} color="text-brand-500" />
          <StatBox icon={Medal} label="ترتيبك" value={rank ? `#${rank}` : '—'} color="text-emerald-500" />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5 text-xs">
            <span className="font-semibold text-slate-600 dark:text-slate-300">مستوى {level}</span>
            <span className="text-slate-500">{inLevel} / 200 نقطة للمستوى التالي</span>
          </div>
          <div className="h-2.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-amber-400 to-brand-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </section>

      {/* Certificates */}
      <section className="card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm flex items-center gap-2"><Award className="w-4 h-4 text-amber-500" /> شهاداتي</h3>
          <span className="text-xs text-slate-400">{earned.length} / {certificates.length}</span>
        </div>
        {certificates.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6">لا توجد شهادات متاحة بعد</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {certificates.map((c) => {
              const isEarned = earnedMap.has(c.id);
              const progress = Math.min(100, Math.round((totalPoints / c.required_points) * 100));
              return (
                <button
                  key={c.id}
                  onClick={() => isEarned && openCertificate(c)}
                  disabled={!isEarned}
                  className={`text-right p-4 rounded-2xl border-2 transition relative overflow-hidden ${
                    isEarned
                      ? 'border-transparent bg-white dark:bg-slate-800/80 hover:shadow-lg hover:-translate-y-0.5 cursor-pointer'
                      : 'border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40 opacity-90 cursor-not-allowed'
                  }`}
                  style={isEarned ? { boxShadow: `0 8px 24px ${c.color}22`, borderColor: c.color } : undefined}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${c.color}20`, color: c.color }}>
                      {isEarned ? <Award className="w-6 h-6" /> : <Lock className="w-5 h-5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="font-bold text-sm truncate">{c.title}</p>
                        {isEarned && <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">{c.description || c.reason}</p>
                      <div className="mt-2">
                        <div className="flex items-center justify-between text-[10px] mb-1">
                          <span className="font-semibold text-slate-500">{c.required_points} نقطة</span>
                          <span className={isEarned ? 'text-emerald-600 font-bold' : 'text-slate-400'}>
                            {isEarned ? 'تم الحصول' : `${progress}%`}
                          </span>
                        </div>
                        <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all" style={{ width: `${progress}%`, background: c.color }} />
                        </div>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Profile form */}
      <section className="card p-5 space-y-4">
        <h3 className="font-bold text-sm flex items-center gap-2"><User className="w-4 h-4 text-brand-500" /> البيانات الشخصية</h3>
        <Field icon={User} label="الاسم الكامل"><input value={fullName} onChange={(e) => setFullName(e.target.value)} className="input pr-10" /></Field>
        <Field icon={Mail} label="البريد الإلكتروني"><input value={student.email} disabled className="input pr-10 opacity-60" dir="ltr" /></Field>
        <Field icon={Phone} label="رقم هاتف الطالب"><input value={phone} onChange={(e) => setPhone(e.target.value)} className="input pr-10" dir="ltr" placeholder="01xxxxxxxxx" /></Field>
        <Field icon={Users} label="رقم هاتف ولي الأمر *"><input value={parentPhone} onChange={(e) => setParentPhone(e.target.value)} className="input pr-10" dir="ltr" placeholder="01xxxxxxxxx" /></Field>
        <Field icon={GraduationCap} label="الصف الدراسي">
          <select value={grade} onChange={(e) => setGrade(e.target.value)} className="input pr-10">
            {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </Field>
        {msg && (
          <div className={`flex items-center gap-2 p-3 rounded-xl text-xs ${msg.type === 'ok' ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600' : 'bg-red-50 dark:bg-red-950/30 text-red-600'}`}>
            {msg.type === 'ok' ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {msg.text}
          </div>
        )}
        <button onClick={handleSave} disabled={saving} className="btn-primary w-full py-2.5">
          {saving ? 'جاري الحفظ...' : 'حفظ التعديلات'}
        </button>
      </section>

      {/* Password */}
      <section className="card p-5 space-y-4">
        <h3 className="font-bold text-sm flex items-center gap-2"><KeyRound className="w-4 h-4 text-brand-500" /> تغيير كلمة المرور</h3>
        <div>
          <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">كلمة المرور الجديدة</label>
          <input type="password" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} className="input" placeholder="••••••••" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">تأكيد كلمة المرور</label>
          <input type="password" value={confirmPwd} onChange={(e) => setConfirmPwd(e.target.value)} className="input" placeholder="••••••••" />
        </div>
        {pwdMsg && (
          <div className={`flex items-center gap-2 p-3 rounded-xl text-xs ${pwdMsg.type === 'ok' ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600' : 'bg-red-50 dark:bg-red-950/30 text-red-600'}`}>
            {pwdMsg.type === 'ok' ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {pwdMsg.text}
          </div>
        )}
        <button onClick={handleChangePassword} disabled={pwdSaving} className="btn-primary w-full py-2.5">
          {pwdSaving ? 'جاري...' : 'تغيير كلمة المرور'}
        </button>
      </section>

      {/* Subscribed courses */}
      <section className="card p-5">
        <h3 className="font-bold text-sm flex items-center gap-2 mb-3"><BookOpen className="w-4 h-4 text-brand-500" /> كورساتي المشترك بها ({courses.length})</h3>
        {courses.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6">لا توجد كورسات مشتركة بعد</p>
        ) : (
          <div className="space-y-2">
            {courses.map((s) => (
              <div key={s.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{s.courses?.title || 'كورس'}</p>
                  <p className="text-[10px] text-slate-400">مفعّل حتى: {s.expires_at || 'غير محدد'}</p>
                </div>
                <span className="badge bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[10px]"><Check className="w-3 h-3" /> نشط</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {openCert && <CertificateModal cert={openCert} onClose={() => setOpenCert(null)} />}
    </div>
  );
}

function Field({ icon: Icon, label, children }: { icon: typeof User; label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">{label}</label>
      <div className="relative">
        <Icon className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 z-10" />
        {children}
      </div>
    </div>
  );
}

function StatBox({ icon: Icon, label, value, color }: { icon: typeof Star; label: string; value: string; color: string }) {
  return (
    <div className="rounded-xl bg-white/70 dark:bg-slate-800/60 border border-white/60 dark:border-slate-700/60 p-3 text-center">
      <Icon className={`w-5 h-5 mx-auto mb-1 ${color}`} />
      <p className="font-display font-bold text-lg leading-tight">{value}</p>
      <p className="text-[10px] text-slate-500 mt-0.5">{label}</p>
    </div>
  );
}
