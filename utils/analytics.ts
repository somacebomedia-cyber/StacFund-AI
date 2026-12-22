// utils/analytics.ts
/**
 * Lightweight, POPIA-friendly optional product funnel analytics.
 *
 * Completely silent no-op unless VITE_PLAUSIBLE_DOMAIN or VITE_POSTHOG_KEY
 * is configured in environment variables. Never sends emails, names, IDs,
 * or uploaded document data.
 */

export type FunnelEvent =
  | 'signup'
  | 'profile_complete'
  | 'first_application'
  | 'pricing_viewed'
  | 'upgrade_completed';

type EventProps = Record<string, string | number | boolean>;

declare global {
  interface Window {
    plausible?: (eventName: string, options?: { props?: EventProps }) => void;
  }
}

const PLAUSIBLE_DOMAIN = (import.meta.env.VITE_PLAUSIBLE_DOMAIN || '').trim();
const POSTHOG_KEY = (import.meta.env.VITE_POSTHOG_KEY || '').trim();
const POSTHOG_HOST = (import.meta.env.VITE_POSTHOG_HOST || 'https://eu.i.posthog.com')
  .trim()
  .replace(/\/+$/, '');

let initialized = false;
let anonSessionId: string | null = null;

function getAnonId(): string {
  if (anonSessionId) return anonSessionId;
  try {
    const key = 'stacfund_anon_analytics_id';
    const existing = window.sessionStorage.getItem(key);
    if (existing) {
      anonSessionId = existing;
      return existing;
    }
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `sf_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(key, generated);
    anonSessionId = generated;
    return generated;
  } catch {
    anonSessionId = `sf_${Date.now()}`;
    return anonSessionId;
  }
}

/** Lazily injects Plausible's cookieless script if VITE_PLAUSIBLE_DOMAIN is set. */
export function initAnalytics(): void {
  if (initialized || typeof window === 'undefined' || typeof document === 'undefined') return;
  initialized = true;

  if (!PLAUSIBLE_DOMAIN) return;
  if (document.querySelector('script[data-stacfund-plausible="true"]')) return;

  const script = document.createElement('script');
  script.defer = true;
  script.dataset.domain = PLAUSIBLE_DOMAIN;
  script.dataset.stacfundPlausible = 'true';
  script.src = 'https://plausible.io/js/script.tagged-events.js';
  document.head.appendChild(script);
}

/** Emits a funnel milestone event to whichever privacy-friendly provider is configured. */
export function trackEvent(event: FunnelEvent, props?: EventProps): void {
  if (typeof window === 'undefined') return;

  if (PLAUSIBLE_DOMAIN) {
    initAnalytics();
    try {
      window.plausible?.(event, props ? { props } : undefined);
    } catch {
      // Ignore analytics errors
    }
  }

  if (POSTHOG_KEY) {
    try {
      const payload = JSON.stringify({
        api_key: POSTHOG_KEY,
        event,
        distinct_id: getAnonId(),
        properties: {
          ...props,
          $current_url: window.location.href,
          $pathname: window.location.pathname,
        },
        timestamp: new Date().toISOString(),
      });
      void fetch(`${POSTHOG_HOST}/capture/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Ignore analytics errors
    }
  }
}
