// pages/Landing.tsx
import React, { useEffect, useState } from 'react';
import { ArrowRight, ArrowUp, Check, ChevronDown, Copy, FileCheck2, Search, ShieldCheck } from 'lucide-react';
import Provably from '@/components/ui/provably';
import type { ProvablyCredential, ProvablyCustomLogo } from '@/components/ui/provably';
import { CinematicHero, StacFundWorkspacePreview } from '@/components/ui/cinematic-landing-hero';
import { useTheme } from '@/src/context/ThemeContext';
import ThemeToggle from '@/components/ThemeToggle';
import { BillingCycle, PRICING_PLANS } from '@/utils/pricing';
import { CosmicCardBackdrop } from '@/components/ui/CosmicCardBackdrop';
import type { CosmicSceneVariant } from '@/components/ui/CosmicCardBackdrop';

interface LandingProps {
  onGetStarted: () => void;
  onLogin: () => void;
  onSearchFunding: (initialQuery?: string) => void;
  onWhatStacFundDoes: () => void;
  onPricing?: () => void;
  onOpenLegal?: (section: 'terms' | 'privacy' | 'refunds') => void;
}

type StageId = 'discover' | 'prepare' | 'apply';

const SA_GRANT_CREDENTIALS: ProvablyCredential[] = [
  {
    title: 'NYDA Micro Finance Grant',
    recipient: 'Thabo Mokoena (Example)',
    amount: 'Up to R200k',
    searchQuery: 'NYDA',
    accent: '#8b5cf6',
    icon: 'landmark',
    skills: ['CIPC Registered', 'Youth Owned (18–35)', 'SA Citizen', 'Business Plan Ready'],
  },
  {
    title: 'NGO & Corporate CSI Grant',
    recipient: 'Ubuntu Youth NPO (Example)',
    amount: 'R500,000',
    searchQuery: 'Foundation',
    accent: '#10b981',
    icon: 'building',
    skills: ['DSD NPO Registered', 'PBO / Section 18A', 'Impact Proposal Ready', 'Board Governance'],
  },
  {
    title: 'IDC & NEF Growth Finance',
    recipient: 'Sipho Khumalo (Example)',
    amount: 'R5,000,000',
    searchQuery: 'IDC',
    accent: '#3b82f6',
    icon: 'briefcase',
    skills: ['B-BBEE & Tax Clear', 'Financial Forecast', 'Job Creation', 'Growth Stage'],
  },
];

const SA_FUNDER_LOGOS: ProvablyCustomLogo[] = [
  { label: 'NYDA', src: '/assets/logos/hero/nyda.png', height: 22 },
  { label: 'NEF', src: '/assets/logos/hero/nef.png', height: 22 },
  { label: 'IDC', src: '/assets/logos/hero/idc.png', height: 22 },
  { label: 'DBSA', src: '/assets/logos/hero/dbsa.svg', height: 20 },
  { label: 'TIA', src: '/assets/logos/hero/tia.png', height: 20 },
  { label: 'Land Bank', src: '/assets/logos/hero/landbank.png', height: 20 },
  { label: 'Business Partners', src: '/assets/logos/hero/businesspartners.png', height: 20 },
];

const FUNDER_SEARCH_MAP: Record<string, string> = {
  NYDA: 'NYDA',
  NEF: 'National Empowerment',
  IDC: 'IDC',
  DBSA: 'Development Bank',
  TIA: 'TIA',
  'Land Bank': 'Land Bank',
  'Business Partners': 'Business Partners',
};

const CONTRAST_CARDS: readonly {
  label: string;
  before: string;
  after: string;
  detail: string;
  accentText: string;
  accentLine: string;
  cosmicVariant: CosmicSceneVariant;
}[] = [
  {
    label: 'Preparation Cost',
    before: 'R5,000–R25,000 per consultant draft',
    after: 'From R0 free · R99/mo for AI drafts',
    detail: 'Draft plans, proposals, and forms without paying per application.',
    accentText: 'text-violet-700 dark:text-violet-300',
    accentLine: 'bg-violet-600 dark:bg-violet-400',
    cosmicVariant: 'saturn-rings',
  },
  {
    label: 'Repetitive Work',
    before: 'Rebuild your profile for every funder',
    after: 'Build once. Reuse across 120+ funds',
    detail: 'Store CIPC, NPO, SARS, and financials once in your Vault.',
    accentText: 'text-emerald-700 dark:text-emerald-400',
    accentLine: 'bg-emerald-600 dark:bg-emerald-400',
    cosmicVariant: 'stardust-tide',
  },
  {
    label: 'Submission Timing',
    before: 'Miss cutoffs chasing missing paperwork',
    after: 'Spot gaps early & submit on time',
    detail: 'Track compliance readiness and get WhatsApp & email deadline alerts.',
    accentText: 'text-indigo-700 dark:text-indigo-300',
    accentLine: 'bg-indigo-600 dark:bg-indigo-400',
    cosmicVariant: 'comet-hush',
  },
] as const;

