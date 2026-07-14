import { useEffect, useState } from 'react';
import { Home, BookOpen, BarChart3, Settings, Bell, Atom, Menu, X, Shield, UserCircle, LogOut, User, HelpCircle, Search, Sparkles, CalendarCheck } from 'lucide-react';
import { useSettings } from '../lib/settings';
import { useStudentAuth } from '../lib/student-auth';
import { useAdminAuth } from '../lib/admin-auth';

export type Page = 'home' | 'courses' | 'tutor' | 'plan' | 'qbank' | 'performance' | 'profile' | 'settings' | 'contact' | 'privacy' | 'terms' | 'not-found';

type NavItem = { id: Page; label: string; icon: typeof Home };

const navItems: NavItem[] = [
  { id: 'home', label: 'الرئيسية', icon: Home },
  { id: 'courses', label: 'الكورسات', icon: BookOpen },
  { id: 'plan', label: 'خطة المذاكرة', icon: CalendarCheck },
  { id: 'tutor', label: 'المساعد', icon: Sparkles },
  { id: 'qbank', label: 'بنك الأسئلة', icon: HelpCircle },
  { id: 'performance', label: 'أدائي', icon: BarChart3 },
  { id: 'profile', label: 'حسابي', icon: User },
  { id: 'settings', label: 'الإعدادات', icon: Settings },
];

type Props = {
  current: Page;
  onNavigate: (p: Page) => void;
  notifications: number;
  onNotificationsClick: () => void;
  onSearchClick: () => void;
  onAdminClick: () => void;
  onStudentLoginClick: () => void;
};

export default function Layout({ current, onNavigate, notifications, onNotificationsClick, onSearchClick, onAdminClick, onStudentLoginClick }: Props) {
  const { theme, toggleTheme } = useSettings();
  const { student, signOut } = useStudentAuth();
  const { user: adminUser } = useAdminAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNav = (p: Page) => {
    onNavigate(p);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Top bar */}
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'bg-white/80 dark:bg-slate-950/80 backdrop-blur-lg border-b border-slate-200 dark:border-slate-800 shadow-sm'
            : 'bg-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button onClick={() => handleNav('home')} className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center shadow-lg shadow-brand-600/30 group-hover:scale-105 transition-transform">
              <Atom className="w-6 h-6 text-white" />
            </div>
            <div className="hidden sm:block text-right">
              <div className="font-display font-bold text-lg leading-tight">الميكانيكي</div>
            </div>

          </button>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = current === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={`relative px-4 py-2 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center gap-2 ${
                    active
                      ? 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/50'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                  {active && (
                    <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-brand-500" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5">
            <button
              onClick={onSearchClick}
              className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              aria-label="بحث"
              title="بحث (Ctrl+K)"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              onClick={onNotificationsClick}
              className="relative w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              aria-label="الإشعارات"
            >
              <Bell className="w-5 h-5" />
              {notifications > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-accent-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                  {notifications}
                </span>
              )}
            </button>
            {student ? (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => signOut()}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
                  aria-label="تسجيل الخروج"
                  title="تسجيل الخروج"
                >
                  <LogOut className="w-4.5 h-4.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={onStudentLoginClick}
                className="h-10 px-3 rounded-xl flex items-center gap-2 text-sm font-semibold bg-brand-600 text-white hover:bg-brand-700 transition shadow-sm"
              >
                <UserCircle className="w-4.5 h-4.5" />
                <span className="hidden sm:inline">دخول الطالب</span>
              </button>
            )}
            {adminUser && (
              <button
                onClick={onAdminClick}
                className="hidden sm:flex w-10 h-10 rounded-xl items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                aria-label="لوحة الأدمن"
                title="لوحة الإدارة"
              >
                <Shield className="w-5 h-5" />
              </button>
            )}
            <button
              onClick={toggleTheme}
              className="hidden sm:flex w-10 h-10 rounded-xl items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              aria-label="تبديل الوضع"
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
            <button
              onClick={() => setMobileOpen((v) => !v)}
              className="md:hidden w-11 h-11 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              aria-label="القائمة"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        {mobileOpen && (
          <nav className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 animate-slide-in max-h-[75vh] overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = current === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={`w-full px-4 py-3 rounded-xl font-semibold text-sm transition flex items-center gap-3 mb-1 ${
                    active
                      ? 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/50'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {item.label}
                </button>
              );
            })}
            <div className="h-px bg-slate-200 dark:bg-slate-800 my-2" />
            <button
              onClick={() => { toggleTheme(); setMobileOpen(false); }}
              className="w-full px-4 py-3 rounded-xl font-semibold text-sm flex items-center gap-3 mb-1 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <span className="w-5 h-5 flex items-center justify-center">{theme === 'light' ? '🌙' : '☀️'}</span>
              {theme === 'light' ? 'الوضع الليلي' : 'الوضع النهاري'}
            </button>
            {adminUser && (
              <button
                onClick={() => { onAdminClick(); setMobileOpen(false); }}
                className="w-full px-4 py-3 rounded-xl font-semibold text-sm flex items-center gap-3 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Shield className="w-5 h-5" />
                لوحة الإدارة
              </button>
            )}
          </nav>
        )}

      </header>

      {/* Bottom nav (mobile) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800 px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = current === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={`flex-1 min-w-0 flex flex-col items-center gap-0.5 px-1 py-1.5 rounded-lg transition ${
                active ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-semibold truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </nav>

    </>
  );
}
