import { Shield } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 pb-24 md:pb-10 animate-fade-in">
      <div className="text-center mb-8">
        <div className="w-14 h-14 rounded-2xl bg-brand-500/10 flex items-center justify-center mx-auto mb-3"><Shield className="w-7 h-7 text-brand-500" /></div>
        <h1 className="font-display font-bold text-3xl md:text-4xl heading-gradient mb-2">سياسة الخصوصية</h1>
        <p className="text-xs text-slate-400">آخر تحديث: {new Date().toLocaleDateString('ar-EG')}</p>
      </div>
      <div className="card p-6 space-y-5 text-sm leading-loose text-slate-600 dark:text-slate-300">
        <p>هذه الصفحة يحرّرها مالك منصة "الميكانيكي" لتوضيح الممارسات الخاصة بجمع واستخدام بيانات طلاب المنصة. تلتزم المنصة بحماية خصوصيتك واستخدام بياناتك بشكل مسؤول.</p>

        <section>
          <h2 className="font-bold text-base text-slate-900 dark:text-white mb-2">1) البيانات التي نجمعها</h2>
          <ul className="list-disc pr-5 space-y-1">
            <li>بيانات الحساب: الاسم، البريد الإلكتروني، رقم هاتف الطالب، رقم هاتف ولي الأمر، والصف الدراسي.</li>
            <li>بيانات الاشتراك والدفع: قيمة التحويل، رقم العملية، والصورة المرفقة كإيصال دفع.</li>
            <li>بيانات الاستخدام: التقدم في الدروس، نتائج الامتحانات، النقاط، والشهادات.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-bold text-base text-slate-900 dark:text-white mb-2">2) كيف نستخدم بياناتك</h2>
          <ul className="list-disc pr-5 space-y-1">
            <li>إنشاء وتشغيل حساب الطالب داخل المنصة وتقديم المحتوى المناسب لصفه.</li>
            <li>مراجعة طلبات الاشتراك وتفعيل الكورسات بعد التأكد من التحويل.</li>
            <li>تتبع تقدم الطالب وإصدار الشهادات وإعلامه بالمستجدات.</li>
            <li>تحسين تجربة المنصة وحلّ المشكلات الفنية.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-bold text-base text-slate-900 dark:text-white mb-2">3) حماية البيانات</h2>
          <p>نستخدم مزوّد بنية تحتية سحابية موثوقاً به لتخزين البيانات وتشفير الاتصال، مع تفعيل صلاحيات على مستوى الصفوف (RLS) بحيث لا يستطيع أي طالب الوصول إلى بيانات طالب آخر. لا يعني ذلك شهادة اعتماد رسمية، وإنما ممارسات تشغيلية داخلية.</p>
        </section>

        <section>
          <h2 className="font-bold text-base text-slate-900 dark:text-white mb-2">4) مشاركة البيانات</h2>
          <p>لا نبيع بيانات الطلاب لأي طرف ثالث. قد نشارك بيانات محدودة مع مزوّدي الخدمة اللازمين لتشغيل المنصة فقط (استضافة، تخزين، بريد).</p>
        </section>

        <section>
          <h2 className="font-bold text-base text-slate-900 dark:text-white mb-2">5) حقوق الطالب / ولي الأمر</h2>
          <ul className="list-disc pr-5 space-y-1">
            <li>الاطلاع على البيانات الشخصية وتحديثها من صفحة "حسابي".</li>
            <li>طلب حذف الحساب عبر التواصل مع فريق الدعم.</li>
            <li>الاعتراض على استخدام معيّن للبيانات.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-bold text-base text-slate-900 dark:text-white mb-2">6) التواصل</h2>
          <p>لأي استفسار خاص بالخصوصية، تواصل معنا عبر صفحة "تواصل معنا" أو واتساب الدعم على 01144158508.</p>
        </section>
      </div>
    </div>
  );
}
