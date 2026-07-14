import { Atom, Home } from 'lucide-react';

type Props = { onHome: () => void };

export default function NotFoundPage({ onHome }: Props) {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 animate-fade-in">
      <div className="text-center max-w-md">
        <div className="relative inline-flex mb-6">
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-2xl shadow-brand-600/30 animate-float">
            <Atom className="w-12 h-12 text-white" />
          </div>
          <span className="absolute -top-3 -left-3 text-4xl">⚛️</span>
        </div>
        <h1 className="font-display font-bold text-7xl heading-gradient mb-2">404</h1>
        <p className="font-display font-bold text-xl mb-2">هذه الصفحة خارج نطاق قوانين الفيزياء</p>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">لم نجد الصفحة التي تبحث عنها. جرّب الرجوع للرئيسية.</p>
        <button onClick={onHome} className="btn-primary px-6 py-2.5"><Home className="w-4 h-4" /> العودة للرئيسية</button>
      </div>
    </div>
  );
}
