// pages/WhatStacFundDoes.tsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  FileCheck2,
  FolderUp,
  HelpCircle,
  HeartHandshake,
  Lock,
  Minus,
  Radar,
  Rocket,
  ScanLine,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { User } from '../types';
import {
  BillingCycle,
  normalizePlan,
  PRICING_PLANS,
} from '../utils/pricing';
import {
  AUDIENCE_META,
  AudienceTrack,
  BEFORE_VS_WITH_ROWS,
  BOUNDARIES,
  FAQ_ITEMS,
  FAQ_TOPICS,
  FaqTopicId,
  GUIDE_STEPS,
  TRUST_PILLARS,
  WorkspaceTarget,
} from '../utils/stacfundGuideData';
import ThemeToggle from '../components/ThemeToggle';
import { CosmicCardBackdrop, getCosmicSceneByIndex } from '../components/ui/CosmicCardBackdrop';

interface WhatStacFundDoesProps {
  user: User | null;
  onGetStarted: () => void;
  onLogin: () => void;
  onSearchFunding: (initialQuery?: string) => void;
  onOpenPricing: () => void;
  onOpenLegal: (section: 'terms' | 'privacy' | 'refunds') => void;
  onBack: () => void;
  onNavigateWorkspace?: (target: WorkspaceTarget) => void;
}

const STEP_ICONS = [FolderUp, ShieldCheck, Radar, FileCheck2, ScanLine, Rocket] as const;

const formatRand = (amount: number): string => `R${amount.toLocaleString('en-ZA')}`;