const AUDIENCE_TILES: readonly {
  title: string;
  line: string;
  query: string;
  accent: string;
  cosmicVariant: CosmicSceneVariant;
}[] = [
  {
    title: 'Startups & Youth',
    line: 'NYDA grants, SEDFA Peo Pele & early-stage funds.',
    query: 'Youth',
    accent: 'bg-violet-600',
    cosmicVariant: 'orbital-horizon',
  },
  {
    title: 'Growing SMMEs',
    line: 'Bankable plans & 3-year ZAR forecasts for IDC & NEF.',
    query: 'IDC',
    accent: 'bg-indigo-600',
    cosmicVariant: 'cassini-drift',
  },
  {
    title: 'Informal-to-Formal',
    line: 'Clear compliance steps & scanned municipal forms.',
    query: 'KZN',
    accent: 'bg-blue-600',
    cosmicVariant: 'aurora-veil',
  },
  {
    title: 'NGOs & NPOs',
    line: 'DSD NPO vault & corporate CSI donor proposals.',
    query: 'Foundation',
    accent: 'bg-emerald-600',
    cosmicVariant: 'twin-moons',
  },
] as const;

const STAGE_ITEMS: {
  id: StageId;
  number: string;
  stage: string;
  title: string;
  summary: string;
  ctaLabel: string;
  ctaAction: 'explore' | 'signup' | 'guide';
}[] = [
  {
    id: 'discover',
    number: '01',
    stage: 'Discover',
    title: 'Find South African funding you actually qualify for',
    summary:
      'Filter 120+ live SA grants, corporate CSI calls, incubators, and loans by entity type, province, sector, and rand value—with direct links to official funder portals.',
    ctaLabel: 'Explore SA Funding',
    ctaAction: 'explore',
  },
  {
    id: 'prepare',
    number: '02',
    stage: 'Prepare',
    title: 'Store compliance once and generate tailored packs',
    summary:
      'Keep CIPC, NPO, SARS, and B-BBEE files in one secure Vault, check your Funding Readiness Score early, and draft tailored business plans, ZAR financials, proposals, and pitch decks with AI.',
    ctaLabel: 'Start Free Account',
    ctaAction: 'signup',
  },
  {
    id: 'apply',
    number: '03',
    stage: 'Apply',
    title: 'Use done-for-you forms and submit before cutoffs',
    summary:
      'Generate done-for-you application forms for NYDA, SEDFA, and municipal funds, scan paper PDFs with your camera, copy answers cleanly onto official portals, and get deadline alerts.',
    ctaLabel: 'See full 6-step guide',
    ctaAction: 'guide',
  },
];

const formatRand = (amount: number): string => `R${amount.toLocaleString('en-ZA')}`;

