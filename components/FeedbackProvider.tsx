// components/FeedbackProvider.tsx
import React, { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, Info, X, HelpCircle } from 'lucide-react';

export type ToastTone = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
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

type ToastListener = (message: string, tone: ToastTone) => void;
type ConfirmListener = (req: ConfirmState) => void;
type PromptListener = (req: PromptState) => void;

let toastListener: ToastListener | null = null;
let confirmListener: ConfirmListener | null = null;
let promptListener: PromptListener | null = null;

/**
 * Show a non-blocking dark-glass toast notification anywhere in the app.
 */
export function showToast(message: string, tone: ToastTone = 'info'): void {
  if (toastListener) {
    toastListener(message, tone);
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

  const addToast = useCallback((message: string, tone: ToastTone) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  useEffect(() => {
    toastListener = addToast;
    confirmListener = (req) => setConfirmState(req);
    promptListener = (req) => {
      setPromptValue(req.defaultValue);
      setPromptState(req);
    };
    return () => {
      toastListener = null;
      confirmListener = null;
      promptListener = null;
    };
  }, [addToast]);

  const handleConfirmClose = (accepted: boolean) => {
    if (!confirmState) return;
    const { resolve } = confirmState;
    setConfirmState(null);
    resolve(accepted);
  };

  const handlePromptClose = (value: string | null) => {
    if (!promptState) return;
    const { resolve } = promptState;
    setPromptState(null);
    setPromptValue('');
    resolve(value);
  };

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
              role="status"
              className={`pointer-events-auto backdrop-blur-xl border px-4 py-3.5 rounded-2xl shadow-2xl flex items-start gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200 ${styles}`}
            >
              <Icon size={18} className={`${iconColor} shrink-0 mt-0.5`} />
              <p className="text-xs sm:text-sm font-medium leading-snug flex-1">{t.message}</p>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                aria-label="Dismiss notification"
                className="text-white/50 hover:text-white transition-colors shrink-0"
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
            className="w-full max-w-md rounded-3xl bg-[#0b0b1c] border border-white/15 p-6 shadow-2xl animate-in zoom-in-95 duration-200"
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
                <h3 className="text-base font-black text-white">{confirmState.title}</h3>
                <p className="text-sm text-gray-300 mt-1 leading-relaxed">{confirmState.message}</p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 mt-6">
              <button
                type="button"
                onClick={() => handleConfirmClose(false)}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-bold text-xs uppercase tracking-wider transition-colors"
              >
                {confirmState.cancelLabel}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmClose(true)}
                className={`px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-colors ${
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
            className="w-full max-w-md rounded-3xl bg-[#0b0b1c] border border-white/15 p-6 shadow-2xl animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              handlePromptClose(promptValue.trim() ? promptValue.trim() : null);
            }}
          >
            <h3 className="text-base font-black text-white mb-1">{promptState.title}</h3>
            {promptState.message && (
              <p className="text-xs text-gray-400 mb-4 leading-relaxed">{promptState.message}</p>
            )}
            <input
              type={promptState.inputType || 'text'}
              value={promptValue}
              onChange={(e) => setPromptValue(e.target.value)}
              placeholder={promptState.placeholder}
              autoFocus
              className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/60"
            />
            <div className="flex items-center justify-end gap-3 mt-5">
              <button
                type="button"
                onClick={() => handlePromptClose(null)}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-bold text-xs uppercase tracking-wider transition-colors"
              >
                {promptState.cancelLabel}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs uppercase tracking-wider transition-colors"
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
