import { FileText } from 'lucide-react';

export default function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 pb-24 md:pb-10 animate-fade-in">
      <div className="text-center mb-8">
        <div className="w-14 h-14 rounded-2xl bg-brand-500/10 flex items-center justify-center mx-auto mb-3"><FileText className="w-7 h-7 text-brand-500" /></div>
        <h1 className="font-display font-bold text-3xl md:text-4xl heading-gradient mb-2">شروط الاستخدام</h1>
        <p className="text-xs text-slate-400">آخر تحديث: {new Date().toLocaleDateString('ar-EG')}</p>
      </div>
      <div className="card p-6 space-y-5 text-sm leading-loose text-slate-600 dark:text-slate-300">
        <p>باستخدامك لمنصة "الميكانيكي" فإنك توافق على الشروط التالية.</p>

        <section>
          <h2 className="font-bold text-base text-slate-900 dark:text-white mb-2">1) الحساب والاستخدام</h2>
          <ul className="list-disc pr-5 space-y-1">
            <li>الحساب شخصي ولا يجوز مشاركته مع أي طرف آخر.</li>
            <li>على الطالب إدخال بيانات صحيحة عند التسجيل، خاصة الصف الدراسي ورقم ولي الأمر.</li>
            <li>يُمنع رفع أي محتوى مسيء أو غير قانوني عبر النماذج المتاحة.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-bold text-base text-slate-900 dark:text-white mb-2">2) الاشتراك والدفع</h2>
          <ul className="list-disc pr-5 space-y-1">
            <li>يتم الاشتراك عن طريق التحويل البنكي أو باستخدام كود اشتراك صالح.</li>
            <li>يُفعَّل الكورس بعد مراجعة الأدمن للطلب والتأكد من صحة عملية الدفع.</li>
            <li>لا يُسترد المبلغ بعد تفعيل الاشتراك ومشاهدة أكثر من محاضرة واحدة.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-bold text-base text-slate-900 dark:text-white mb-2">3) الملكية الفكرية</h2>
          <p>جميع الفيديوهات والملفات والامتحانات ملك خاص لـ "مستر أحمد العطار". يُمنع نسخ أو إعادة نشر أو مشاركة أي محتوى بدون إذن كتابي. أي مخالفة تعرّض المستخدم للمساءلة القانونية وإلغاء اشتراكه دون استرداد.</p>
        </section>

        <section>
          <h2 className="font-bold text-base text-slate-900 dark:text-white mb-2">4) المحتوى والتحديثات</h2>
          <p>نحرص على تقديم محتوى دقيق ومحدث، لكن قد يتم تعديل الكورسات أو إضافة أو حذف محاضرات لتحسين التجربة التعليمية.</p>
        </section>

        <section>
          <h2 className="font-bold text-base text-slate-900 dark:text-white mb-2">5) إيقاف الحساب</h2>
          <p>يحق للمنصة إيقاف أي حساب في حال ثبت مشاركته أو محاولته الوصول لمحتوى غير مشترك فيه أو الإخلال بالشروط.</p>
        </section>

        <section>
          <h2 className="font-bold text-base text-slate-900 dark:text-white mb-2">6) الدعم والتواصل</h2>
          <p>لأي استفسار حول الاشتراك أو المحتوى تواصل معنا عبر واتساب الدعم 01144158508 أو من صفحة "تواصل معنا".</p>
        </section>
      </div>
    </div>
  );
}