const Landing: React.FC<LandingProps> = ({
  onGetStarted,
  onLogin,
  onSearchFunding,
  onWhatStacFundDoes,
  onPricing,
  onOpenLegal,
}) => {
  const { resolvedTheme } = useTheme();
  const [billing, setBilling] = useState<BillingCycle>('yearly');
  const [activeStage, setActiveStage] = useState<StageId>('discover');
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 420);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleBackToTop = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleStageCta = (action: 'explore' | 'signup' | 'guide') => {
    if (action === 'explore') {
      onSearchFunding();
    } else if (action === 'guide') {
      onWhatStacFundDoes();
    } else {
      onGetStarted();
    }
  };

  const proPlan = PRICING_PLANS.pro;
  const businessPlan = PRICING_PLANS.business;

  const orbitalPrice = billing === 'yearly' ? proPlan.yearlyZar : proPlan.monthlyZar;
  const orbitalRetail = billing === 'yearly' ? proPlan.yearlyRetailZar : proPlan.monthlyRetailZar;
  const constellationPrice =
    billing === 'yearly' ? businessPlan.yearlyZar : businessPlan.monthlyZar;
  const constellationRetail =
    billing === 'yearly' ? businessPlan.yearlyRetailZar : businessPlan.monthlyRetailZar;

  const proYearlySavings = proPlan.monthlyZar * 12 - proPlan.yearlyZar;
  const businessYearlySavings = businessPlan.monthlyZar * 12 - businessPlan.yearlyZar;

  return (
    <div className="min-h-[100svh] w-full overflow-x-clip bg-[#f6f7fb] dark:bg-[#050510] text-slate-950 dark:text-white">
      {/* 1. Opening Hero: Value Proposition + Interactive Readiness Preview + SA Funder Strip */}
      <Provably
        theme={resolvedTheme}
        brand={{
          name: 'StacFund',
          href: '#top',
          logoSrc: '/icon.png?v=2',
          onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
        }}
        navLinks={[
          { label: 'Explore Funding', onClick: () => onSearchFunding() },
          { label: 'How It Works', href: '/what-stacfund-does', onClick: onWhatStacFundDoes },
          { label: 'Pricing', href: '#pricing', onClick: () => scrollToSection('pricing') },
        ]}
        navExtra={<ThemeToggle variant="compact" />}
        navSecondaryCta={{ label: 'Log In', onClick: onLogin }}
        navCta={{ label: 'Start Free', onClick: onGetStarted }}
        copy={{
          eyebrow: 'South African Business & NGO Funding',
          lines: ['Discover.', 'Prepare. Apply.'],
          lastWord: 'On time.',
          subtext:
            "We make funding preparation easier, faster, and more affordable. Build your profile once, check compliance readiness, and generate tailored plans, proposals, and done-for-you application forms for 120+ SA programmes.",
          microcopy: 'Free Cadet plan (R0 forever) · No card required · Built for SA SMMEs & NGOs',
        }}
        links={{
          explore: { label: 'Start Free Account', onClick: onGetStarted },
          howItWorks: {
            label: 'Explore SA Funding',
            onClick: () => onSearchFunding(),
          },
        }}
        toggle={{
          label: 'Preview funding readiness',
          hint: { pointer: 'Click to preview', touch: 'Tap to preview' },
        }}
        stats={{
          prefix: 'R',
          value: 500,
          suffix: 'M+',
          word: 'SA Capital',
          states: { off: 'tracked', on: 'searchable' },
          note: 'Across 120+ South African grants, CSI funds, loans & incubators',
        }}
        certificate={{
          kicker: 'Illustrative Match',
          type: 'Readiness Preview',
          sampleLabel: 'Example SA Programme',
          demoNote: 'Illustrative readiness preview — final eligibility is decided by each funder',
          recipientLabel: 'Applicant:',
          recipientNote: 'illustrative SA SMME or NPO',
          skillsHeading: 'Readiness checklist preview',
          status: { on: 'Ready', off: 'Preview' },
          statusDetail: {
            on: 'Illustrative checklist passed: CIPC or NPO registration, tax status, and core pack items are ready for review.',
            off: 'Switch the preview toggle on to see how StacFund checks readiness criteria.',
          },
          hover: 'Preview checklist',
          share: { idle: 'Copy programme link', done: 'Link copied', locked: 'Toggle preview to copy' },
          exploreActionLabel: 'View Matching Funding',
          tilt: { rest: 9, verified: 4, hover: 0 },
        }}
        credentials={SA_GRANT_CREDENTIALS}
        onExploreCredential={(credential) =>
          onSearchFunding(credential.searchQuery || credential.title)
        }
        onSelectLogo={(funderName) => onSearchFunding(FUNDER_SEARCH_MAP[funderName] || funderName)}
        statusBadge={{
          off: 'READINESS CHECK',
          on: 'APPLICATION READY',
          tail: 'STACFUND WORKSPACE',
          monogram: 'S',
          stampTilt: -6,
          hint: 'Readiness preview',
          back: {
            title: 'Preparation, Not Promises',
            text: 'StacFund checks your compliance docs and drafts your pack before you apply on official portals.',
            action: 'Back',
          },
        }}
        trust={{
          label: 'Tracking South African funding programmes including',
          customLogos: SA_FUNDER_LOGOS,
        }}
      />

      {/* 2. Compact 3-Point Contrast Strip + 4 Tactile 1-Line Audience Tiles */}
      <section
        id="why-stacfund"
        aria-labelledby="why-stacfund-heading"
        className="relative z-10 border-t border-slate-200/90 dark:border-white/10 bg-[#eef1f8] dark:bg-[#060714]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_45%_at_18%_0%,rgba(124,92,255,0.09),transparent_65%),radial-gradient(ellipse_50%_40%_at_85%_100%,rgba(16,185,129,0.08),transparent_65%)] dark:bg-[radial-gradient(ellipse_60%_45%_at_18%_0%,rgba(124,92,255,0.14),transparent_65%)]"
        />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-8 py-16 sm:py-22">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-violet-700 dark:text-violet-300">
                Why founders &amp; NPOs switch · One reusable workspace
              </p>
              <h2
                id="why-stacfund-heading"
                className="mt-2.5 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.12] text-balance"
              >
                Stop paying thousands to start from scratch.
              </h2>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                StacFund makes funding preparation easier, faster, and more affordable—so every new
                application builds on work you have already done.
              </p>
            </div>
            <button
              type="button"
              data-dither="off"
              onClick={onWhatStacFundDoes}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-violet-700 dark:text-violet-300 hover:text-violet-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 self-start lg:self-end"
            >
              <span>Compare full Before &amp; After</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>

          {/* 3 Compact Contrast Cards */}
          <div className="mt-9 grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {CONTRAST_CARDS.map((card, idx) => (
              <div
                key={card.label}
                data-cosmic-scene="custom"
                className="sf-cosmic-card rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#0c0e22] shadow-[0_14px_38px_-22px_rgba(15,23,42,0.18)] dark:shadow-none overflow-hidden flex flex-col justify-between"
              >
                <CosmicCardBackdrop variant={card.cosmicVariant} intensity="balanced" scrim="top-left" phase={idx} />
                <div>
                  <div className="px-5 py-3.5 bg-slate-100/90 dark:bg-white/[0.03] border-b border-slate-200/80 dark:border-white/10">
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {card.label} · Traditional way
                    </p>
                    <p className="mt-1 text-sm font-medium text-slate-500 dark:text-slate-400 line-through decoration-slate-400/70 tabular-nums">
                      {card.before}
                    </p>
                  </div>
                  <div className="p-5 sm:p-6">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-1.5 w-5 rounded-full ${card.accentLine}`}
                        aria-hidden="true"
                      />
                      <span className={`text-xs font-bold ${card.accentText}`}>With StacFund</span>
                    </div>
                    <h3 className="mt-2.5 text-lg font-extrabold tracking-tight text-slate-950 dark:text-white tabular-nums">
                      {card.after}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {card.detail}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 4 Tactile 1-Line Audience Tiles */}
          <div className="mt-10 pt-9 border-t border-slate-300/60 dark:border-white/10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Built for every South African applicant — pick your track to browse live funds:
              </p>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Direct official funder links · Zero middleman risk
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {AUDIENCE_TILES.map((tile, idx) => (
                <button
                  key={tile.title}
                  type="button"
                  data-dither="off"
                  data-cosmic-scene="custom"
                  onClick={() => onSearchFunding(tile.query)}
                  className="sf-cosmic-card group text-left rounded-xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#0c0e22] hover:border-violet-400/80 dark:hover:border-violet-400/50 p-4 shadow-[0_10px_26px_-20px_rgba(15,23,42,0.22)] dark:shadow-none hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
                >
                  <CosmicCardBackdrop variant={tile.cosmicVariant} intensity="balanced" scrim="top-left" phase={idx + 3} />
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-slate-950 dark:text-white">
                        {tile.title}
                      </span>
                      <ArrowRight
                        size={14}
                        aria-hidden="true"
                        className="text-slate-400 group-hover:text-violet-700 dark:group-hover:text-violet-300 group-hover:translate-x-0.5 transition-all shrink-0"
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {tile.line}
                    </p>
                  </div>
                  <div className="h-[2px] w-8 rounded-full opacity-75 group-hover:w-14 transition-all duration-200 overflow-hidden bg-slate-200 dark:bg-white/10">
                    <span className={`block h-full w-full ${tile.accent}`} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Deep Midnight-Ink Interactive Product Stage (Accordion + Live UI Preview) */}
      <section
        id="how-it-works"
        aria-labelledby="how-it-works-heading"
        className="relative z-10 overflow-hidden bg-[#0a0d22] text-white border-t border-slate-900/20 dark:border-white/10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_62%_50%_at_76%_24%,rgba(124,92,255,0.22),transparent_68%),radial-gradient(ellipse_48%_42%_at_18%_84%,rgba(16,185,129,0.14),transparent_66%)]"
        />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-8 py-16 sm:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-violet-300">
                Inside the workspace · Click any stage to inspect
              </p>
              <h2
                id="how-it-works-heading"
                className="mt-2.5 text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.12] text-balance"
              >
                Discover. Prepare. Apply on time.
              </h2>
            </div>
            <button
              type="button"
              data-dither="off"
              onClick={onWhatStacFundDoes}
              className="inline-flex items-center gap-2 text-sm font-bold text-violet-300 hover:text-white transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              <span>Read the full guide &amp; FAQ</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left: Interactive Progressive-Disclosure Accordion */}
            <div className="lg:col-span-6 flex flex-col justify-center divide-y divide-white/10 border-t border-b border-white/10">
              {STAGE_ITEMS.map((item) => {
                const isOpen = activeStage === item.id;
                return (
                  <div key={item.id} className="py-5 sm:py-6">
                    <button
                      type="button"
                      data-dither="off"
                      aria-expanded={isOpen}
                      onClick={() => setActiveStage(item.id)}
                      className="w-full text-left flex items-center justify-between gap-4 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 rounded-lg py-1"
                    >
                      <div className="flex items-baseline gap-3 min-w-0">
                        <span
                          className={`text-xs font-bold tabular-nums shrink-0 transition-colors ${
                            isOpen ? 'text-emerald-400' : 'text-slate-400 group-hover:text-violet-300'
                          }`}
                        >
                          {item.number}.
                        </span>
                        <span
                          className={`text-lg sm:text-xl font-bold tracking-tight transition-colors ${
                            isOpen ? 'text-white' : 'text-slate-300 group-hover:text-white'
                          }`}
                        >
                          {item.stage} — {item.title}
                        </span>
                      </div>
                      <ChevronDown
                        size={18}
                        aria-hidden="true"
                        className={`shrink-0 text-slate-400 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-violet-300' : 'group-hover:text-white'
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="mt-3.5 pl-7 space-y-4">
                        <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed">
                          {item.summary}
                        </p>
                        <button
                          type="button"
                          data-dither="off"
                          onClick={() => handleStageCta(item.ctaAction)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 hover:text-white transition-colors whitespace-nowrap"
                        >
                          <span>{item.ctaLabel}</span>
                          <ArrowRight size={14} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Right: Dynamic Live Workspace Preview Frame */}
            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-2xl border border-white/12 bg-white/[0.04] backdrop-blur-md p-5 sm:p-7 flex flex-col justify-between shadow-[0_24px_60px_-24px_rgba(0,0,0,0.65)]">
                {activeStage === 'discover' && (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
                      <div className="flex items-center gap-2.5">
                        <Search size={16} className="text-violet-300 shrink-0" aria-hidden="true" />
                        <span className="text-sm font-bold text-white">SA Funding Explorer</span>
                      </div>
                      <span className="text-xs font-medium text-emerald-300 tabular-nums">
                        120+ live programmes
                      </span>
                    </div>

                    <div className="space-y-3">
                      {[
                        {
                          name: 'NYDA Micro Finance Grant',
                          meta: 'Youth 18–35 · National · Grant',
                          value: 'Up to R200,000',
                          query: 'NYDA',
                        },
                        {
                          name: 'SEDFA Rural & Township Finance',
                          meta: 'SMMEs · Blended Finance',
                          value: 'Up to R2,500,000',
                          query: 'SEDFA',
                        },
                        {
                          name: 'Corporate CSI & Foundation Call',
                          meta: 'NGO / NPO · Section 18A',
                          value: 'Up to R500,000',
                          query: 'Foundation',
                        },
                      ].map((fund) => (
                        <button
                          key={fund.name}
                          type="button"
                          data-dither="off"
                          onClick={() => onSearchFunding(fund.query)}
                          className="w-full text-left rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] hover:border-violet-400/50 px-4 py-3.5 transition-colors flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white truncate">{fund.name}</p>
                            <p className="mt-0.5 text-xs text-slate-400 truncate">{fund.meta}</p>
                          </div>
                          <span className="text-xs font-bold text-emerald-300 tabular-nums whitespace-nowrap shrink-0">
                            {fund.value}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="pt-2 flex items-center justify-between text-xs text-slate-400">
                      <span>Click any match to filter live SA programmes</span>
                      <button
                        type="button"
                        data-dither="off"
                        onClick={() => onSearchFunding()}
                        className="font-bold text-violet-300 hover:text-white whitespace-nowrap"
                      >
                        Open Explorer →
                      </button>
                    </div>
                  </div>
                )}

                {activeStage === 'prepare' && (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
                      <div className="flex items-center gap-2.5">
                        <ShieldCheck
                          size={16}
                          className="text-emerald-400 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="text-sm font-bold text-white">
                          Documents Vault &amp; AI Studios
                        </span>
                      </div>
                      <span className="text-xs font-bold text-emerald-300 tabular-nums">
                        Readiness: 86%
                      </span>
                    </div>

                    <div>
                      <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full w-[86%] rounded-full bg-gradient-to-r from-violet-500 to-emerald-400" />
                      </div>
                      <p className="mt-2 text-xs text-slate-400">
                        Illustrative readiness preview · Stored once, reused across applications
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      {[
                        { label: 'CIPC Registration / DSD NPO Certificate', state: 'Stored in Vault' },
                        { label: 'SARS Tax Compliance PIN', state: 'Checked' },
                        { label: 'AI Business Plan + 3-Year ZAR Financials', state: 'Draft ready' },
                        { label: 'Tailored Grant Proposal & Pitch Deck', state: 'Exportable' },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Check
                              size={14}
                              className="text-emerald-400 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="text-xs sm:text-sm text-slate-200 truncate">
                              {row.label}
                            </span>
                          </div>
                          <span className="text-[11px] font-semibold text-violet-300 whitespace-nowrap shrink-0">
                            {row.state}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-1 flex items-center justify-between text-xs text-slate-400">
                      <span>POPIA-aligned · Account-isolated storage</span>
                      <button
                        type="button"
                        data-dither="off"
                        onClick={onGetStarted}
                        className="font-bold text-emerald-300 hover:text-white whitespace-nowrap"
                      >
                        Build your Vault →
                      </button>
                    </div>
                  </div>
                )}

                {activeStage === 'apply' && (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
                      <div className="flex items-center gap-2.5">
                        <FileCheck2
                          size={16}
                          className="text-violet-300 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="text-sm font-bold text-white">
                          Done-for-You Application Form
                        </span>
                      </div>
                      <span className="text-xs font-bold text-amber-300 tabular-nums">
                        14 days until cutoff
                      </span>
                    </div>

                    <div className="space-y-3">
                      {[
                        {
                          field: 'Entity Name & Registration',
                          value: 'Pre-filled from your CIPC / NPO Vault',
                        },
                        {
                          field: 'Funding Request & Use of Funds (ZAR)',
                          value: 'Matched to NYDA / SEDFA tier rules',
                        },
                        {
                          field: 'Official Form PDF & Copy Cards',
                          value: 'Ready to print, sign, or paste on portal',
                        },
                      ].map((item) => (
                        <div
                          key={item.field}
                          className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-slate-400">{item.field}</p>
                            <p className="mt-0.5 text-xs sm:text-sm font-medium text-white truncate">
                              {item.value}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-300 shrink-0">
                            <Copy size={12} aria-hidden="true" />
                            Ready
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-3 text-xs text-emerald-200 leading-relaxed">
                      You review every figure and submit directly on the official funder portal —
                      with Email, Push, and WhatsApp cutoff reminders.
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Crisp Light Pricing with Deep Obsidian "Orbital" Centerpiece */}
      <section
        id="pricing"
        aria-labelledby="pricing-heading"
        className="relative z-10 border-t border-slate-200 dark:border-white/10 bg-[#f6f7fb] dark:bg-[#050510]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_50%_0%,rgba(124,92,255,0.08),transparent_68%)] dark:bg-none"
        />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-8 py-16 sm:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-violet-700 dark:text-violet-300">
                Transparent South African pricing (ZAR) · Secured by Paystack
              </p>
              <h2
                id="pricing-heading"
                className="mt-2.5 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.12] text-balance"
              >
                Start free on Cadet. Upgrade only when you need AI packs.
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Billing period"
              className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-white/[0.06] border border-slate-300/80 dark:border-white/10 w-full sm:w-auto shrink-0"
            >
              <button
                type="button"
                role="tab"
                data-dither="off"
                aria-selected={billing === 'yearly'}
                onClick={() => setBilling('yearly')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors min-h-[42px] sm:min-h-[38px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                  billing === 'yearly'
                    ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950 shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                Yearly · Save up to 50%
              </button>
              <button
                type="button"
                role="tab"
                data-dither="off"
                aria-selected={billing === 'monthly'}
                onClick={() => setBilling('monthly')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors min-h-[42px] sm:min-h-[38px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                  billing === 'monthly'
                    ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950 shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {/* Cadet (Free) */}
            <div data-cosmic-scene="custom" className="sf-cosmic-card rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-white/[0.025] shadow-[0_14px_38px_-22px_rgba(15,23,42,0.16)] dark:shadow-none p-6 sm:p-7 flex flex-col justify-between">
              <CosmicCardBackdrop variant="lunar-arc" intensity="balanced" scrim="top-left" phase={0} />
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-lg font-extrabold text-slate-950 dark:text-white">Cadet</h3>
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    Free forever
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Explore SA funding &amp; organise your Vault
                </p>

                <div className="mt-5 pb-5 border-b border-slate-200 dark:border-white/10">
                  <div className="flex items-baseline gap-1.5 tabular-nums">
                    <span className="text-4xl font-black text-slate-950 dark:text-white">R0</span>
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      / forever
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                    No card required · 500k AI tokens / mo
                  </p>
                </div>

                <ul className="mt-5 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                  {[
                    '120+ SA Funding Explorer & filters',
                    'Documents Vault & Readiness Score',
                    'Deadline radar & Offline Form Digitizer',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check
                        size={15}
                        className="text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 pt-5 border-t border-slate-200 dark:border-white/10">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="sf-dither-btn sf-dither-glass w-full min-h-[44px] py-2.5 px-4 text-sm font-bold"
                >
                  Start Free on Cadet
                </button>
              </div>
            </div>

            {/* Orbital (Pro — Deep Midnight Centerpiece for Strong Light-Mode Hierarchy) */}
            <div data-cosmic-scene="custom" className="sf-cosmic-card rounded-2xl border border-violet-500/60 bg-[#0b0e24] dark:bg-[#121432] text-white shadow-[0_26px_64px_-22px_rgba(76,29,149,0.5)] p-6 sm:p-7 flex flex-col justify-between relative">
              <CosmicCardBackdrop variant="saturn-rings" intensity="balanced" scrim="top-left" surface="dark" phase={1} />
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-lg font-extrabold text-white">{proPlan.name}</h3>
                  <span className="text-xs font-bold text-violet-300">Most popular</span>
                </div>
                <p className="mt-1 text-xs text-slate-300">{proPlan.audience}</p>

                <div className="mt-5 pb-5 border-b border-white/12">
                  <div className="flex items-baseline gap-2 tabular-nums">
                    <span className="text-4xl font-black text-white">
                      {formatRand(orbitalPrice)}
                    </span>
                    <span className="text-xs font-medium text-slate-300">
                      / {billing === 'yearly' ? 'year' : 'month'}
                    </span>
                    <span className="ml-auto text-xs text-slate-400 line-through">
                      {formatRand(orbitalRetail)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-emerald-300 tabular-nums">
                    {billing === 'yearly'
                      ? `${formatRand(Math.round(proPlan.yearlyZar / 12))}/mo billed annually · Save ${formatRand(proYearlySavings)}/yr`
                      : `${proPlan.monthlyAiTokensLabel} · Cancel anytime`}
                  </p>
                </div>

                <ul className="mt-5 space-y-2.5 text-sm text-slate-200">
                  {[
                    'Everything in Cadet',
                    'AI Business Plan & ZAR Financial Studio',
                    'AI Grant Proposal Studio (.docx & copy)',
                    'Done-for-You Forms + WhatsApp alerts',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check
                        size={15}
                        className="text-emerald-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 pt-5 border-t border-white/12">
                <button
                  type="button"
                  onClick={() => (onPricing ? onPricing() : onGetStarted())}
                  className="sf-dither-btn sf-dither-primary w-full min-h-[44px] py-2.5 px-4 text-sm font-bold"
                >
                  <span>Choose Orbital</span>
                  <ArrowRight size={15} className="sf-dither-arrow shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Constellation (Full Visual Suite) */}
            <div data-cosmic-scene="custom" className="sf-cosmic-card rounded-2xl border border-amber-300/90 dark:border-amber-500/35 bg-white dark:bg-amber-500/[0.04] shadow-[0_14px_38px_-22px_rgba(15,23,42,0.16)] dark:shadow-none p-6 sm:p-7 flex flex-col justify-between">
              <CosmicCardBackdrop variant="titan-mist" intensity="balanced" scrim="top-left" phase={2} />
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-lg font-extrabold text-slate-950 dark:text-white">
                    {businessPlan.name}
                  </h3>
                  <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                    Full visual suite
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {businessPlan.audience}
                </p>

                <div className="mt-5 pb-5 border-b border-slate-200 dark:border-white/10">
                  <div className="flex items-baseline gap-2 tabular-nums">
                    <span className="text-4xl font-black text-slate-950 dark:text-white">
                      {formatRand(constellationPrice)}
                    </span>
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      / {billing === 'yearly' ? 'year' : 'month'}
                    </span>
                    <span className="ml-auto text-xs text-slate-500 line-through">
                      {formatRand(constellationRetail)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                    {billing === 'yearly'
                      ? `${formatRand(Math.round(businessPlan.yearlyZar / 12))}/mo billed annually · Save ${formatRand(businessYearlySavings)}/yr`
                      : `${businessPlan.monthlyAiTokensLabel} · Priority support`}
                  </p>
                </div>

                <ul className="mt-5 space-y-2.5 text-sm text-slate-800 dark:text-slate-200">
                  {[
                    'Everything in Orbital',
                    'Visual Plan & Proposal Designer (PDF & .docx)',
                    'AI Pitch Deck Designer (PPTX & PDF)',
                    'Custom Brand Kit · 5× AI quota',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check
                        size={15}
                        className="text-amber-700 dark:text-amber-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 pt-5 border-t border-slate-200 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => (onPricing ? onPricing() : onGetStarted())}
                  className="sf-dither-btn sf-dither-upgrade w-full min-h-[44px] py-2.5 px-4 text-sm font-bold"
                >
                  Choose Constellation
                </button>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
            <p>
              All paid plans are billed transparently in ZAR via Paystack and can be cancelled anytime.
            </p>
            <button
              type="button"
              data-dither="off"
              onClick={() => (onPricing ? onPricing() : onGetStarted())}
              className="inline-flex items-center gap-1.5 font-bold text-violet-700 dark:text-violet-300 hover:text-violet-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>Compare full feature matrix</span>
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 5. Tightened Product Showcase + Dither-Wave Finale CTA */}
      <section id="showcase" aria-label="StacFund platform showcase">
        <CinematicHero
          scrollDistancePx={1600}
          brandName="StacFund"
          tagline1="120+ SA programmes."
          tagline2="One workspace."
          cardHeading="From funding search to application pack."
          cardDescription={
            <>
              <span className="text-white font-semibold">StacFund</span> connects your saved CIPC or
              NPO records, compliance checklist, and AI drafting studios — so every new application
              builds on work you have already done.
            </>
          }
          cardCoverNode={<StacFundWorkspacePreview />}
          cardCoverAlt="Explore StacFund South African funding workspace"
          cardCoverOnClick={() => onSearchFunding()}
          cardAspectRatio={1200 / 630}
          dockCardAtEnd={true}
          metricValue={120}
          metricSuffix="+"
          metricLabel="SA Programmes"
          metricSublabel="CIPC / NPO · SARS · Plans & Proposals · Done-for-You Forms"
          phoneTitle="StacFund"
          phoneAvatar="SF"
          phoneHeadline1="Build once."
          phoneHeadline2="Apply to more."
          phonePreviewNode={<StacFundWorkspacePreview compact />}
          phonePreviewAlt="StacFund mobile workspace preview"
          phonePreviewTag="SMMES & NGOS"
          phoneActionTitle="Plan, Proposal & Pitch Studios"
          phoneActionSubtitle="Prepare packs in minutes"
          phonePrimaryLabel="Explore"
          phoneSecondaryLabel="Start Free"
          ctaHeading="Funding shouldn't be this hard."
          ctaDescription="Getting application-ready shouldn't cost thousands per draft. Start free on Cadet, check what you qualify for, and prepare stronger packs in one place."
          ctaFootnote="Free Cadet tier · No card required · Eligibility and funding decisions remain with each official funder."
          showDitherWave={true}
          primaryCta={{
            label: 'Create Free Account',
            onClick: onGetStarted,
            ariaLabel: 'Create Free Account',
          }}
          secondaryCta={{
            label: 'Explore SA Funding',
            onClick: () => onSearchFunding(),
            ariaLabel: 'Explore South African Funding Opportunities',
          }}
        />
      </section>

      {/* 6. Quiet Footer with Clear Independent-Platform Disclaimer */}
      <footer className="relative z-10 border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#050510]">
        <div className="mx-auto max-w-6xl px-6 py-10 space-y-6">
          <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
            <div className="flex items-center gap-2.5">
              <img src="/icon.png?v=2" alt="StacFund" className="h-8 w-auto object-contain" />
              <span className="text-sm font-bold tracking-tight text-slate-950 dark:text-white">
                StacFund
              </span>
            </div>
            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              <button
                type="button"
                onClick={() => onSearchFunding()}
                className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
              >
                Explore Funding
              </button>
              <a
                href="/what-stacfund-does"
                onClick={(e) => {
                  e.preventDefault();
                  onWhatStacFundDoes();
                }}
                className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
              >
                How It Works
              </a>
              <button
                type="button"
                onClick={() => (onPricing ? onPricing() : scrollToSection('pricing'))}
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
              <a
                href="/terms"
                onClick={(e) => {
                  if (onOpenLegal) {
                    e.preventDefault();
                    onOpenLegal('terms');
                  }
                }}
                className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
              >
                Terms
              </a>
              <a
                href="/privacy"
                onClick={(e) => {
                  if (onOpenLegal) {
                    e.preventDefault();
                    onOpenLegal('privacy');
                  }
                }}
                className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
              >
                Privacy (POPIA)
              </a>
              <a
                href="/refunds"
                onClick={(e) => {
                  if (onOpenLegal) {
                    e.preventDefault();
                    onOpenLegal('refunds');
                  }
                }}
                className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
              >
                Refunds
              </a>
              <a
                href="mailto:support@stacfund.app"
                className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
              >
                Support
              </a>
            </nav>
          </div>
          <div className="border-t border-slate-200 dark:border-white/5 pt-5 space-y-2 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
              <p>
                © 2026 StacFund · Built for South African SMMEs &amp; NGOs · Johannesburg, South Africa
              </p>
              <p>Payments secured in ZAR by Paystack</p>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-500 text-center sm:text-left leading-relaxed">
              StacFund is an independent funding-readiness and application-preparation platform, not
              a bank, lender, or government funding agency. Eligibility and approval decisions rest
              solely with each official funder.
            </p>
          </div>
        </div>
      </footer>

      {/* Floating Back-to-Top Button */}
      <button
        type="button"
        data-dither="off"
        onClick={handleBackToTop}
        aria-label="Back to top"
        title="Back to top"
        tabIndex={showBackToTop ? 0 : -1}
        className={`fixed bottom-5 right-5 z-40 inline-flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-slate-200/90 dark:border-white/15 bg-white/95 dark:bg-[#0e1026]/90 text-slate-800 dark:text-white backdrop-blur-md shadow-[0_10px_28px_-10px_rgba(15,23,42,0.3)] dark:shadow-[0_10px_28px_-10px_rgba(0,0,0,0.65)] hover:border-violet-400 hover:text-violet-700 dark:hover:border-violet-400/60 dark:hover:text-violet-300 hover:-translate-y-0.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 ${
          showBackToTop
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-3 pointer-events-none'
        }`}
      >
        <ArrowUp size={17} strokeWidth={2.4} aria-hidden="true" />
      </button>
    </div>
  );
};

export default Landing;
