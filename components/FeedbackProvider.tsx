// components/FeedbackProvider.tsx
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { CheckCircle2, AlertTriangle, Info, X, HelpCircle } from 'lucide-react';
import { useDialogAccessibility } from '../utils/useDialogAccessibility';

export type ToastTone = 'success' | 'error' | 'warning' | 'info';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  durationMs?: number;
  action?: ToastAction;
}

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
  action?: ToastAction;
}

interface ConfirmState {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  resolve: (value: boolean) => void;
}

interface PromptState {
  title: string;
  message: string;
  placeholder?: string;
  defaultValue: string;
  confirmLabel: string;
  cancelLabel: string;
  inputType?: 'text' | 'url' | 'number';
  resolve: (value: string | null) => void;
}

type ToastListener = (message: string, tone: ToastTone, options?: ToastOptions) => void;
type ConfirmListener = (req: ConfirmState) => void;
type PromptListener = (req: PromptState) => void;

let toastListener: ToastListener | null = null;
let confirmListener: ConfirmListener | null = null;
let promptListener: PromptListener | null = null;

const TONE_DURATION_MS: Record<ToastTone, number> = {
  success: 3800,
  info: 4500,
  warning: 6000,
  error: 7500,
};

/**
 * Show a non-blocking dark-glass toast notification anywhere in the app.
 * Duration scales automatically by tone (longer for warnings/errors or toasts with an action).
 */
export function showToast(
  message: string,
  tone: ToastTone = 'info',
  options?: ToastOptions
): void {
  if (toastListener) {
    toastListener(message, tone, options);
  } else {
    console.info(`[StacFund ${tone}]`, message);
  }
}

/**
 * Show an in-app confirmation modal (replaces window.confirm for iframe/PWA safety).
 */
export function showConfirm(options: {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}): Promise<boolean> {
  return new Promise((resolve) => {
    if (!confirmListener) {
      resolve(false);
      return;
    }
    confirmListener({
      title: options.title || 'Please Confirm',
      message: options.message,
      confirmLabel: options.confirmLabel || 'Confirm',
      cancelLabel: options.cancelLabel || 'Cancel',
      destructive: options.destructive,
      resolve,
    });
  });
}

/**
 * Show an in-app input modal (replaces window.prompt for iframe/PWA safety).
 */
export function showPrompt(options: {
  title: string;
  message?: string;
  placeholder?: string;
  defaultValue?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  inputType?: 'text' | 'url' | 'number';
}): Promise<string | null> {
  return new Promise((resolve) => {
    if (!promptListener) {
      resolve(null);
      return;
    }
    promptListener({
      title: options.title,
      message: options.message || '',
      placeholder: options.placeholder || '',
      defaultValue: options.defaultValue || '',
      confirmLabel: options.confirmLabel || 'Continue',
      cancelLabel: options.cancelLabel || 'Cancel',
      inputType: options.inputType || 'text',
      resolve,
    });
  });
}

