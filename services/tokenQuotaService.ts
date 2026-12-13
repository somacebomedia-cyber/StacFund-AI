// services/tokenQuotaService.ts
/**
 * Token Quota Service
 * Tracks monthly AI token usage and remaining quota for each StacFund tier
 * (Cadet 500k, Orbital 1M, Constellation 5M), starting accurately at 0 for new users.
 */

export interface QuotaInfo {
  used: number;
  limit: number;
  remaining: number;
  percentage: number;
}

function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function getStorageKey(userId: string | null | undefined): string {
  return `stacfund_ai_tokens_used_${userId || 'anon'}_${getCurrentMonthKey()}`;
}

/**
 * Gets the monthly token limit based on subscription plan.
 */
export function getMonthlyQuotaLimit(plan: string | null | undefined): number {
  const normalized = (plan || 'free').toLowerCase();
  if (normalized === 'pro' || normalized === 'orbital' || normalized === 'founder pro') {
    return 1_000_000; // 1M tokens
  }
  if (normalized === 'business' || normalized === 'constellation' || normalized === 'empire') {
    return 5_000_000; // 5M tokens
  }
  return 500_000; // 500k tokens for Cadet (Free)
}

/**
 * Gets real tracked token usage for the current billing month (starts at 0).
 */
export function getEstimatedTokenUsage(userId: string | null | undefined, _plan?: string | null): number {
  if (typeof window === 'undefined') return 0;
  const stored = localStorage.getItem(getStorageKey(userId));
  if (stored !== null) {
    const val = parseInt(stored, 10);
    return Number.isNaN(val) || val < 0 ? 0 : val;
  }
  return 0;
}

/**
 * Increments token usage when an AI request succeeds.
 */
export function recordAiQueryUsage(userId: string | null | undefined, plan: string | null | undefined, isStream: boolean = false): void {
  if (typeof window === 'undefined') return;

  const storageKey = getStorageKey(userId);
  const currentUsed = getEstimatedTokenUsage(userId, plan);
  const limit = getMonthlyQuotaLimit(plan);

  const queryCost = isStream ? 3200 : 2500;
  const newUsed = Math.min(limit, currentUsed + queryCost);

  localStorage.setItem(storageKey, String(newUsed));

  window.dispatchEvent(new CustomEvent('stacfund_token_usage_updated', {
    detail: { used: newUsed, limit }
  }));
}

/**
 * Retrieves the full quota information object for the user's active tier.
 */
export function getQuotaInfo(userId: string | null | undefined, plan: string | null | undefined): QuotaInfo {
  const limit = getMonthlyQuotaLimit(plan);
  const used = getEstimatedTokenUsage(userId, plan);
  const remaining = Math.max(0, limit - used);
  const percentage = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;

  return {
    used,
    limit,
    remaining,
    percentage,
  };
}
