import { useEffect, useState } from 'react';
import { Toaster } from 'sonner';
import { SettingsProvider } from './lib/settings';
import { AdminAuthProvider, useAdminAuth } from './lib/admin-auth';
import { StudentAuthProvider, useStudentAuth } from './lib/student-auth';
import Layout, { type Page } from './components/Layout';
import NotificationsPanel from './components/NotificationsPanel';
import GlobalSearch from './components/GlobalSearch';
import ErrorBoundary from './components/ErrorBoundary';
import { installGlobalErrorHandlers } from './lib/errors';
import HomePage from './pages/HomePage';
import CoursesPage from './pages/CoursesPage';
import VideoPlayer from './pages/VideoPlayer';
import QuizPage from './pages/QuizPage';
import PerformancePage from './pages/PerformancePage';
import SettingsPage from './pages/SettingsPage';
import ProfilePage from './pages/ProfilePage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminDashboard from './pages/AdminDashboard';
import StudentLoginPage from './pages/StudentLoginPage';
import SubscriptionPage from './pages/SubscriptionPage';
import CourseDetailPage from './pages/CourseDetailPage';
import QuestionBankPage from './pages/QuestionBankPage';
import TutorPage from './pages/TutorPage';
import StudyPlanPage from './pages/StudyPlanPage';
import ContactPage from './pages/ContactPage';
import PrivacyPage from './pages/PrivacyPage';
import TermsPage from './pages/TermsPage';
import NotFoundPage from './pages/NotFoundPage';
import { useNotifications } from './lib/notifications';

type View =
  | { type: 'page'; page: Page }
  | { type: 'course'; courseId: string }
  | { type: 'lesson'; lessonId: string }
  | { type: 'quiz'; quizId: string }
  | { type: 'admin' }
  | { type: 'subscription' };

function AppInner() {
  const { user: adminUser, loading: adminLoading } = useAdminAuth();
  const { student, loading: studentLoading } = useStudentAuth();
  const [view, setView] = useState<View>({ type: 'page', page: 'home' });
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { unread } = useNotifications(student?.id);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const navigate = (p: Page) => setView({ type: 'page', page: p });
  const openCourse = (courseId: string) => setView({ type: 'course', courseId });
  const openLesson = (lessonId: string) => setView({ type: 'lesson', lessonId });
  const openQuiz = (quizId: string) => setView({ type: 'quiz', quizId });
  const back = () => setView({ type: 'page', page: 'courses' });

  if (view.type === 'admin') {
    if (adminLoading || studentLoading) {
      return <div className="min-h-screen flex items-center justify-center"><div className="animate-pulse w-8 h-8 rounded-full bg-brand-500" /></div>;
    }
    if (!adminUser) return <AdminLoginPage onBack={() => setView({ type: 'page', page: 'home' })} />;
    return <AdminDashboard onBack={() => setView({ type: 'page', page: 'home' })} />;
  }

  if (view.type === 'subscription') {
    if (studentLoading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-pulse w-8 h-8 rounded-full bg-brand-500" /></div>;
    if (!student) return <StudentLoginPage onBack={() => setView({ type: 'page', page: 'home' })} />;
    return <SubscriptionPage onBack={() => setView({ type: 'page', page: 'home' })} />;
  }

  if (studentLoading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-pulse w-8 h-8 rounded-full bg-brand-500" /></div>;
  if (!student) return <StudentLoginPage onBack={() => setView({ type: 'page', page: 'home' })} />;

  const currentPage: Page = view.type === 'page' ? view.page : 'courses';

  return (
    <div className="min-h-screen">
      <Layout
        current={currentPage}
        onNavigate={navigate}
        notifications={unread}
        onNotificationsClick={() => setNotifOpen(true)}
        onSearchClick={() => setSearchOpen(true)}
        onAdminClick={() => setView({ type: 'admin' })}
        onStudentLoginClick={() => setView({ type: 'subscription' })}
      />

      <main className="pb-20 md:pb-0">
        {view.type === 'page' && view.page === 'home' && (
          <HomePage
            onOpenLesson={openLesson}
            onNavigateCourses={() => navigate('courses')}
            onNavigate={(p) => navigate(p as Page)}
          />
        )}
        {view.type === 'page' && view.page === 'courses' && (
          <CoursesPage onOpenCourse={openCourse} />
        )}
        {view.type === 'page' && view.page === 'qbank' && <QuestionBankPage />}
        {view.type === 'page' && view.page === 'tutor' && <TutorPage />}
        {view.type === 'page' && view.page === 'plan' && <StudyPlanPage />}
        {view.type === 'page' && view.page === 'performance' && <PerformancePage />}
        {view.type === 'page' && view.page === 'profile' && <ProfilePage />}
        {view.type === 'page' && view.page === 'settings' && <SettingsPage onOpenSubscription={() => setView({ type: 'subscription' })} />}
        {view.type === 'page' && view.page === 'contact' && <ContactPage />}
        {view.type === 'page' && view.page === 'privacy' && <PrivacyPage />}
        {view.type === 'page' && view.page === 'terms' && <TermsPage />}
        {view.type === 'page' && view.page === 'not-found' && <NotFoundPage onHome={() => navigate('home')} />}
        {view.type === 'course' && (
          <CourseDetailPage courseId={view.courseId} onBack={() => navigate('courses')} onOpenLesson={openLesson} onOpenQuiz={openQuiz} />
        )}
        {view.type === 'lesson' && (
          <VideoPlayer lessonId={view.lessonId} onBack={back} onOpenQuiz={openQuiz} />
        )}
        {view.type === 'quiz' && <QuizPage quizId={view.quizId} onBack={back} />}
      </main>

      <NotificationsPanel open={notifOpen} onClose={() => setNotifOpen(false)} />
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} onOpenCourse={openCourse} onOpenLesson={openLesson} />
    </div>
  );
}

export default function App() {
  useEffect(() => { installGlobalErrorHandlers(); }, []);
  return (
    <ErrorBoundary>
      <SettingsProvider>
        <AdminAuthProvider>
          <StudentAuthProvider>
            <AppInner />
            <Toaster position="top-center" richColors closeButton dir="rtl" toastOptions={{ style: { fontFamily: 'inherit' } }} />
          </StudentAuthProvider>
        </AdminAuthProvider>
      </SettingsProvider>
    </ErrorBoundary>
  );
}
