// components/PricingModal.tsx

import React, { useState } from 'react';
import {
  X,
  Check,
  Minus,
  Zap,
  Rocket,
  Crown,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { User } from '../types';
import { usePaystackPayment } from 'react-paystack';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../services/firebase';
import { showToast } from './FeedbackProvider';
import {
  BillingCycle,
  getPlanAmountInCents,
  normalizePlan,
  PaidPlan,
  PAYSTACK_CURRENCY,
  PRICING_PLANS,
  USERS_COLLECTION,
} from '../utils/pricing';
import { useDialogAccessibility } from '../utils/useDialogAccessibility';
import { CosmicCardBackdrop } from './ui/CosmicCardBackdrop';

interface PricingModalProps {
  user: User | null;
  onClose: () => void;
  onUpgrade: (plan: PaidPlan, cycle: BillingCycle) => void;
  onRequireAuth?: () => void;
}

interface PaystackSuccessPayload {
  reference?: string;
  trxref?: string;
  status?: string;
}

interface PaystackVerifyResponse {
  status?: boolean;
  verified?: boolean;
  firestoreUpdated?: boolean;
  error?: string;
  data?: {
    status?: string;
  };
}

interface ComparisonRow {
  label: string;
  cadet: string | boolean;
  orbital: string | boolean;
  constellation: string | boolean;
}

const CADET_FEATURES: string[] = [
  'SA Funding Directory & Eligibility Search',
  'Compliance Readiness Score & Documents Vault',
  'Application Pipeline & Cutoff Countdown Radar',
  'Offline Form Digitizer (Camera Scan)',
  '1 Business Profile · 500k AI tokens / mo',
];

const ORBITAL_FEATURES: string[] = [
  'Everything in Cadet',
  'Funding Alerts (Email, Push & WhatsApp)',
  'Funder Form Auto-Fill (NYDA, SEDFA & Municipal)',
  'AI Business Plan Studio (text-only · built-in financials)',
  'AI Proposal Studio (text-only · Copy, .txt & plain .docx)',
  'AI Logo & Advert Generator · 1M AI tokens / mo',
];

const CONSTELLATION_FEATURES: string[] = [
  'Everything in Orbital',
  'Full Visual Business Plan & Proposal Designer (PDF & branded .docx)',
  'AI Pitch Deck Designer (visual slides & PPTX/PDF export)',
  'Custom Brand Kit (logo, colours & tagline across exports)',
  '5× AI Quota (5M tokens / mo) & Priority 24/7 Support',
];

const COMPARISON_ROWS: ComparisonRow[] = [
  {
    label: 'SA Funding Search, Readiness & Vault',
    cadet: true,
    orbital: true,
    constellation: true,
  },
  {
    label: 'Cutoff Countdowns & Offline Form Digitizer',
    cadet: true,
    orbital: true,
    constellation: true,
  },
  {
    label: 'Multi-Channel Funding Alerts',
    cadet: false,
    orbital: 'Email, Push & WhatsApp',
    constellation: 'Email, Push & WhatsApp',
  },
  {
    label: 'Funder Form Auto-Fill, AI Logo & Adverts',
    cadet: false,
    orbital: true,
    constellation: true,
  },
  {
    label: 'AI Business Plans (incl. Financials) & Proposals',
    cadet: false,
    orbital: 'Text-only (Copy, .txt, .docx)',
    constellation: 'Full Visual (PDF & Branded .docx)',
  },
  {
    label: 'Visual Templates & Custom Brand Kit',
    cadet: false,
    orbital: false,
    constellation: true,
  },
  {
    label: 'AI Pitch Deck Designer & Slide Export',
    cadet: false,
    orbital: false,
    constellation: true,
  },
  {
    label: 'Monthly AI Token Quota',
    cadet: '500k',
    orbital: '1M',
    constellation: '5M',
  },
  {
    label: 'Support',
    cadet: 'Standard',
    orbital: 'Standard',
    constellation: 'Priority 24/7',
  },
];

const formatRand = (amount: number): string => `R${amount.toLocaleString('en-ZA')}`;

const renderComparisonCell = (value: string | boolean, accent: 'slate' | 'purple' | 'amber') => {
  if (value === true) {
    const iconColor =
      accent === 'amber'
        ? 'text-amber-700 dark:text-amber-400'
        : accent === 'purple'
          ? 'text-violet-700 dark:text-purple-400'
          : 'text-emerald-700 dark:text-emerald-400';
    return <Check size={16} className={`mx-auto ${iconColor}`} aria-label="Included" />;
  }
  if (value === false) {
    return <Minus size={15} className="mx-auto text-slate-400 dark:text-slate-500" aria-label="Not included" />;
  }
  const textColor =
    accent === 'amber'
      ? 'text-amber-900 dark:text-amber-200 font-semibold'
      : accent === 'purple'
        ? 'text-slate-900 dark:text-slate-100 font-semibold'
        : 'text-slate-700 dark:text-slate-400';
  return <span className={`text-xs tabular-nums ${textColor}`}>{value}</span>;
};

const PricingModal: React.FC<PricingModalProps> = ({ user, onClose, onUpgrade, onRequireAuth }) => {
  const [selectedPlan, setSelectedPlan] = useState<PaidPlan | null>(null);
  const [billing, setBilling] = useState<BillingCycle>('yearly');
  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const currentPlan = normalizePlan(user?.subscriptionPlan);
  const currentCycle: BillingCycle = user?.billingCycle === 'yearly' ? 'yearly' : 'monthly';

  const dialogRef = useDialogAccessibility<HTMLDivElement>({
    isOpen: true,
    onClose,
    disableEscape: isProcessing,
  });

  const publicKey = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || '';
  const initializePayment = usePaystackPayment({ publicKey });

  const handleSuccess = async (
    rawPayload: PaystackSuccessPayload | string | undefined,
    plan: PaidPlan,
    cycle: BillingCycle
  ) => {
    const reference =
      typeof rawPayload === 'string'
        ? rawPayload
        : rawPayload?.reference || rawPayload?.trxref || '';

    if (!reference) {
      setCheckoutError('Payment succeeded, but no transaction reference was returned. Please contact support.');
      return;
    }

    setIsProcessing(true);
    setCheckoutError(null);

    try {
      const currentAuthUser = auth.currentUser;
      if (!currentAuthUser) {
        setCheckoutError(
          `Your session expired before verification completed. Please sign in again and share reference ${reference} with support.`
        );
        return;
      }

      const idToken = await currentAuthUser.getIdToken();

      const response = await fetch('/api/paystack/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          reference,
          plan,
          cycle,
        }),
      });

      const data = (await response.json()) as PaystackVerifyResponse;

      if (response.ok && (data.verified === true || (data.status === true && data.data?.status === 'success'))) {
        if (!data.firestoreUpdated && user) {
          console.warn(
            `[PricingModal] Payment ${reference} verified by Paystack; server-side Firestore sync requires FIREBASE_SERVICE_ACCOUNT_KEY.`
          );
        }

        showToast(`Welcome to ${PRICING_PLANS[plan].name} (${cycle})! Your plan is now active.`, 'success');
        onUpgrade(plan, cycle);
      } else {
        setCheckoutError(
          `${data.error || 'Payment verification failed.'} If you were charged, please contact support with reference ${reference}.`
        );
      }
    } catch {
      setCheckoutError(
        `Could not reach the server to verify your payment. If you were charged, please contact support with reference ${reference}.`
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    setSelectedPlan(null);
  };

  const startCheckout = (plan: PaidPlan) => {
    setCheckoutError(null);

    if (!user || !auth.currentUser) {
      if (onRequireAuth) {
        onClose();
        onRequireAuth();
        return;
      }
      setCheckoutError('Please sign in to your account before upgrading your plan.');
      return;
    }

    if (!publicKey) {
      setCheckoutError('Online checkout is not configured yet. Please contact support to activate your plan.');
      return;
    }

    const activeCycle = billing;
    const reference = `stacfund_${plan}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    setSelectedPlan(plan);
    initializePayment({
      config: {
        reference,
        email: user.email,
        amount: getPlanAmountInCents(plan, activeCycle),
        currency: PAYSTACK_CURRENCY,
        metadata: {
          userId: user.id,
          plan,
          cycle: activeCycle,
          custom_fields: [
            {
              display_name: 'Plan',
              variable_name: 'plan',
              value: PRICING_PLANS[plan].name,
            },
            {
              display_name: 'Billing Cycle',
              variable_name: 'billing_cycle',
              value: activeCycle,
            },
          ],
        },
      },
      onSuccess: (payload) => {
        void handleSuccess(payload as PaystackSuccessPayload | string | undefined, plan, activeCycle);
      },
      onClose: handleClose,
    });
  };

  const proPlan = PRICING_PLANS.pro;
  const businessPlan = PRICING_PLANS.business;

  const proYearlySavings = proPlan.monthlyZar * 12 - proPlan.yearlyZar;
  const businessYearlySavings = businessPlan.monthlyZar * 12 - businessPlan.yearlyZar;
  const proYearlyDiscountPct = Math.round((proYearlySavings / (proPlan.monthlyZar * 12)) * 100);
  const businessYearlyDiscountPct = Math.round(
    (businessYearlySavings / (businessPlan.monthlyZar * 12)) * 100
  );

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pricing-modal-title"
      tabIndex={-1}
      onClick={(event) => {
        if (event.target === event.currentTarget && !isProcessing) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[200] flex items-stretch sm:items-center justify-center p-0 sm:p-5 bg-slate-950/60 dark:bg-black/90 backdrop-blur-md animate-in fade-in duration-200 focus:outline-none"
    >
      <div className="relative w-full h-[100dvh] sm:h-auto sm:max-h-[92vh] sm:max-w-6xl bg-[#f4f6fa] dark:bg-[#050510] text-slate-950 dark:text-white rounded-none sm:rounded-3xl border-0 sm:border sm:border-slate-200 dark:sm:border-white/10 shadow-2xl overflow-hidden flex flex-col">
        <button
          type="button"
          onClick={onClose}
          disabled={isProcessing}
          aria-label="Close pricing modal"
          className="absolute top-3 right-3 sm:top-5 sm:right-5 z-50 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/90 dark:bg-[#050510]/80 backdrop-blur-md border border-slate-300 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/20 text-slate-800 dark:text-white shadow-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 disabled:opacity-50"
        >
          <X size={20} />
        </button>

        {/* Single Unified Scroll Surface: Header + Tier Cards + Comparison Matrix */}
        <div className="flex-1 overflow-y-auto overscroll-contain custom-scrollbar">
          {/* Header (scrolls naturally with the pricing cards) */}
          <div className="text-center pt-14 sm:pt-8 pb-6 px-5 sm:px-14 border-b border-slate-200 dark:border-white/10 bg-gradient-to-b from-violet-100/70 dark:from-purple-950/35 to-white/40 dark:to-transparent">
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-400 tabular-nums mb-2.5 leading-relaxed">
              Early Adopter Pricing
              <span className="text-slate-400 mx-2">·</span>
              Introductory ZAR Launch Rates
              <span className="text-slate-400 mx-2">·</span>
              Billed securely via Paystack
            </p>
            <h2
              id="pricing-modal-title"
              className="text-2xl sm:text-3xl font-black text-slate-950 dark:text-white tracking-tight text-balance mb-2"
            >
              Choose Your Funding Engine
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm max-w-2xl mx-auto leading-relaxed">
              Start free with SA funding discovery and readiness tools, upgrade to Orbital for AI drafting and alerts, or unlock Constellation for designed PDFs, Pitch Decks, and your Brand Kit.
            </p>

            {!publicKey && user && (
              <div className="mx-auto max-w-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/25 p-3 rounded-xl flex gap-3 text-amber-900 dark:text-amber-200 text-xs mt-4 text-left">
                <AlertCircle size={18} className="shrink-0 text-amber-700 dark:text-amber-400 mt-0.5" />
                <p>
                  Online card checkout is currently being finalised. Please contact support to activate your plan immediately.
                </p>
              </div>
            )}

            {checkoutError && (
              <div
                role="alert"
                className="mx-auto max-w-xl bg-red-50 dark:bg-red-500/10 border border-red-300 dark:border-red-500/30 p-3.5 rounded-xl flex items-start gap-3 text-red-800 dark:text-red-200 text-xs mt-4 text-left"
              >
                <AlertCircle size={18} className="shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
                <p className="leading-relaxed">{checkoutError}</p>
              </div>
            )}

            {/* Billing Toggle */}
            <div className="flex justify-center mt-5">
              <div className="bg-slate-200/80 dark:bg-white/5 p-1 rounded-xl inline-flex border border-slate-300 dark:border-white/10" role="tablist" aria-label="Billing cycle">
                <button
                  type="button"
                  role="tab"
                  aria-selected={billing === 'monthly'}
                  data-dither="off"
                  onClick={() => setBilling('monthly')}
                  disabled={isProcessing}
                  className={`px-5 py-2.5 sm:py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                    billing === 'monthly'
                      ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950 shadow-sm'
                      : 'text-slate-700 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={billing === 'yearly'}
                  data-dither="off"
                  onClick={() => setBilling('yearly')}
                  disabled={isProcessing}
                  className={`px-5 py-2.5 sm:py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                    billing === 'yearly'
                      ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950 shadow-sm'
                      : 'text-slate-700 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  <span>Yearly</span>
                  <span className={billing === 'yearly' ? 'text-emerald-300 dark:text-emerald-700 font-extrabold' : 'text-emerald-700 dark:text-emerald-400 font-bold'}>
                    Save up to 50%
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Body: Tier Cards + Comparison Matrix */}
          <div className="p-5 sm:p-8 pb-12 sm:pb-10 space-y-10">
            {/* 3-Tier Pricing Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 max-w-5xl mx-auto items-stretch">
            {/* Cadet (Free) */}
            <div data-cosmic-scene="custom" className="sf-cosmic-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] shadow-sm dark:shadow-none p-6 sm:p-7 flex flex-col">
              <CosmicCardBackdrop variant="lunar-arc" intensity="balanced" scrim="top-left" phase={0} />
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-slate-300">
                  <Rocket size={20} />
                </div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Free Forever
                </span>
              </div>

              <h3 className="text-xl font-black text-slate-950 dark:text-white">Cadet</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 mb-5">For exploring SA funding &amp; readiness</p>

              <div className="mb-6 pb-5 border-b border-slate-200 dark:border-white/10">
                <div className="flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-4xl font-black text-slate-950 dark:text-white">R0</span>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">/ forever</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5">No card required</p>
              </div>

              <ul className="space-y-3 mb-7 flex-1">
                {CADET_FEATURES.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300 leading-snug">
                    <Check size={16} className="text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              {!user && onRequireAuth ? (
                <button
                  onClick={() => {
                    onClose();
                    onRequireAuth();
                  }}
                  className="sf-dither-btn sf-dither-glass w-full py-3.5 px-4 text-xs font-bold whitespace-nowrap"
                >
                  Create Free Account
                </button>
              ) : (
                <button
                  disabled
                  className="w-full py-3.5 px-4 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 text-xs font-bold cursor-not-allowed whitespace-nowrap"
                >
                  {currentPlan === 'free' ? 'Current Plan' : 'Included in Your Plan'}
                </button>
              )}
            </div>

            {/* Orbital (Pro — Highlighted) */}
            <div data-cosmic-scene="custom" className="sf-cosmic-card rounded-2xl border-2 border-violet-600 dark:border-purple-500/80 bg-white dark:bg-[#0d0d24] shadow-md dark:shadow-none p-6 sm:p-7 flex flex-col relative">
              <CosmicCardBackdrop variant="saturn-rings" intensity="balanced" scrim="top-left" phase={1} />
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-purple-500/20 border border-violet-300 dark:border-purple-400/30 flex items-center justify-center text-violet-700 dark:text-purple-300">
                  <Zap size={20} />
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-purple-300">
                  Most Popular
                </span>
              </div>

              <h3 className="text-xl font-black text-slate-950 dark:text-white">{proPlan.name}</h3>
              <p className="text-xs text-violet-800 dark:text-purple-200/75 mt-1 mb-5">{proPlan.audience}</p>

              <div className="mb-6 pb-5 border-b border-slate-200 dark:border-white/10">
                <div className="flex items-baseline gap-2 tabular-nums">
                  <span className="text-4xl font-black text-slate-950 dark:text-white">
                    {formatRand(billing === 'monthly' ? proPlan.monthlyZar : proPlan.yearlyZar)}
                  </span>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    /{billing === 'monthly' ? 'mo' : 'yr'}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 line-through ml-auto">
                    {formatRand(billing === 'monthly' ? proPlan.monthlyRetailZar : proPlan.yearlyRetailZar)}
                  </span>
                </div>
                <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold mt-1.5 tabular-nums">
                  {billing === 'yearly'
                    ? `${formatRand(Math.round(proPlan.yearlyZar / 12))}/mo billed annually · Save ${formatRand(proYearlySavings)}/yr`
                    : `Switch to yearly (${formatRand(proPlan.yearlyZar)}/yr) to save ${proYearlyDiscountPct}%`}
                </p>
              </div>

              <ul className="space-y-3 mb-7 flex-1">
                {ORBITAL_FEATURES.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-sm text-slate-800 dark:text-slate-100 leading-snug">
                    <Check size={16} className="text-violet-700 dark:text-purple-400 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              {currentPlan === 'pro' && billing === currentCycle ? (
                <button
                  disabled
                  className="w-full py-3.5 px-4 rounded-xl bg-violet-100 dark:bg-purple-500/15 border border-violet-300 dark:border-purple-400/30 text-violet-800 dark:text-purple-200 text-xs font-bold cursor-not-allowed whitespace-nowrap"
                >
                  Current Plan ({currentCycle})
                </button>
              ) : currentPlan === 'business' ? (
                <button
                  disabled
                  className="w-full py-3.5 px-4 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 text-xs font-bold cursor-not-allowed whitespace-nowrap"
                >
                  Included in Constellation
                </button>
              ) : (
                <button
                  onClick={() => startCheckout('pro')}
                  disabled={isProcessing}
                  className="sf-dither-btn sf-dither-secondary w-full py-3.5 px-4 text-xs font-black whitespace-nowrap"
                >
                  {isProcessing && selectedPlan === 'pro' ? (
                    <>
                      <Loader2 className="animate-spin" size={16} /> Verifying payment…
                    </>
                  ) : currentPlan === 'pro' ? (
                    `Switch to ${billing === 'yearly' ? 'Yearly' : 'Monthly'}`
                  ) : !user ? (
                    `Get Started with ${proPlan.name}`
                  ) : (
                    `Upgrade to ${proPlan.name}`
                  )}
                </button>
              )}
            </div>

            {/* Constellation (Business — Full Visual & Pitch Suite) */}
            <div data-cosmic-scene="custom" className="sf-cosmic-card rounded-2xl border border-amber-300 dark:border-amber-500/40 bg-gradient-to-b from-amber-50 to-white dark:from-amber-500/[0.07] dark:to-white/[0.02] shadow-sm dark:shadow-none p-6 sm:p-7 flex flex-col">
              <CosmicCardBackdrop variant="titan-mist" intensity="balanced" scrim="top-left" phase={2} />
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-400/30 flex items-center justify-center text-amber-700 dark:text-amber-300">
                  <Crown size={20} />
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  Full Visual Suite
                </span>
              </div>

              <h3 className="text-xl font-black text-slate-950 dark:text-white">{businessPlan.name}</h3>
              <p className="text-xs text-amber-900 dark:text-amber-200/75 mt-1 mb-5">{businessPlan.audience}</p>

              <div className="mb-6 pb-5 border-b border-amber-200 dark:border-white/10">
                <div className="flex items-baseline gap-2 tabular-nums">
                  <span className="text-4xl font-black text-slate-950 dark:text-white">
                    {formatRand(billing === 'monthly' ? businessPlan.monthlyZar : businessPlan.yearlyZar)}
                  </span>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    /{billing === 'monthly' ? 'mo' : 'yr'}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 line-through ml-auto">
                    {formatRand(billing === 'monthly' ? businessPlan.monthlyRetailZar : businessPlan.yearlyRetailZar)}
                  </span>
                </div>
                <p className="text-xs text-amber-800 dark:text-amber-300 font-semibold mt-1.5 tabular-nums">
                  {billing === 'yearly'
                    ? `${formatRand(Math.round(businessPlan.yearlyZar / 12))}/mo billed annually · Save ${formatRand(businessYearlySavings)}/yr`
                    : `Switch to yearly (${formatRand(businessPlan.yearlyZar)}/yr) to save ${businessYearlyDiscountPct}%`}
                </p>
              </div>

              <ul className="space-y-3 mb-7 flex-1">
                {CONSTELLATION_FEATURES.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-sm text-slate-800 dark:text-slate-100 leading-snug">
                    <Check size={16} className="text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              {currentPlan === 'business' && billing === currentCycle ? (
                <button
                  disabled
                  className="w-full py-3.5 px-4 rounded-xl bg-amber-100 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-400/30 text-amber-900 dark:text-amber-200 text-xs font-bold cursor-not-allowed whitespace-nowrap"
                >
                  Current Plan ({currentCycle})
                </button>
              ) : (
                <button
                  onClick={() => startCheckout('business')}
                  disabled={isProcessing}
                  className="sf-dither-btn sf-dither-upgrade w-full py-3.5 px-4 text-xs font-black whitespace-nowrap"
                >
                  {isProcessing && selectedPlan === 'business' ? (
                    <>
                      <Loader2 className="animate-spin" size={16} /> Verifying payment…
                    </>
                  ) : currentPlan === 'business' ? (
                    `Switch to ${billing === 'yearly' ? 'Yearly' : 'Monthly'}`
                  ) : !user ? (
                    `Get Started with ${businessPlan.name}`
                  ) : (
                    `Upgrade to ${businessPlan.name}`
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Plan Comparison Matrix */}
          <div className="max-w-5xl mx-auto">
            <div className="mb-4">
              <h3 className="text-base font-bold text-slate-950 dark:text-white">Compare what each tier unlocks</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Financial projections are generated inside your AI Business Plan on Orbital and Constellation — no separate add-on required.
              </p>
            </div>

            <div data-cosmic-scene="custom" className="sf-cosmic-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02] shadow-sm dark:shadow-none overflow-x-auto">
              <CosmicCardBackdrop variant="zenith-constellation" intensity="subtle" scrim="top" phase={3} />
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-transparent text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    <th className="py-3.5 px-4 font-bold">Capability</th>
                    <th className="py-3.5 px-4 font-bold text-center w-36">Cadet</th>
                    <th className="py-3.5 px-4 font-bold text-center text-violet-700 dark:text-purple-300 w-48">Orbital</th>
                    <th className="py-3.5 px-4 font-bold text-center text-amber-800 dark:text-amber-300 w-52">Constellation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/5">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.label} className="hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 px-4 text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-medium">{row.label}</td>
                      <td className="py-3 px-4 text-center">{renderComparisonCell(row.cadet, 'slate')}</td>
                      <td className="py-3 px-4 text-center">{renderComparisonCell(row.orbital, 'purple')}</td>
                      <td className="py-3 px-4 text-center">{renderComparisonCell(row.constellation, 'amber')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PricingModal;
