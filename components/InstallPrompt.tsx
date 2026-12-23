// components/InstallPrompt.tsx
import React, { useState, useEffect, useRef } from 'react';
import { Download, X, Share } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_STORAGE_KEY = 'stacfund_install_dismissed_until';
const VISIT_COUNT_KEY = 'stacfund_visit_count';
const SESSION_COUNTED_KEY = 'stacfund_visit_counted';
const DISMISS_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
const FIRST_VISIT_ENGAGEMENT_DELAY_MS = 90_000; // 90 s on first visit
const RETURNING_VISIT_DELAY_MS = 15_000; // 15 s on returning visits

function isDismissedRecently(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const until = Number(raw);
    return Number.isFinite(until) && Date.now() < until;
  } catch {
    return false;
  }
}

function recordDismissal(): void {
  try {
    localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now() + DISMISS_COOLDOWN_MS));
  } catch {
    // ignore storage quota errors
  }
}

function getAndIncrementVisitCount(): number {
  try {
    const current = Number(localStorage.getItem(VISIT_COUNT_KEY) || '0');
    const safeCount = Number.isFinite(current) && current > 0 ? current : 0;
    if (!sessionStorage.getItem(SESSION_COUNTED_KEY)) {
      const next = safeCount + 1;
      localStorage.setItem(VISIT_COUNT_KEY, String(next));
      sessionStorage.setItem(SESSION_COUNTED_KEY, '1');
      return next;
    }
    return Math.max(1, safeCount);
  } catch {
    return 1;
  }
}

function detectIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isClassicIOS = /iPad|iPhone|iPod/i.test(ua);
  const isIPadOSDesktop =
    navigator.platform === 'MacIntel' && typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 1;
  return isClassicIOS || isIPadOSDesktop;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    nav.standalone === true
  );
}

const InstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [engagementReady, setEngagementReady] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (detectStandalone() || isDismissedRecently()) return;

    const visitCount = getAndIncrementVisitCount();
    const delayMs = visitCount >= 2 ? RETURNING_VISIT_DELAY_MS : FIRST_VISIT_ENGAGEMENT_DELAY_MS;

    if (detectIOS()) {
      setIsIOS(true);
    }

    timerRef.current = window.setTimeout(() => {
      setEngagementReady(true);
    }, delayMs);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      if (isDismissedRecently()) return;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsVisible(false);
      setDeferredPrompt(null);
      recordDismissal();
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  useEffect(() => {
    if (!engagementReady || detectStandalone() || isDismissedRecently()) return;
    if (deferredPrompt || isIOS) {
      setIsVisible(true);
    }
  }, [engagementReady, deferredPrompt, isIOS]);

  const handleDismiss = () => {
    setIsVisible(false);
    recordDismissal();
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsVisible(false);
        recordDismissal();
      } else {
        handleDismiss();
      }
    } catch {
      handleDismiss();
    } finally {
      setDeferredPrompt(null);
    }
  };

  if (!isVisible) return null;

  return (
    <aside
      role="region"
      aria-label="Install StacFund app"
      className="fixed bottom-24 md:bottom-6 left-0 right-0 z-[160] px-4 pointer-events-none animate-in slide-in-from-bottom duration-500"
    >
      <div className="pointer-events-auto max-w-md mx-auto bg-white dark:bg-[#0a0a1a]/95 backdrop-blur-xl border border-slate-200 dark:border-white/15 rounded-2xl p-5 shadow-2xl relative overflow-hidden">
        <div className="hidden dark:block absolute top-0 right-0 w-32 h-32 bg-purple-600/15 rounded-full blur-3xl pointer-events-none" />

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install prompt"
          className="absolute top-2 right-2 min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-600 hover:text-slate-950 hover:bg-slate-100 dark:text-gray-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:focus-visible:ring-purple-400"
        >
          <X size={16} />
        </button>

        <div className="flex gap-4 pr-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center shrink-0 shadow-lg">
            <Download size={22} className="text-white" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h4 className="font-bold text-slate-950 dark:text-white text-sm mb-1">Install StacFund App</h4>
            <p className="text-xs text-slate-600 dark:text-gray-300 mb-3 leading-relaxed">
              Add to your home screen for instant launch, offline access, and faster performance.
            </p>

            {isIOS ? (
              <div className="text-xs text-slate-700 dark:text-gray-300 bg-slate-50 dark:bg-white/5 p-3 rounded-xl border border-slate-200 dark:border-white/10 leading-relaxed">
                Tap <Share size={13} className="inline mx-1 text-violet-700 dark:text-purple-300" aria-hidden="true" /> in Safari, then choose{' '}
                <span className="text-slate-950 dark:text-white font-bold">&ldquo;Add to Home Screen&rdquo;</span>.
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-gray-200 font-black text-xs px-4 py-2.5 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 dark:focus-visible:ring-purple-400"
                >
                  Install Now
                </button>
                <button
                  type="button"
                  data-dither="off"
                  onClick={handleDismiss}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-950 dark:text-gray-400 dark:hover:text-white px-3 py-2.5 rounded-xl transition-colors"
                >
                  Not now
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};

export default InstallPrompt;
