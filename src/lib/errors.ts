import { toast } from 'sonner';
import { supabase } from './supabase';

export type ErrorScope =
  | 'auth'
  | 'payment'
  | 'subscription'
  | 'course'
  | 'lesson'
  | 'video'
  | 'quiz'
  | 'admin'
  | 'upload'
  | 'network'
  | 'boundary'
  | 'unhandled'
  | 'unknown';

/** Extract a human message from unknown error shapes (Supabase / fetch / Error / string). */
export function extractMessage(err: unknown): string {
  if (!err) return 'حدث خطأ غير معروف';
  if (typeof err === 'string') return err;
  if (err instanceof Error) return err.message;
  const anyErr = err as any;
  return (
    anyErr?.message ||
    anyErr?.error_description ||
    anyErr?.error?.message ||
    anyErr?.msg ||
    'حدث خطأ غير متوقع'
  );
}

/** Map raw errors to friendly Arabic messages by scope. */
export function friendlyMessage(scope: ErrorScope, err: unknown): string {
  const raw = (extractMessage(err) || '').toLowerCase();

  // Network
  if (raw.includes('failed to fetch') || raw.includes('networkerror') || raw.includes('network request failed')) {
    return 'تعذّر الاتصال بالخادم. تحقق من الإنترنت وحاول مجددًا.';
  }
  if (raw.includes('timeout')) return 'انتهت مهلة الطلب. حاول مرة أخرى.';

  // Auth-specific
  if (scope === 'auth') {
    if (raw.includes('invalid login') || raw.includes('invalid credentials')) return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
    if (raw.includes('email not confirmed')) return 'لم يتم تأكيد البريد الإلكتروني بعد.';
    if (raw.includes('already registered') || raw.includes('user already') || raw.includes('user_already_exists')) return 'هذا البريد مسجّل مسبقًا. سجّل الدخول مباشرة.';
    if (raw.includes('weak_password') || (raw.includes('password') && (raw.includes('short') || raw.includes('at least') || raw.includes('6 char')))) return 'كلمة المرور ضعيفة. استخدم 6 أحرف على الأقل.';
    if (raw.includes('invalid email') || raw.includes('email_address_invalid')) return 'صيغة البريد الإلكتروني غير صحيحة.';
    if (raw.includes('rate limit') || raw.includes('over_email_send') || raw.includes('over_request')) return 'محاولات كثيرة. انتظر قليلًا ثم أعد المحاولة.';
    if (raw.includes('pwned') || raw.includes('leaked')) return 'كلمة المرور هذه مسرّبة سابقًا. اختر كلمة أقوى.';
    if (raw.includes('signup') && raw.includes('disabled')) return 'التسجيل معطّل مؤقتًا.';
    return extractMessage(err) || 'تعذّر إتمام العملية. حاول مرة أخرى.';
  }

  // Payments
  if (scope === 'payment' || scope === 'subscription') {
    if (raw.includes('duplicate') || raw.includes('unique')) return 'يوجد طلب دفع سابق لهذا الكورس، بانتظار المراجعة.';
    if (raw.includes('code')) return 'الكود غير صحيح أو منتهي الصلاحية.';
    return 'تعذّر إرسال طلب الاشتراك. حاول مرة أخرى.';
  }

  // Uploads
  if (scope === 'upload') {
    if (raw.includes('exceeded') || raw.includes('too large') || raw.includes('size')) return 'حجم الملف كبير جدًا.';
    if (raw.includes('mime') || raw.includes('type')) return 'نوع الملف غير مدعوم.';
    return 'تعذّر رفع الملف. حاول مرة أخرى.';
  }

  // Content
  if (scope === 'course' || scope === 'lesson' || scope === 'video' || scope === 'quiz') {
    if (raw.includes('row-level security') || raw.includes('permission') || raw.includes('not authorized')) {
      return 'لا تملك صلاحية الوصول إلى هذا المحتوى.';
    }
    if (raw.includes('not found') || raw.includes('no rows')) return 'المحتوى المطلوب غير موجود.';
    return 'تعذّر تحميل المحتوى.';
  }

  // Admin
  if (scope === 'admin') {
    if (raw.includes('not authorized') || raw.includes('permission')) return 'صلاحيات غير كافية لتنفيذ هذه العملية.';
    return 'تعذّر تنفيذ العملية الإدارية.';
  }

  return extractMessage(err) || 'حدث خطأ غير متوقع.';
}

let lastLogAt = 0;
const seen = new Map<string, number>();

/**
 * Central error handler:
 *  - console.error with scope
 *  - insert into public.error_logs (best-effort, never throws)
 *  - shows Arabic toast (unless silent)
 */
export async function logError(
  scope: ErrorScope,
  err: unknown,
  options: { silent?: boolean; toastMessage?: string; meta?: Record<string, unknown> } = {}
) {
  const message = extractMessage(err);
  const friendly = options.toastMessage ?? friendlyMessage(scope, err);

  // Console (always)
  // eslint-disable-next-line no-console
  console.error(`[${scope}]`, err, options.meta ?? '');

  // Toast (unless silent) — dedupe identical toasts within 3s
  if (!options.silent) {
    const key = `${scope}:${friendly}`;
    const now = Date.now();
    const last = seen.get(key) ?? 0;
    if (now - last > 3000) {
      seen.set(key, now);
      toast.error(friendly);
    }
  }

  // Rate-limit DB logging to at most 1 write / 500ms to avoid loops
  const now = Date.now();
  if (now - lastLogAt < 500) return;
  lastLogAt = now;

  try {
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from('error_logs').insert({
      user_id: user?.id ?? null,
      scope,
      message: message.slice(0, 500),
      details: {
        stack: err instanceof Error ? err.stack?.slice(0, 2000) : null,
        meta: options.meta ?? null,
      },
      url: typeof window !== 'undefined' ? window.location.href : null,
      user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
    });
  } catch {
    // Never let logging itself throw
  }
}

/**
 * Wrap an async operation with try/catch + toast + logging.
 * Returns the value or `undefined` on failure.
 */
export async function tryRun<T>(
  scope: ErrorScope,
  fn: () => Promise<T>,
  options?: { silent?: boolean; toastMessage?: string; meta?: Record<string, unknown> }
): Promise<T | undefined> {
  try {
    return await fn();
  } catch (err) {
    logError(scope, err, options);
    return undefined;
  }
}

/** Install global handlers for uncaught errors / rejected promises. */
export function installGlobalErrorHandlers() {
  if (typeof window === 'undefined') return;
  if ((window as any).__errorHandlersInstalled) return;
  (window as any).__errorHandlersInstalled = true;

  window.addEventListener('error', (e) => {
    // Ignore ResizeObserver noise
    if (e.message?.includes('ResizeObserver')) return;
    logError('unhandled', e.error ?? e.message, { silent: true, meta: { filename: e.filename, lineno: e.lineno } });
  });

  window.addEventListener('unhandledrejection', (e) => {
    logError('unhandled', e.reason, { silent: true });
  });
}