const WhatStacFundDoes: React.FC<WhatStacFundDoesProps> = ({
  user,
  onGetStarted,
  onLogin,
  onSearchFunding,
  onOpenPricing,
  onOpenLegal,
  onBack,
  onNavigateWorkspace,
}) => {
  const isLoggedIn = Boolean(user);
  const currentPlan = normalizePlan(user?.subscriptionPlan);

  const [audience, setAudience] = useState<AudienceTrack>(() => {
    const orgName = (user?.businessName || '').toLowerCase();
    if (
      orgName.includes('npo') ||
      orgName.includes('ngo') ||
      orgName.includes('foundation') ||
      orgName.includes('non-profit') ||
      orgName.includes('nonprofit')
    ) {
      return 'ngo';
    }
    return 'smme';
  });

  const [billing, setBilling] = useState<BillingCycle>('yearly');
  const [activeTopic, setActiveTopic] = useState<FaqTopicId>('all');
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaqIds, setOpenFaqIds] = useState<Record<string, boolean>>({
    'guarantee-funding': true,
    'safe-to-upload-docs': true,
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const topicCounts = useMemo(() => {
    const counts: Record<FaqTopicId, number> = {
      all: FAQ_ITEMS.length,
      eligibility: 0,
      documents: 0,
      ai: 0,
      billing: 0,
      edge_cases: 0,
    };
    for (const item of FAQ_ITEMS) {
      counts[item.topic] += 1;
    }
    return counts;
  }, []);

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      const matchesTopic = activeTopic === 'all' || item.topic === activeTopic;
      if (!matchesTopic) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q)
      );
    });
  }, [activeTopic, faqQuery]);

  const toggleFaq = (id: string) => {
    setOpenFaqIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const allFilteredOpen =
    filteredFaqs.length > 0 && filteredFaqs.every((item) => Boolean(openFaqIds[item.id]));

  const handleToggleAllFiltered = () => {
    setOpenFaqIds((prev) => {
      const next = { ...prev };
      for (const item of filteredFaqs) {
        next[item.id] = !allFilteredOpen;
      }
      return next;
    });
  };

  const activeAudienceMeta = AUDIENCE_META[audience];

  const handleStepAction = (target: WorkspaceTarget) => {
    if (isLoggedIn && onNavigateWorkspace) {
      onNavigateWorkspace(target);
      return;
    }
    if (target === 'funding') {
      onSearchFunding();
    } else {
      onGetStarted();
    }
  };

  const orbitalPrice =
    billing === 'yearly' ? PRICING_PLANS.pro.yearlyZar : PRICING_PLANS.pro.monthlyZar;
  const orbitalRetail =
    billing === 'yearly' ? PRICING_PLANS.pro.yearlyRetailZar : PRICING_PLANS.pro.monthlyRetailZar;
  const constellationPrice =
    billing === 'yearly' ? PRICING_PLANS.business.yearlyZar : PRICING_PLANS.business.monthlyZar;
  const constellationRetail =
    billing === 'yearly'
      ? PRICING_PLANS.business.yearlyRetailZar
      : PRICING_PLANS.business.monthlyRetailZar;

  const pageBody = (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-8 overflow-x-clip">
      {/* Workspace Breadcrumb (Logged-In Only) */}
      {isLoggedIn && (
        <div className="pt-5 pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 border-b border-slate-200 dark:border-white/10">
          <button
            type="button"
            data-dither="off"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-colors min-h-[44px] pr-2 whitespace-nowrap self-start shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-lg"
          >
            <ArrowLeft size={15} className="shrink-0" />
            Back to Launchpad
          </button>
          <nav
            aria-label="Guide sections"
            className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-600 dark:text-slate-400 pb-1 sm:pb-0"
          >
            <button
              type="button"
              onClick={() => scrollToSection('guide-steps')}
              className="hover:text-slate-950 dark:hover:text-white transition-colors py-1.5 whitespace-nowrap shrink-0"
            >
              Step-by-Step
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('before-after')}
              className="hover:text-slate-950 dark:hover:text-white transition-colors py-1.5 whitespace-nowrap shrink-0"
            >
              Before &amp; After
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('zar-plans')}
              className="hover:text-slate-950 dark:hover:text-white transition-colors py-1.5 whitespace-nowrap shrink-0"
            >
              Plans (ZAR)
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pain-point-faq')}
              className="hover:text-slate-950 dark:hover:text-white transition-colors py-1.5 whitespace-nowrap shrink-0"
            >
              FAQ
            </button>
          </nav>
        </div>
      )}

      {/* 1. Hero Proposition + Interactive SMME / NGO Switcher */}
      <section className="pt-8 sm:pt-14 pb-10 sm:pb-16 border-b border-slate-200 dark:border-white/10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-end">
          <div className="lg:col-span-8 space-y-4 sm:space-y-5 min-w-0">
            <p className="text-xs font-semibold tracking-wide text-violet-700 dark:text-violet-300">
              Customer Guide · South African SMMEs &amp; NGOs · Plain-English Breakdown
            </p>
            <h1 className="text-[1.75rem] sm:text-5xl font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.1] text-balance">
              What StacFund AI actually does for you, step by step.
            </h1>
            <p className="text-sm sm:text-lg text-slate-700 dark:text-slate-300 leading-relaxed max-w-2xl">
              We make preparing South African funding applications easier, faster, and more
              affordable. From storing your compliance records once to matching 120+ live SA grants,
              drafting funder-ready business plans or NGO proposals, and preparing done-for-you
              application forms—here is the exact journey from day one to submitted application.
            </p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => (isLoggedIn ? onNavigateWorkspace?.('funding') : onGetStarted())}
                className="sf-dither-btn sf-dither-primary w-full sm:w-auto max-w-full min-h-[44px] px-4 sm:px-6 py-2.5 text-sm font-bold whitespace-nowrap"
              >
                {isLoggedIn ? 'Explore Matched Grants' : 'Start Free Account'}
                <ArrowRight size={16} className="sf-dither-arrow shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('pain-point-faq')}
                className="sf-dither-btn sf-dither-glass w-full sm:w-auto max-w-full min-h-[44px] px-4 sm:px-5 py-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap"
              >
                <HelpCircle size={15} className="text-violet-700 dark:text-violet-300 shrink-0" />
                Jump to Pain-Point FAQ
              </button>
            </div>
          </div>

          {/* Right column summary ledger */}
          <div data-cosmic-scene="custom" className="sf-cosmic-card lg:col-span-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] shadow-sm dark:shadow-none p-5 sm:p-6 space-y-4">
            <CosmicCardBackdrop variant="saturn-rings" intensity="balanced" scrim="top-left" phase={0} />
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">At a glance</p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
              <div>
                <dt className="text-xs text-slate-600 dark:text-slate-400">Live SA capital</dt>
                <dd className="text-xl font-extrabold text-slate-950 dark:text-white tabular-nums mt-0.5">R500M+</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-600 dark:text-slate-400">Tracked funders</dt>
                <dd className="text-xl font-extrabold text-slate-950 dark:text-white tabular-nums mt-0.5">120+</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-600 dark:text-slate-400">Free tier</dt>
                <dd className="text-xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">R0 / mo</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-600 dark:text-slate-400">Draft turnaround</dt>
                <dd className="text-xl font-extrabold text-slate-950 dark:text-white tabular-nums mt-0.5">Minutes</dd>
              </div>
            </dl>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed border-t border-slate-200 dark:border-white/10 pt-3">
              Built in Johannesburg for South African founders, SMMEs, NGOs, and NPOs.
            </p>
          </div>
        </div>

        {/* Interactive SMME vs NGO Switcher */}
        <div data-cosmic-scene="custom" className="sf-cosmic-card mt-8 sm:mt-10 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0a0a1a]/90 shadow-sm dark:shadow-none p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <CosmicCardBackdrop variant="orbital-horizon" intensity="subtle" scrim="top-left" phase={1} />
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-semibold text-violet-700 dark:text-violet-300">
              Personalise this walkthrough to your organisation
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {activeAudienceMeta.headlineNote}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Select organisation type"
            className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 w-full md:w-auto shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={audience === 'smme'}
              onClick={() => setAudience('smme')}
              className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 rounded-lg text-[11px] sm:text-xs font-bold transition-colors min-h-[44px] sm:min-h-[40px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                audience === 'smme'
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <Building2 size={14} className="shrink-0" />
              <span className="truncate">SMMEs &amp; Startups</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={audience === 'ngo'}
              onClick={() => setAudience('ngo')}
              className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 rounded-lg text-[11px] sm:text-xs font-bold transition-colors min-h-[44px] sm:min-h-[40px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                audience === 'ngo'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <HeartHandshake size={14} className="shrink-0" />
              <span className="truncate">NGOs &amp; NPOs</span>
            </button>
          </div>
        </div>

        <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">
          Relevant programmes shown below: {activeAudienceMeta.sampleFunders}
        </p>
      </section>

      {/* 2. Step-by-Step Walkthrough (01. – 06.) */}
      <section id="guide-steps" className="py-14 sm:py-16 border-b border-slate-200 dark:border-white/10 scroll-mt-20">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold text-violet-700 dark:text-violet-300">
            The 6-step workflow · {activeAudienceMeta.shortLabel} view
          </p>
          <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-950 dark:text-white text-balance">
            How StacFund takes you from scattered paperwork to submitted funding packs.
          </h2>
        </div>

        <div className="space-y-6">
          {GUIDE_STEPS.map((step, index) => {
            const Icon = STEP_ICONS[index];
            const variant = step[audience];

            return (
              <article
                key={step.id}
                data-cosmic-scene="custom"
                className="sf-cosmic-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025] shadow-sm dark:shadow-none p-5 sm:p-8 transition-colors duration-200 hover:border-slate-300 dark:hover:border-white/20"
              >
                <CosmicCardBackdrop variant={getCosmicSceneByIndex(index)} intensity="subtle" scrim="top-left" phase={index + 2} />
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
                  {/* Left: Step narrative */}
                  <div className="lg:col-span-7 space-y-4 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-slate-600 dark:text-slate-400">
                      <span className="text-violet-700 dark:text-violet-300 font-bold tabular-nums">{step.number}</span>
                      <span aria-hidden="true">·</span>
                      <span>{step.stageLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                        <Icon size={14} className="text-violet-700 dark:text-violet-300 shrink-0" />
                        {activeAudienceMeta.shortLabel}
                      </span>
                    </div>

                    <h3 className="text-lg sm:text-2xl font-bold tracking-tight text-slate-950 dark:text-white text-balance">
                      {step.title}
                    </h3>

                    <p className="text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed">
                      {variant.summary}
                    </p>

                    <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-1.5">
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        What StacFund AI does here
                      </p>
                      <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                        {variant.aiAction}
                      </p>
                    </div>
                  </div>

                  {/* Right: Concrete deliverables & action */}
                  <div className="lg:col-span-5 flex flex-col justify-between lg:border-l lg:border-slate-200 dark:lg:border-white/10 lg:pl-8 space-y-5 min-w-0">
                    <div className="space-y-3">
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                        What you walk away with
                      </p>
                      <ul className="space-y-2.5">
                        {variant.deliverables.map((item) => (
                          <li key={item} className="flex items-start gap-2.5 text-sm text-slate-800 dark:text-slate-200 leading-snug">
                            <Check size={16} className="text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-3">
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {variant.exampleContext}
                      </p>
                      <button
                        type="button"
                        data-dither="off"
                        onClick={() => handleStepAction(step.workspaceTarget)}
                        className="inline-flex items-center gap-2 text-xs font-bold text-violet-700 dark:text-violet-300 hover:text-violet-950 dark:hover:text-white transition-colors min-h-[44px] sm:min-h-[40px] max-w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-lg"
                      >
                        <span className="leading-snug">
                          {isLoggedIn ? step.workspaceActionLabel : `Try this · ${step.workspaceActionLabel}`}
                        </span>
                        <ArrowRight size={14} className="shrink-0" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3. Before vs. With StacFund Comparison */}
      <section id="before-after" className="py-14 sm:py-16 border-b border-slate-200 dark:border-white/10 scroll-mt-20">
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-semibold text-violet-700 dark:text-violet-300">Why customers switch</p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white text-balance">
            Before StacFund vs. With StacFund
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
            Applying for South African grants shouldn&apos;t feel like a second full-time job. Here
            is what changes once your organisation runs through one workspace.
          </p>
        </div>

        <div data-cosmic-scene="custom" className="sf-cosmic-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02] shadow-sm dark:shadow-none overflow-hidden">
          <CosmicCardBackdrop variant="cassini-drift" intensity="subtle" scrim="top" phase={3} />
          <div className="hidden md:grid md:grid-cols-12 border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] px-6 py-3.5 text-xs font-bold text-slate-700 dark:text-slate-300">
            <div className="col-span-3">Funding task</div>
            <div className="col-span-4 text-slate-600 dark:text-slate-400">The old manual way</div>
            <div className="col-span-5 text-emerald-700 dark:text-emerald-300">With StacFund AI</div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-white/10">
            {BEFORE_VS_WITH_ROWS.map((row) => (
              <div
                key={row.dimension}
                className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 px-5 sm:px-6 py-5"
              >
                <div className="md:col-span-3">
                  <h3 className="text-sm font-bold text-slate-950 dark:text-white">{row.dimension}</h3>
                </div>
                <div className="md:col-span-4 space-y-1">
                  <p className="md:hidden text-xs font-semibold text-slate-600 dark:text-slate-400">Before StacFund</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{row.before}</p>
                </div>
                <div className="md:col-span-5 space-y-1">
                  <p className="md:hidden text-xs font-semibold text-emerald-700 dark:text-emerald-400">With StacFund</p>
                  <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed flex items-start gap-2">
                    <Check size={15} className="text-emerald-700 dark:text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
                    <span>{row.withStacFund}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Honest Boundaries: What StacFund Does vs. Does Not Do */}
      <section id="honest-boundaries" className="py-14 sm:py-16 border-b border-slate-200 dark:border-white/10 scroll-mt-20">
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-semibold text-violet-700 dark:text-violet-300">Zero hype · Full transparency</p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white text-balance">
            What StacFund does — and what it does not do.
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
            South African founders and NGOs deserve honest expectations before signing up or
            uploading documents.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          <div data-cosmic-scene="custom" className="sf-cosmic-card rounded-2xl border border-emerald-200 dark:border-emerald-500/25 bg-emerald-50/70 dark:bg-emerald-500/[0.04] p-6 sm:p-7 flex flex-col">
            <CosmicCardBackdrop variant="aurora-veil" intensity="subtle" scrim="top-left" phase={4} />
            <h3 className="text-base font-bold text-emerald-800 dark:text-emerald-300 pb-4 border-b border-emerald-200 dark:border-white/10">
              What StacFund does for you
            </h3>
            <ul className="mt-5 space-y-4">
              {BOUNDARIES.does.map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                  <Check size={17} className="text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-950 dark:text-white">{item.title}</p>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div data-cosmic-scene="custom" className="sf-cosmic-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025] shadow-sm dark:shadow-none p-6 sm:p-7 flex flex-col">
            <CosmicCardBackdrop variant="lunar-arc" intensity="subtle" scrim="top-left" phase={5} />
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 pb-4 border-b border-slate-200 dark:border-white/10">
              What StacFund does not do
            </h3>
            <ul className="mt-5 space-y-4">
              {BOUNDARIES.doesNot.map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                  <Minus size={17} className="text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-950 dark:text-white">{item.title}</p>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 5. Free vs. Paid Plan Breakdown in ZAR */}
      <section id="zar-plans" className="py-14 sm:py-16 border-b border-slate-200 dark:border-white/10 scroll-mt-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-violet-700 dark:text-violet-300">
              Transparent ZAR pricing · Secured by Paystack
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white text-balance">
              Start free on Cadet. Upgrade only when you need AI drafting or branded packs.
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Billing period"
            className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 w-full sm:w-auto shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={billing === 'yearly'}
              onClick={() => setBilling('yearly')}
              className={`px-3 sm:px-4 py-2 rounded-lg text-[11px] sm:text-xs font-bold transition-colors min-h-[44px] sm:min-h-[40px] whitespace-nowrap text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                billing === 'yearly'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              Yearly · Save up to 50%
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={billing === 'monthly'}
              onClick={() => setBilling('monthly')}
              className={`px-3 sm:px-4 py-2 rounded-lg text-[11px] sm:text-xs font-bold transition-colors min-h-[44px] sm:min-h-[40px] whitespace-nowrap text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                billing === 'monthly'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              Monthly
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {/* Cadet (Free) */}
          <div data-cosmic-scene="custom" className="sf-cosmic-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025] shadow-sm dark:shadow-none p-5 sm:p-6 flex flex-col justify-between min-w-0">
            <CosmicCardBackdrop variant="lunar-arc" intensity="balanced" scrim="top-left" phase={0} />
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-lg font-extrabold text-slate-950 dark:text-white">Cadet</h3>
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {isLoggedIn && currentPlan === 'free' ? 'Your current plan' : 'Free forever'}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Explore grants, check readiness &amp; store compliance docs
              </p>

              <div className="mt-5 pb-5 border-b border-slate-200 dark:border-white/10">
                <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
                  <span className="text-3xl font-extrabold text-slate-950 dark:text-white tabular-nums">R0</span>
                  <span className="text-xs text-slate-600 dark:text-slate-400">/ month · No card needed</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 tabular-nums">500k AI tokens / mo</p>
              </div>

              <ul className="mt-5 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                <li className="flex items-start gap-2.5">
                  <Check size={15} className="text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>SA Funding Directory &amp; eligibility search</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check size={15} className="text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>Funding Readiness Score &amp; Documents Vault</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check size={15} className="text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>Application pipeline &amp; Cutoff Countdown Radar</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check size={15} className="text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>Offline Form Digitizer (camera scan)</span>
                </li>
              </ul>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => (isLoggedIn ? onBack() : onGetStarted())}
                className="sf-dither-btn sf-dither-glass w-full min-h-[44px] py-2.5 px-4 text-sm font-bold whitespace-nowrap"
              >
                {isLoggedIn && currentPlan === 'free' ? 'Go to Launchpad' : 'Start Free on Cadet'}
              </button>
            </div>
          </div>

          {/* Orbital */}
          <div data-cosmic-scene="custom" className="sf-cosmic-card rounded-2xl border-2 border-violet-500/60 dark:border-violet-500/40 bg-violet-50/70 dark:bg-violet-500/[0.06] shadow-sm dark:shadow-none p-5 sm:p-6 flex flex-col justify-between min-w-0">
            <CosmicCardBackdrop variant="saturn-rings" intensity="balanced" scrim="top-left" phase={1} />
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-lg font-extrabold text-slate-950 dark:text-white">{PRICING_PLANS.pro.name}</h3>
                <span className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                  {isLoggedIn && currentPlan === 'pro' ? 'Your current plan' : 'Most popular'}
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">{PRICING_PLANS.pro.audience}</p>

              <div className="mt-5 pb-5 border-b border-violet-200 dark:border-white/10">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="text-3xl font-extrabold text-slate-950 dark:text-white tabular-nums">
                    {formatRand(orbitalPrice)}
                  </span>
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    / {billing === 'yearly' ? 'year' : 'month'}
                  </span>
                  <span className="text-xs text-slate-500 line-through tabular-nums">
                    {formatRand(orbitalRetail)}
                  </span>
                </div>
                <p className="text-xs text-violet-800 dark:text-violet-200 font-medium mt-1 tabular-nums">
                  {PRICING_PLANS.pro.monthlyAiTokensLabel}
                </p>
              </div>

              <ul className="mt-5 space-y-2.5 text-sm text-slate-800 dark:text-slate-200">
                <li className="flex items-start gap-2.5">
                  <Check size={15} className="text-violet-700 dark:text-violet-400 shrink-0 mt-0.5" />
                  <span>Everything in Cadet</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check size={15} className="text-violet-700 dark:text-violet-400 shrink-0 mt-0.5" />
                  <span>Email, Push &amp; WhatsApp funding alerts</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check size={15} className="text-violet-700 dark:text-violet-400 shrink-0 mt-0.5" />
                  <span>Funder Form Auto-Fill (NYDA, SEDFA &amp; Municipal)</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check size={15} className="text-violet-700 dark:text-violet-400 shrink-0 mt-0.5" />
                  <span>AI Business Plan &amp; Proposal Studios (text-only · .txt &amp; .docx)</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check size={15} className="text-violet-700 dark:text-violet-400 shrink-0 mt-0.5" />
                  <span>AI Logo &amp; Advert Generator</span>
                </li>
              </ul>
            </div>

            <div className="mt-6 pt-4 border-t border-violet-200 dark:border-white/10">
              <button
                type="button"
                onClick={onOpenPricing}
                className="sf-dither-btn sf-dither-primary w-full min-h-[44px] py-2.5 px-4 text-sm font-bold whitespace-nowrap"
              >
                {isLoggedIn && currentPlan === 'pro' ? 'Manage Orbital Plan' : 'Choose Orbital'}
                <ArrowRight size={15} className="sf-dither-arrow" />
              </button>
            </div>
          </div>

          {/* Constellation */}
          <div data-cosmic-scene="custom" className="sf-cosmic-card rounded-2xl border border-amber-300 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/[0.04] shadow-sm dark:shadow-none p-5 sm:p-6 flex flex-col justify-between min-w-0">
            <CosmicCardBackdrop variant="titan-mist" intensity="balanced" scrim="top-left" phase={2} />
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-lg font-extrabold text-slate-950 dark:text-white">{PRICING_PLANS.business.name}</h3>
                <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                  {isLoggedIn && currentPlan === 'business'
                    ? 'Your current plan'
                    : 'Full visual suite'}
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">{PRICING_PLANS.business.audience}</p>

              <div className="mt-5 pb-5 border-b border-amber-200 dark:border-white/10">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="text-3xl font-extrabold text-slate-950 dark:text-white tabular-nums">
                    {formatRand(constellationPrice)}
                  </span>
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    / {billing === 'yearly' ? 'year' : 'month'}
                  </span>
                  <span className="text-xs text-slate-500 line-through tabular-nums">
                    {formatRand(constellationRetail)}
                  </span>
                </div>
                <p className="text-xs text-amber-800 dark:text-amber-200 font-medium mt-1 tabular-nums">
                  {PRICING_PLANS.business.monthlyAiTokensLabel}
                </p>
              </div>

              <ul className="mt-5 space-y-2.5 text-sm text-slate-800 dark:text-slate-200">
                <li className="flex items-start gap-2.5">
                  <Check size={15} className="text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>Everything in Orbital</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check size={15} className="text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>Full Visual Business Plan &amp; Proposal Designer (PDF &amp; branded .docx)</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check size={15} className="text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>AI Pitch Deck Designer (visual slides &amp; PPTX/PDF export)</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check size={15} className="text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>Custom Brand Kit &amp; Priority 24/7 Support</span>
                </li>
              </ul>
            </div>

            <div className="mt-6 pt-4 border-t border-amber-200 dark:border-white/10">
              <button
                type="button"
                onClick={onOpenPricing}
                className="sf-dither-btn sf-dither-upgrade w-full min-h-[44px] py-2.5 px-4 text-sm font-bold whitespace-nowrap"
              >
                {isLoggedIn && currentPlan === 'business'
                  ? 'Manage Constellation'
                  : 'Choose Constellation'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6. POPIA Security & Document Vault Trust */}
      <section id="popia-trust" className="py-14 sm:py-16 border-b border-slate-200 dark:border-white/10 scroll-mt-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-3">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5">
              <Lock size={14} />
              Security &amp; POPIA Compliance
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white text-balance">
              Your CIPC, ID, and financial records stay yours.
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              Uploading business or NPO documents requires real trust. Every file in StacFund is
              protected under strict account isolation and South African POPIA privacy principles.
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-semibold text-violet-700 dark:text-violet-300">
              <button
                type="button"
                data-dither="off"
                onClick={() => onOpenLegal('privacy')}
                className="hover:text-violet-950 dark:hover:text-white underline underline-offset-4 transition-colors py-1 whitespace-nowrap"
              >
                Read Privacy Policy (POPIA)
              </button>
              <button
                type="button"
                data-dither="off"
                onClick={() => onOpenLegal('refunds')}
                className="hover:text-violet-950 dark:hover:text-white underline underline-offset-4 transition-colors py-1 whitespace-nowrap"
              >
                Refund &amp; Cancellation Policy
              </button>
            </div>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {TRUST_PILLARS.map((pillar, idx) => (
              <div
                key={pillar.title}
                data-cosmic-scene="custom"
                className="sf-cosmic-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025] shadow-sm dark:shadow-none p-5 space-y-2"
              >
                <CosmicCardBackdrop variant={getCosmicSceneByIndex(idx + 5)} intensity="balanced" scrim="top-left" phase={idx + 1} />
                <h3 className="text-sm font-bold text-slate-950 dark:text-white">{pillar.title}</h3>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {pillar.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Filterable Pain-Point FAQ Accordion */}
      <section id="pain-point-faq" className="py-14 sm:py-16 border-b border-slate-200 dark:border-white/10 scroll-mt-20">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-violet-700 dark:text-violet-300">
              Frequently Asked Questions · Practical edge cases &amp; pain points
            </p>
            <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-950 dark:text-white text-balance">
              Everything else you might be wondering before you start.
            </h2>
          </div>

          {/* Search input */}
          <div className="relative w-full lg:w-80 shrink-0">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder="Search pain points (e.g. CIPC, POPIA, NYDA)"
              aria-label="Search frequently asked questions"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] pl-10 pr-10 py-2.5 text-sm text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-violet-600 dark:focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-500/30 transition-colors"
            />
            {faqQuery && (
              <button
                type="button"
                data-dither="off"
                onClick={() => setFaqQuery('')}
                aria-label="Clear FAQ search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white rounded-lg"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>

        {/* Topic Filter Tabs + Expand All */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div
            role="tablist"
            aria-label="Filter FAQ by pain point topic"
            className="flex flex-wrap items-center gap-2"
          >
            {FAQ_TOPICS.map((topic) => {
              const active = activeTopic === topic.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTopic(topic.id)}
                  className={`px-3 sm:px-3.5 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors min-h-[40px] max-w-full whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                    active
                      ? 'bg-violet-600 text-white'
                      : 'bg-white dark:bg-white/[0.04] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.08] hover:text-slate-950 dark:hover:text-white border border-slate-200 dark:border-white/10'
                  }`}
                >
                  <span>{topic.label}</span>
                  <span
                    className={`ml-1.5 tabular-nums ${
                      active ? 'text-violet-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    ({topicCounts[topic.id]})
                  </span>
                </button>
              );
            })}
          </div>

          {filteredFaqs.length > 0 && (
            <button
              type="button"
              data-dither="off"
              onClick={handleToggleAllFiltered}
              className="self-start sm:self-auto text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white transition-colors py-2 whitespace-nowrap shrink-0"
            >
              {allFilteredOpen ? 'Collapse all shown' : 'Expand all shown'}
            </button>
          )}
        </div>

        {/* Accordion List */}
        {filteredFaqs.length === 0 ? (
          <div data-cosmic-scene="custom" className="sf-cosmic-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.025] p-8 text-center space-y-3">
            <CosmicCardBackdrop variant="eclipse-calm" intensity="serene" scrim="center" phase={2} />
            <p className="text-sm font-semibold text-slate-950 dark:text-white">
              No FAQ answers matched &ldquo;{faqQuery}&rdquo;.
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Try a broader term like &ldquo;CIPC&rdquo;, &ldquo;NGO&rdquo;, &ldquo;Paystack&rdquo;,
              or reset your filters to view all {FAQ_ITEMS.length} questions.
            </p>
            <button
              type="button"
              onClick={() => {
                setFaqQuery('');
                setActiveTopic('all');
              }}
              className="sf-dither-btn sf-dither-glass min-h-[40px] px-4 py-2 text-xs font-bold whitespace-nowrap"
            >
              Reset FAQ Filters
            </button>
          </div>
        ) : (
          <div data-cosmic-scene="custom" className="sf-cosmic-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02] shadow-sm dark:shadow-none divide-y divide-slate-200 dark:divide-white/10">
            <CosmicCardBackdrop variant="zenith-constellation" intensity="subtle" scrim="top" phase={4} />
            {filteredFaqs.map((item) => {
              const isOpen = Boolean(openFaqIds[item.id]);
              const topicLabel =
                FAQ_TOPICS.find((t) => t.id === item.topic)?.label || item.topic;
              const panelId = `faq-panel-${item.id}`;
              const buttonId = `faq-btn-${item.id}`;

              return (
                <div key={item.id} className="transition-colors">
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      data-dither="off"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleFaq(item.id)}
                      className="w-full px-5 sm:px-6 py-5 text-left flex items-start justify-between gap-4 hover:bg-slate-50 dark:hover:bg-white/[0.025] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-500"
                    >
                      <div className="space-y-1 pr-2">
                        <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                          {topicLabel}
                        </span>
                        <span className="block text-sm sm:text-base font-bold text-slate-950 dark:text-white leading-snug">
                          {item.question}
                        </span>
                      </div>
                      <ChevronDown
                        size={18}
                        aria-hidden="true"
                        className={`text-slate-500 dark:text-slate-400 shrink-0 mt-1 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-violet-700 dark:text-violet-300' : ''
                        }`}
                      />
                    </button>
                  </h3>

                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      className="px-5 sm:px-6 pb-5 pt-0"
                    >
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed max-w-3xl">
                        {item.answer}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <p className="mt-5 text-xs text-slate-600 dark:text-slate-400">
          Still have a specific question about your business or NGO? Email us directly at{' '}
          <a
            href="mailto:support@stacfund.app"
            className="text-violet-700 dark:text-violet-300 hover:text-violet-950 dark:hover:text-white underline underline-offset-4"
          >
            support@stacfund.app
          </a>
          .
        </p>
      </section>

      {/* 8. Closing Conversion CTA */}
      <section className="py-12 sm:py-16">
        <div data-cosmic-scene="custom" className="sf-cosmic-card rounded-3xl border border-violet-200 dark:border-white/15 bg-gradient-to-br from-violet-50 via-white to-indigo-50/70 dark:from-violet-950/50 dark:via-[#0d0d24] dark:to-[#080818] shadow-sm dark:shadow-none p-5 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <CosmicCardBackdrop variant="nebula-dawn" intensity="balanced" scrim="top-left" phase={3} />
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              Ready to see what you qualify for?
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white text-balance">
              {isLoggedIn
                ? 'Jump straight back into your funding workspace.'
                : 'Start free on Cadet — no credit card required.'}
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              Check your Funding Readiness Score, browse 120+ live South African grants and loans,
              and build your first pack in minutes.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto shrink-0">
            <button
              type="button"
              onClick={() => (isLoggedIn ? onBack() : onGetStarted())}
              className="sf-dither-btn sf-dither-primary w-full sm:w-auto max-w-full min-h-[44px] px-5 sm:px-6 py-3 text-sm font-bold whitespace-nowrap"
            >
              {isLoggedIn ? 'Return to Launchpad' : 'Start Free Account'}
              <ArrowRight size={16} className="sf-dither-arrow shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => onSearchFunding()}
              className="sf-dither-btn sf-dither-glass w-full sm:w-auto max-w-full min-h-[44px] px-5 py-3 text-sm font-semibold whitespace-nowrap"
            >
              Explore 120+ Grants
            </button>
          </div>
        </div>
      </section>
    </div>
  );

  // Authenticated users view this page natively inside the App workspace shell
  if (isLoggedIn) {
    return <div className="w-full pb-12">{pageBody}</div>;
  }

  // Guests get a clean 3-zone Top Bar Contract + quiet Footer
  return (
    <div className="min-h-[100svh] w-full bg-[#f4f6fa] dark:bg-[#050510] text-slate-950 dark:text-white flex flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[250] focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-violet-600 focus:text-white focus:font-bold focus:text-sm focus:outline-none focus:ring-2 focus:ring-white"
      >
        Skip to main content
      </a>

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#050510]/90 backdrop-blur-xl border-b border-slate-200 dark:border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 py-3 flex items-center justify-between gap-3 sm:gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            data-dither="off"
            onClick={onBack}
            className="inline-flex items-center gap-2.5 text-base font-extrabold tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-lg"
          >
            <img src="/icon.png?v=2" alt="StacFund" className="h-7 w-7 object-contain" />
            <span>StacFund</span>
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav
            aria-label="Guide navigation"
            className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            <button
              type="button"
              onClick={() => scrollToSection('guide-steps')}
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Walkthrough
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('zar-plans')}
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Plans
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pain-point-faq')}
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              FAQ
            </button>
            <button
              type="button"
              onClick={() => onSearchFunding()}
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Explore Grants
            </button>
          </nav>

          {/* Zone 3: Theme switcher + primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <ThemeToggle variant="compact" />
            </div>
            <div className="sm:hidden">
              <ThemeToggle variant="icon" />
            </div>
            <button
              type="button"
              onClick={onGetStarted}
              className="sf-dither-btn sf-dither-primary min-h-[40px] px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0"
            >
              Start Free
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {pageBody}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#050510]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-10 space-y-5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <button
              type="button"
              data-dither="off"
              onClick={onBack}
              className="inline-flex items-center gap-2.5 text-sm font-bold text-slate-950 dark:text-white"
            >
              <img src="/icon.png?v=2" alt="StacFund" className="h-7 w-7 object-contain" />
              <span>StacFund</span>
            </button>

            <nav
              aria-label="Footer links"
              className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              <button
                type="button"
                onClick={onBack}
                className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => onSearchFunding()}
                className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
              >
                Explore Grants
              </button>
              <button
                type="button"
                onClick={onOpenPricing}
                className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
              >
                Pricing
              </button>
              <button
                type="button"
                onClick={onLogin}
                className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('terms')}
                className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
              >
                Terms
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('privacy')}
                className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
              >
                Privacy (POPIA)
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('refunds')}
                className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
              >
                Refunds
              </button>
              <a
                href="mailto:support@stacfund.app"
                className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
              >
                Support
              </a>
            </nav>
          </div>
          <div className="border-t border-slate-200 dark:border-white/5 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 text-center sm:text-left">
            <p>
              © 2026 StacFund · Built for South African founders, SMMEs &amp; NGOs · Johannesburg,
              South Africa
            </p>
            <p>Payments secured in ZAR by Paystack · support@stacfund.app</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default WhatStacFundDoes;
