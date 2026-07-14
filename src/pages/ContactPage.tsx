import { useState } from 'react';
import { Mail, MessageCircle, Phone, Send, Facebook, Music2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStudentAuth } from '../lib/student-auth';

export default function ContactPage() {
  const { student } = useStudentAuth();
  const [name, setName] = useState(student?.profile?.full_name || '');
  const [email, setEmail] = useState(student?.email || '');
  const [phone, setPhone] = useState(student?.profile?.phone || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim() || !message.trim()) { setError('يرجى ملء الاسم والبريد والرسالة'); return; }
    if (message.length > 2000) { setError('الرسالة طويلة جداً'); return; }
    setSaving(true);
    try {
      const { error } = await supabase.from('contact_messages').insert({
        user_id: student?.id || null,
        name: name.trim().slice(0, 100),
        email: email.trim().slice(0, 255),
        phone: phone.trim().slice(0, 30) || null,
        subject: subject.trim().slice(0, 200) || null,
        message: message.trim(),
      });
      if (error) { setError('تعذر إرسال الرسالة: ' + error.message); return; }
      setSent(true);
      setSubject(''); setMessage('');
    } finally { setSaving(false); }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 pb-24 md:pb-10 animate-fade-in">
      <div className="text-center mb-8">
        <h1 className="font-display font-bold text-3xl md:text-4xl heading-gradient mb-2">تواصل معنا</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">فريق منصة الميكانيكي متاح للرد على استفساراتك ودعمك بأسرع وقت.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        {/* Contact info */}
        <div className="space-y-4">
          <div className="card p-5">
            <div className="w-11 h-11 rounded-xl bg-brand-500/10 flex items-center justify-center mb-3"><MessageCircle className="w-5 h-5 text-brand-500" /></div>
            <p className="text-xs text-slate-400 mb-1">واتساب الدعم</p>
            <a href="https://wa.me/201144158508" target="_blank" rel="noopener noreferrer" className="font-semibold text-sm hover:text-brand-500">01144158508</a>
          </div>
          <div className="card p-5">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/10 flex items-center justify-center mb-3"><Mail className="w-5 h-5 text-emerald-500" /></div>
            <p className="text-xs text-slate-400 mb-1">البريد الإلكتروني</p>
            <a href="mailto:support@elattar-physics.com" className="font-semibold text-sm hover:text-brand-500">support@elattar-physics.com</a>
          </div>
          <div className="card p-5">
            <div className="w-11 h-11 rounded-xl bg-amber-500/10 flex items-center justify-center mb-3"><Phone className="w-5 h-5 text-amber-500" /></div>
            <p className="text-xs text-slate-400 mb-1">الاستفسار عن الاشتراك</p>
            <p className="font-semibold text-sm">من 10 ص إلى 10 م</p>
          </div>
          <div className="card p-5">
            <p className="text-xs text-slate-400 mb-3">تابعنا على السوشيال</p>
            <div className="flex gap-2">
              <a href="https://www.facebook.com/share/17uhFSRFRd/" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-brand-500 hover:text-white flex items-center justify-center transition"><Facebook className="w-5 h-5" /></a>
              <a href="https://vt.tiktok.com/ZSX89Je6B/" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-brand-500 hover:text-white flex items-center justify-center transition"><Music2 className="w-5 h-5" /></a>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={submit} className="md:col-span-2 card p-6 space-y-4">
          <h2 className="font-display font-bold text-lg">أرسل لنا رسالة</h2>
          {sent && <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-sm">تم استلام رسالتك بنجاح، وسنعود إليك في أقرب وقت.</div>}
          {error && <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-300 text-sm">{error}</div>}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">الاسم *</label>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} className="input" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">البريد *</label>
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" maxLength={255} className="input" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">رقم الهاتف</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={30} className="input" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">الموضوع</label>
              <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} className="input" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">الرسالة *</label>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} className="input min-h-[140px]" />
            <p className="text-[10px] text-slate-400 mt-1">{message.length}/2000</p>
          </div>
          <button type="submit" disabled={saving} className="btn-primary w-full py-3">
            {saving ? 'جاري الإرسال...' : (<><Send className="w-4 h-4" /> إرسال الرسالة</>)}
          </button>
        </form>
      </div>
    </div>
  );
}
