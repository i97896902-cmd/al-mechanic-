import { useState, useEffect } from 'react';
import { X, Smartphone, CreditCard, Store, Check, AlertCircle, Copy, Loader2, Image as ImageIcon, Ticket, Clock, KeyRound } from 'lucide-react';
import { supabase, type Course, type PaymentConfig } from '../lib/supabase';
import { useStudentAuth } from '../lib/student-auth';

type Props = {
  course: Course;
  onClose: () => void;
  onPaymentSuccess: () => void;
};

type Method = 'vodafone' | 'instapay' | 'fawry' | 'code';

export default function PaymentModal({ course, onClose, onPaymentSuccess }: Props) {
  const { student } = useStudentAuth();
  const [method, setMethod] = useState<Method | null>(null);
  const [config, setConfig] = useState<PaymentConfig | null>(null);
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [screenshotUrl, setScreenshotUrl] = useState<string>('');
  const [senderPhone, setSenderPhone] = useState('');
  const [amount, setAmount] = useState<string>(String(course.price));
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activationCode, setActivationCode] = useState('');

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('payment_config').select('*').eq('id', 1).maybeSingle();
      setConfig(data as PaymentConfig);
    })();
  }, []);

  const generateReference = () =>
    'FW' + Date.now().toString().slice(-8) + Math.floor(Math.random() * 100).toString().padStart(2, '0');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setScreenshot(file);
      setScreenshotUrl(URL.createObjectURL(file));
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async () => {
    if (!student) { setError('يجب تسجيل الدخول أولاً'); return; }
    if (!method) { setError('اختر طريقة الدفع'); return; }
    setError(null);
    setLoading(true);

    try {
      let screenshotUrlDb: string | null = null;
      let refNum: string | null = null;

      if (method === 'vodafone' || method === 'instapay') {
        if (!screenshot) { setError('يجب رفع صورة التحويل'); setLoading(false); return; }
        if (!senderPhone.trim()) { setError('اكتب الرقم الذي حوّلت منه'); setLoading(false); return; }
        const parsedAmount = Number(amount);
        if (!parsedAmount || parsedAmount <= 0) { setError('اكتب قيمة المبلغ'); setLoading(false); return; }

        const ext = screenshot.name.split('.').pop() || 'jpg';
        const fileName = `${student.id}/${course.id}-${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from('payment-screenshots')
          .upload(fileName, screenshot, { upsert: false });
        if (uploadError) { setError('فشل رفع الصورة: ' + uploadError.message); setLoading(false); return; }
        // Store the storage path (bucket is private) — admin resolves a signed URL when reviewing.
        screenshotUrlDb = fileName;
      } else if (method === 'fawry') {
        refNum = generateReference();
      }

      const { error: payError } = await supabase.from('payments').insert({
        student_id: student.id,
        course_id: course.id,
        method,
        amount: method === 'fawry' ? course.price : Number(amount),
        status: 'pending',
        reference_number: refNum,
        screenshot_url: screenshotUrlDb,
        sender_phone: method === 'fawry' ? null : senderPhone.trim(),
        transaction_number: null,
      });

      if (payError) { setError('فشل إنشاء طلب الدفع: ' + payError.message); setLoading(false); return; }

      if (method === 'fawry') setReferenceNumber(refNum || '');
      setSuccess(true);
    } catch (e: any) {
      setError(e.message || 'حدث خطأ');
    } finally {
      setLoading(false);
    }
  };

  const handleRedeemCode = async () => {
    setError(null);
    if (!student) { setError('يجب تسجيل الدخول أولاً'); return; }
    if (!activationCode.trim()) { setError('اكتب كود التفعيل'); return; }
    setLoading(true);
    try {
      const { data, error: rpcError } = await supabase.rpc('redeem_activation_code', { _code: activationCode.trim() });
      if (rpcError) { setError(rpcError.message); return; }
      const res: any = data;
      if (!res?.success) { setError(res?.error || 'فشل تفعيل الكود'); return; }
      if (res.course_id && res.course_id !== course.id) {
        setError('هذا الكود يفعّل كورساً آخر، ليس هذا الكورس');
        return;
      }
      setSuccess(true);
    } catch (e: any) {
      setError(e.message || 'حدث خطأ');
    } finally {
      setLoading(false);
    }
  };


  const closeAndRefresh = () => {
    onPaymentSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 animate-slide-up" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-display font-bold text-lg">اشترك في الكورس</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">{course.title}</p>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 p-4 text-white mb-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-brand-100 text-xs">سعر الكورس</p>
              <p className="font-display font-bold text-2xl">{course.price} جنيه</p>
            </div>
            <Ticket className="w-10 h-10 text-white/30" />
          </div>
        </div>

        {success ? (
          <div className="text-center py-8 animate-fade-in">
            {method === 'fawry' ? (
              <>
                <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/40 flex items-center justify-center mx-auto mb-4">
                  <Store className="w-8 h-8 text-amber-500" />
                </div>
                <h3 className="font-display font-bold text-lg mb-2">تم توليد رقم الدفع</h3>
                <p className="text-sm text-slate-500 mb-4">اذهب لأي كشك فوري وادفع بهذا الرقم</p>
                <div className="rounded-xl border-2 border-dashed border-amber-300 dark:border-amber-700 p-4 mb-4">
                  <p className="text-xs text-slate-400 mb-1">رقم المرجع</p>
                  <code className="font-mono text-xl font-bold tracking-wider text-amber-600 dark:text-amber-400" dir="ltr">{referenceNumber}</code>
                </div>
                <button onClick={() => handleCopy(referenceNumber)} className="btn-ghost px-4 py-2 text-sm border border-slate-200 dark:border-slate-700 mb-4">
                  {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                  نسخ الرقم
                </button>
                <p className="text-xs text-slate-400">سيتم تفعيل الكورس بعد مراجعة الإدارة للدفع</p>
                <button onClick={closeAndRefresh} className="btn-primary w-full py-2.5 mt-4">تم</button>
              </>
            ) : method === 'code' ? (
              <>
                <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-950/40 flex items-center justify-center mx-auto mb-4">
                  <Check className="w-8 h-8 text-emerald-500" />
                </div>
                <h3 className="font-display font-bold text-lg mb-2">تم تفعيل الكورس ✅</h3>
                <p className="text-sm text-slate-500 mb-4">يمكنك الآن الوصول لجميع محتويات الكورس فوراً.</p>
                <button onClick={closeAndRefresh} className="btn-primary w-full py-2.5">ابدأ التعلم</button>
              </>
            ) : (
              <>
                <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/40 flex items-center justify-center mx-auto mb-4">
                  <Clock className="w-8 h-8 text-amber-500" />
                </div>
                <h3 className="font-display font-bold text-lg mb-2">تم إرسال طلب الاشتراك</h3>
                <p className="text-sm text-slate-500 mb-2">حالة الطلب: <span className="font-bold text-amber-500">قيد المراجعة (Pending)</span></p>
                <p className="text-xs text-slate-400 mb-4">سيتم تفعيل الكورس فور موافقة الإدارة على الدفع.</p>
                <button onClick={closeAndRefresh} className="btn-primary w-full py-2.5">تم</button>
              </>
            )}
          </div>
        ) : (
          <>
            {!method && (
              <div className="space-y-3">
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-2">اختر طريقة الدفع:</p>
                <button onClick={() => setMethod('vodafone')} className="w-full p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-brand-300 dark:hover:border-brand-700 transition flex items-center gap-3 text-right">
                  <div className="w-12 h-12 rounded-xl bg-red-100 dark:bg-red-950/40 flex items-center justify-center shrink-0">
                    <Smartphone className="w-6 h-6 text-red-500" />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-sm">فودافون كاش</p>
                    <p className="text-xs text-slate-400">حوّل المبلغ وارفع صورة التحويل</p>
                  </div>
                </button>
                <button onClick={() => setMethod('instapay')} className="w-full p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-brand-300 dark:hover:border-brand-700 transition flex items-center gap-3 text-right">
                  <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-950/40 flex items-center justify-center shrink-0">
                    <CreditCard className="w-6 h-6 text-purple-500" />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-sm">إنستا باي</p>
                    <p className="text-xs text-slate-400">تحويل بنكي لحظي</p>
                  </div>
                </button>
                <button onClick={() => setMethod('fawry')} className="w-full p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-brand-300 dark:hover:border-brand-700 transition flex items-center gap-3 text-right">
                  <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-950/40 flex items-center justify-center shrink-0">
                    <Store className="w-6 h-6 text-amber-500" />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-sm">فوري</p>
                    <p className="text-xs text-slate-400">ادفع في أي كشك برقم مرجع</p>
                  </div>
                </button>
                <div className="relative flex items-center gap-3 my-2">
                  <span className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                  <span className="text-[10px] font-semibold text-slate-400">أو</span>
                  <span className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                </div>
                <button onClick={() => { setError(null); setMethod('code'); }} className="w-full p-4 rounded-xl border-2 border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 hover:border-emerald-400 dark:hover:border-emerald-700 transition flex items-center gap-3 text-right">
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-950/40 flex items-center justify-center shrink-0">
                    <KeyRound className="w-6 h-6 text-emerald-500" />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-sm">لديّ كود تفعيل</p>
                    <p className="text-xs text-slate-400">فعّل الكورس فوراً باستخدام كود</p>
                  </div>
                </button>
              </div>
            )}

            {method === 'code' && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center gap-2 mb-2">
                  <KeyRound className="w-5 h-5 text-emerald-500" />
                  <h3 className="font-bold text-sm">تفعيل بالكود</h3>
                </div>
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 p-4 text-xs text-emerald-700 dark:text-emerald-300">
                  أدخل كود التفعيل الخاص بهذا الكورس، وسيتم تفعيل الاشتراك مباشرة.
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">كود التفعيل:</label>
                  <input
                    value={activationCode}
                    onChange={(e) => setActivationCode(e.target.value.toUpperCase())}
                    placeholder="XXXX-XXXX-XXXX-XXXX"
                    className="input w-full text-center font-mono font-bold tracking-widest"
                    dir="ltr"
                    maxLength={40}
                  />
                </div>
                <div className="flex gap-2">
                  <button onClick={() => { setMethod(null); setError(null); }} className="btn-ghost px-4 py-2.5 text-sm border border-slate-200 dark:border-slate-700">رجوع</button>
                  <button onClick={handleRedeemCode} disabled={loading} className="btn-primary flex-1 py-2.5">
                    {loading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'تفعيل الكورس'}
                  </button>
                </div>
              </div>
            )}

            {(method === 'vodafone' || method === 'instapay') && config && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center gap-2 mb-2">
                  {method === 'vodafone' ? <Smartphone className="w-5 h-5 text-red-500" /> : <CreditCard className="w-5 h-5 text-purple-500" />}
                  <h3 className="font-bold text-sm">{method === 'vodafone' ? 'فودافون كاش' : 'إنستا باي'}</h3>
                </div>
                <div className={`rounded-xl p-4 space-y-2 ${method === 'vodafone' ? 'bg-red-50 dark:bg-red-950/30' : 'bg-purple-50 dark:bg-purple-950/30'}`}>
                  <p className="text-xs text-slate-500">حوّل المبلغ إلى:</p>
                  <div className="flex items-center justify-between">
                    <code className="font-mono text-base font-bold tracking-wider" dir="ltr">
                      {method === 'vodafone' ? config.vodafone_number : config.instapay_handle}
                    </code>
                    <button onClick={() => handleCopy(method === 'vodafone' ? config.vodafone_number : config.instapay_handle)} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-brand-500 transition">
                      {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className={`text-xs font-semibold ${method === 'vodafone' ? 'text-red-600 dark:text-red-400' : 'text-purple-600 dark:text-purple-400'}`}>المبلغ المطلوب: {course.price} جنيه</p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">الرقم الذي حوّلت منه:</label>
                    <input type="tel" value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)} placeholder="01xxxxxxxxx" className="input w-full text-sm" dir="ltr" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">قيمة المبلغ المحوّل:</label>
                    <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" className="input w-full text-sm" dir="ltr" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-2 text-slate-600 dark:text-slate-300">صورة إيصال التحويل:</label>
                    {screenshotUrl ? (
                      <div className="relative">
                        <img src={screenshotUrl} alt="تحويل" className="w-full rounded-xl max-h-48 object-cover" />
                        <button onClick={() => { setScreenshot(null); setScreenshotUrl(''); }} className="absolute top-2 left-2 w-8 h-8 rounded-lg bg-black/50 flex items-center justify-center text-white">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="block border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-6 text-center cursor-pointer hover:border-brand-300 transition">
                        <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                        <ImageIcon className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                        <p className="text-xs text-slate-400">اضغط لاختيار صورة</p>
                      </label>
                    )}
                  </div>
                </div>

                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-700 dark:text-amber-400 flex gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>سيتم إرسال طلبك بحالة "قيد المراجعة" ولن يُفعّل الكورس إلا بعد مراجعة الإدارة والموافقة عليه.</p>
                </div>

                <div className="flex gap-2">
                  <button onClick={() => setMethod(null)} className="btn-ghost px-4 py-2.5 text-sm border border-slate-200 dark:border-slate-700">رجوع</button>
                  <button onClick={handleSubmit} disabled={loading} className="btn-primary flex-1 py-2.5">
                    {loading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'إرسال طلب الاشتراك'}
                  </button>
                </div>
              </div>
            )}

            {method === 'fawry' && config && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center gap-2 mb-2">
                  <Store className="w-5 h-5 text-amber-500" />
                  <h3 className="font-bold text-sm">فوري</h3>
                </div>
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 p-4 space-y-2">
                  <p className="text-xs text-slate-500">كود التاجر:</p>
                  <code className="font-mono text-sm font-bold" dir="ltr">{config.fawry_merchant_code}</code>
                  <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 mt-2">المبلغ: {course.price} جنيه</p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-4 text-xs text-slate-500 dark:text-slate-400 space-y-2">
                  <p className="font-semibold text-slate-600 dark:text-slate-300">طريقة الدفع:</p>
                  <p>1. اضغط "توليد رقم الدفع" للحصول على رقم مرجع</p>
                  <p>2. اذهب لأقرب كشك فوري وادفع المبلغ</p>
                  <p>3. سيتم تفعيل الكورس بعد تأكيد الدفع من الإدارة</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setMethod(null)} className="btn-ghost px-4 py-2.5 text-sm border border-slate-200 dark:border-slate-700">رجوع</button>
                  <button onClick={handleSubmit} disabled={loading} className="btn-primary flex-1 py-2.5">
                    {loading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'توليد رقم الدفع'}
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 text-xs mt-3 animate-fade-in">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            {!student && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 text-xs mt-3">
                <AlertCircle className="w-4 h-4 shrink-0" />
                يجب تسجيل الدخول كطالب أولاً
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
