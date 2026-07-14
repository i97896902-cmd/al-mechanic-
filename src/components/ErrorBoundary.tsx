import { Component, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { logError } from '../lib/errors';

type Props = { children: ReactNode; fallback?: ReactNode };
type State = { hasError: boolean; error: Error | null };

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    logError('boundary', error, { silent: true, meta: { componentStack: info.componentStack } });
  }

  handleReset = () => this.setState({ hasError: false, error: null });
  handleHome = () => { window.location.href = '/'; };

  render() {
    if (!this.state.hasError) return this.props.children;
    if (this.props.fallback) return this.props.fallback;

    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-background text-foreground">
        <div className="max-w-md w-full rounded-2xl border border-border bg-card p-6 shadow-lg text-center">
          <div className="mx-auto w-14 h-14 rounded-full bg-red-500/10 flex items-center justify-center mb-4">
            <AlertTriangle className="w-7 h-7 text-red-500" />
          </div>
          <h2 className="text-xl font-bold mb-2">حدث خطأ غير متوقع</h2>
          <p className="text-sm text-muted-foreground mb-4">
            حصلت مشكلة أثناء عرض هذا الجزء من المنصة. تم تسجيل الخطأ تلقائيًا وسنراجعه في أقرب وقت.
          </p>
          {this.state.error?.message && (
            <p className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-2 mb-4 break-all">
              {this.state.error.message}
            </p>
          )}
          <div className="flex gap-2 justify-center">
            <button
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-500 text-white text-sm font-medium hover:bg-brand-600 transition"
            >
              <RefreshCw className="w-4 h-4" />
              إعادة المحاولة
            </button>
            <button
              onClick={this.handleHome}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-border text-sm font-medium hover:bg-muted transition"
            >
              <Home className="w-4 h-4" />
              العودة للرئيسية
            </button>
          </div>
        </div>
      </div>
    );
  }
}
