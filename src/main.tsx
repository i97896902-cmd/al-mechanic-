import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';

const rootElement = document.getElementById('root');

function renderStartupError(title: string, message: string) {
  if (!rootElement) return;
  rootElement.innerHTML = `
    <main dir="rtl" style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;font-family:Cairo,Tajawal,system-ui,sans-serif;background:#f8fafc;color:#0f172a">
      <section style="width:min(100%,560px);border:1px solid #e2e8f0;border-radius:20px;background:#ffffff;padding:28px;box-shadow:0 20px 60px rgba(15,23,42,.10);text-align:center">
        <h1 style="margin:0 0 12px;font-size:24px;line-height:1.4;font-weight:800">${title}</h1>
        <p style="margin:0;color:#475569;font-size:15px;line-height:1.9">${message}</p>
        <button type="button" onclick="window.location.reload()" style="margin-top:20px;border:0;border-radius:14px;background:#2563eb;color:#fff;padding:12px 20px;font-weight:700;cursor:pointer">إعادة المحاولة</button>
      </section>
    </main>
  `;
}

if (!rootElement) {
  console.error('Root element was not found.');
} else if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) {
  renderStartupError(
    'تعذّر تشغيل المنصة',
    'إعدادات الاتصال الأساسية غير مكتملة في نسخة النشر. تم منع الشاشة البيضاء حتى يتم تحميل نسخة صحيحة.'
  );
} else {
  import('./App.tsx')
    .then(({ default: App }) => {
      createRoot(rootElement).render(
        <StrictMode>
          <App />
        </StrictMode>
      );
    })
    .catch((error) => {
      console.error('Application startup failed.', error);
      renderStartupError('حدث خطأ أثناء فتح المنصة', 'تعذّر تحميل الواجهة. من فضلك أعد المحاولة بعد لحظات.');
    });
}