export const FeedbackHost: React.FC = () => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [promptState, setPromptState] = useState<PromptState | null>(null);
  const [promptValue, setPromptValue] = useState('');
  const timersRef = useRef<Map<number, number>>(new Map());

  const dismissToast = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback(
    (message: string, tone: ToastTone, options?: ToastOptions) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      const baseDuration = options?.durationMs ?? TONE_DURATION_MS[tone];
      const duration = options?.action ? Math.max(baseDuration, 6500) : baseDuration;

      setToasts((prev) => {
        const next = [...prev.slice(-3), { id, message, tone, action: options?.action }];
        return next;
      });

      const timer = window.setTimeout(() => {
        timersRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, duration);
      timersRef.current.set(id, timer);
    },
    []
  );

  useEffect(() => {
    toastListener = addToast;
    confirmListener = (req) => setConfirmState(req);
    promptListener = (req) => {
      setPromptValue(req.defaultValue);
      setPromptState(req);
    };
    const timers = timersRef.current;
    return () => {
      toastListener = null;
      confirmListener = null;
      promptListener = null;
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, [addToast]);

  const handleConfirmClose = useCallback((accepted: boolean) => {
    setConfirmState((current) => {
      if (!current) return null;
      current.resolve(accepted);
      return null;
    });
  }, []);

  const handlePromptClose = useCallback((value: string | null) => {
    setPromptState((current) => {
      if (!current) return null;
      current.resolve(value);
      return null;
    });
    setPromptValue('');
  }, []);

  const confirmDialogRef = useDialogAccessibility<HTMLDivElement>({
    isOpen: Boolean(confirmState),
    onClose: () => handleConfirmClose(false),
  });

  const promptDialogRef = useDialogAccessibility<HTMLFormElement>({
    isOpen: Boolean(promptState),
    onClose: () => handlePromptClose(null),
  });

  return (
    <>
      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-24 md:bottom-6 right-4 md:right-6 z-[300] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        {toasts.map((t) => {
          const styles =
            t.tone === 'success'
              ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-100'
              : t.tone === 'error'
                ? 'bg-red-950/95 border-red-500/40 text-red-100'
                : t.tone === 'warning'
                  ? 'bg-amber-950/95 border-amber-500/40 text-amber-100'
                  : 'bg-[#0d0d20]/95 border-purple-500/35 text-white';
          const Icon =
            t.tone === 'success'
              ? CheckCircle2
              : t.tone === 'error' || t.tone === 'warning'
                ? AlertTriangle
                : Info;
          const iconColor =
            t.tone === 'success'
              ? 'text-emerald-400'
              : t.tone === 'error'
                ? 'text-red-400'
                : t.tone === 'warning'
                  ? 'text-amber-400'
                  : 'text-purple-400';

          return (
            <div
              key={t.id}
              role={t.tone === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto backdrop-blur-xl border px-4 py-3.5 rounded-2xl shadow-2xl flex items-start gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200 ${styles}`}
            >
              <Icon size={18} className={`${iconColor} shrink-0 mt-0.5`} aria-hidden="true" />
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-medium leading-snug">{t.message}</p>
                {t.action && (
                  <button
                    type="button"
                    data-dither="off"
                    onClick={() => {
                      t.action?.onClick();
                      dismissToast(t.id);
                    }}
                    className="mt-2 inline-flex items-center px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-bold text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    {t.action.label}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss notification"
                className="text-white/60 hover:text-white transition-colors shrink-0 p-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>

      {/* Confirmation Modal */}
      {confirmState && (
        <div
          className="fixed inset-0 z-[320] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => handleConfirmClose(false)}
        >
          <div
            ref={confirmDialogRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="stacfund-confirm-title"
            aria-describedby="stacfund-confirm-desc"
            tabIndex={-1}
            className="w-full max-w-md rounded-3xl bg-[#0b0b1c] border border-white/15 p-6 shadow-2xl animate-in zoom-in-95 duration-200 focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3 mb-4">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  confirmState.destructive
                    ? 'bg-red-500/15 text-red-400 border border-red-500/30'
                    : 'bg-purple-500/15 text-purple-400 border border-purple-500/30'
                }`}
              >
                {confirmState.destructive ? <AlertTriangle size={20} /> : <HelpCircle size={20} />}
              </div>
              <div className="min-w-0">
                <h3 id="stacfund-confirm-title" className="text-base font-black text-white">{confirmState.title}</h3>
                <p id="stacfund-confirm-desc" className="text-sm text-gray-300 mt-1 leading-relaxed">{confirmState.message}</p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 mt-6">
              <button
                type="button"
                onClick={() => handleConfirmClose(false)}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-bold text-xs uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
              >
                {confirmState.cancelLabel}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmClose(true)}
                className={`px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  confirmState.destructive
                    ? 'bg-red-600 hover:bg-red-500 text-white'
                    : 'bg-purple-600 hover:bg-purple-500 text-white'
                }`}
              >
                {confirmState.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Prompt Modal */}
      {promptState && (
        <div
          className="fixed inset-0 z-[320] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => handlePromptClose(null)}
        >
          <form
            ref={promptDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="stacfund-prompt-title"
            aria-describedby={promptState.message ? 'stacfund-prompt-desc' : undefined}
            tabIndex={-1}
            className="w-full max-w-md rounded-3xl bg-[#0b0b1c] border border-white/15 p-6 shadow-2xl animate-in zoom-in-95 duration-200 focus:outline-none"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              handlePromptClose(promptValue.trim() ? promptValue.trim() : null);
            }}
          >
            <h3 id="stacfund-prompt-title" className="text-base font-black text-white mb-1">{promptState.title}</h3>
            {promptState.message && (
              <p id="stacfund-prompt-desc" className="text-xs text-gray-400 mb-4 leading-relaxed">{promptState.message}</p>
            )}
            <input
              type={promptState.inputType || 'text'}
              aria-label={promptState.title}
              value={promptValue}
              onChange={(e) => setPromptValue(e.target.value)}
              placeholder={promptState.placeholder}
              autoFocus
              className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500/60"
            />
            <div className="flex items-center justify-end gap-3 mt-5">
              <button
                type="button"
                onClick={() => handlePromptClose(null)}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-bold text-xs uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
              >
                {promptState.cancelLabel}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
              >
                {promptState.confirmLabel}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};

export default FeedbackHost;
