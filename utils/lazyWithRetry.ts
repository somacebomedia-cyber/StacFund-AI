// utils/lazyWithRetry.ts
import React, { lazy, ComponentType } from 'react';

const RELOAD_STORAGE_KEY = 'stacfund_chunk_reload_at';
const RELOAD_COOLDOWN_MS = 15_000;

function isDynamicImportError(error: unknown): boolean {
  const message = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    message.includes('failed to fetch dynamically imported module') ||
    message.includes('importing a module script failed') ||
    message.includes('error loading dynamically imported module') ||
    message.includes('loading chunk') ||
    message.includes('loading css chunk') ||
    message.includes('outdated optimize dep')
  );
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Drop-in replacement for React.lazy that survives transient Vite dev
 * dependency re-optimization (HTTP 504) and post-deploy stale chunk hashes:
 * 1. Retries the dynamic import once after a short backoff.
 * 2. If the chunk still fails to load (e.g. a new deployment replaced the hash),
 *    performs a single cooldown-guarded page reload so the browser loads the
 *    fresh manifest cleanly instead of crashing into the error boundary.
 */
export function lazyWithRetry<T extends ComponentType<never>>(
  importer: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      return await importer();
    } catch (firstError) {
      if (!isDynamicImportError(firstError)) {
        throw firstError;
      }

      // Short retry handles transient network blips and Vite late dep optimization
      await wait(400);
      try {
        return await importer();
      } catch (secondError) {
        if (typeof window !== 'undefined' && isDynamicImportError(secondError)) {
          try {
            const lastReload = Number(window.sessionStorage.getItem(RELOAD_STORAGE_KEY) || '0');
            if (Date.now() - lastReload > RELOAD_COOLDOWN_MS) {
              window.sessionStorage.setItem(RELOAD_STORAGE_KEY, String(Date.now()));
              window.location.reload();
              return new Promise<{ default: T }>((_resolve, reject) => {
                // Keep Suspense fallback visible briefly while reloading,
                // but never hang forever if the reload is blocked or slow.
                window.setTimeout(() => reject(secondError), 3500);
              });
            }
          } catch {
            // sessionStorage unavailable; fall through to ErrorBoundary
          }
        }
        throw secondError;
      }
    }
  });
}
