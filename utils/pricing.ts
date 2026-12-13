// utils/pricing.ts
// Single source of truth for subscription pricing, currency, and tier capabilities
// shared across frontend checkout, feature gates, and backend Paystack verification.

export type SubscriptionPlan = 'free' | 'pro' | 'business';
export type PaidPlan = 'pro' | 'business';
export type BillingCycle = 'monthly' | 'yearly';

export const PAYSTACK_CURRENCY = 'ZAR' as const;
export const USERS_COLLECTION = 'users' as const;

export interface PlanPricing {
  name: string;
  audience: string;
  monthlyZar: number;
  yearlyZar: number;
  monthlyRetailZar: number;
  yearlyRetailZar: number;
  monthlyAiTokensLabel: string;
}

export const PRICING_PLANS: Record<PaidPlan, PlanPricing> = {
  pro: {
    name: 'Orbital',
    audience: 'For founders drafting & applying',
    monthlyZar: 99,
    yearlyZar: 599,
    monthlyRetailZar: 299,
    yearlyRetailZar: 2999,
    monthlyAiTokensLabel: '1M AI tokens / mo',
  },
  business: {
    name: 'Constellation',
    audience: 'For funder-ready branded packs',
    monthlyZar: 399,
    yearlyZar: 2899,
    monthlyRetailZar: 799,
    yearlyRetailZar: 7999,
    monthlyAiTokensLabel: '5M AI tokens / mo',
  },
};

export function isValidPaidPlan(value: unknown): value is PaidPlan {
  return value === 'pro' || value === 'business';
}

export function isValidBillingCycle(value: unknown): value is BillingCycle {
  return value === 'monthly' || value === 'yearly';
}

/**
 * Returns the exact plan amount in the smallest currency unit (ZAR cents / kobo)
 * expected by Paystack.
 */
export function getPlanAmountInCents(plan: PaidPlan, cycle: BillingCycle): number {
  const planPricing = PRICING_PLANS[plan];
  const zarAmount = cycle === 'monthly' ? planPricing.monthlyZar : planPricing.yearlyZar;
  return zarAmount * 100;
}

export function normalizePlan(plan: string | null | undefined): SubscriptionPlan {
  const value = (plan || 'free').toLowerCase();
  if (value === 'business' || value === 'constellation' || value === 'empire') return 'business';
  if (value === 'pro' || value === 'orbital' || value === 'founder pro') return 'pro';
  return 'free';
}

export function getTierDisplayName(plan: string | null | undefined): string {
  const normalized = normalizePlan(plan);
  if (normalized === 'business') return 'Constellation';
  if (normalized === 'pro') return 'Orbital';
  return 'Cadet';
}

/** Orbital and Constellation unlock AI drafting, Auto-Fill, Logo, and Advert tools. */
export function canUsePaidDraftingTools(plan: string | null | undefined): boolean {
  const normalized = normalizePlan(plan);
  return normalized === 'pro' || normalized === 'business';
}

/** Only Constellation unlocks full visual designed templates, Brand Kit styling, and PDF exports. */
export function canUseVisualExports(plan: string | null | undefined): boolean {
  return normalizePlan(plan) === 'business';
}

/** Only Constellation unlocks AI Pitch Deck Designer. */
export function canUsePitchDeck(plan: string | null | undefined): boolean {
  return normalizePlan(plan) === 'business';
}

/** Only Constellation unlocks custom Brand Kit across exports. */
export function canUseBrandKit(plan: string | null | undefined): boolean {
  return normalizePlan(plan) === 'business';
}

/** Orbital and Constellation unlock multi-channel Email, Push & WhatsApp funding alerts. */
export function canUseFundingAlerts(plan: string | null | undefined): boolean {
  const normalized = normalizePlan(plan);
  return normalized === 'pro' || normalized === 'business';
}

