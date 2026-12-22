// pages/Landing.tsx
import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ChevronDown, FolderUp, Radar, Rocket, Search, X } from 'lucide-react';
import Provably from '@/components/ui/provably';
import type { ProvablyCredential, ProvablyCustomLogo } from '@/components/ui/provably';
import { CinematicHero, StacFundWorkspacePreview } from '@/components/ui/cinematic-landing-hero';
import { useDialogAccessibility } from '../utils/useDialogAccessibility';

interface LandingProps {
  onGetStarted: () => void;
  onLogin: () => void;
  onSearchFunding: (initialQuery?: string) => void;
  onPricing?: () => void;
  onOpenLegal?: (section: 'terms' | 'privacy' | 'refunds') => void;
}

const SA_GRANT_CREDENTIALS: ProvablyCredential[] = [
  {
    title: 'NYDA Youth Grant',
    recipient: 'Thabo Mokoena',
    amount: 'R250,000',
    searchQuery: 'NYDA',
    accent: '#8b5cf6',
    icon: 'landmark',
    skills: ['CIPC Registered', 'Youth Owned (18–35)', 'SA Citizen', 'Business Plan Ready'],
  },
  {
    title: 'NGO & Community CSI Grant',
    recipient: 'Ubuntu Youth NPO',
    amount: 'R500,000',
    searchQuery: 'NPO',
    accent: '#10b981',
    icon: 'building',
    skills: ['DSD NPO Registered', 'PBO / Section 18A', 'Impact Proposal Ready', 'Board Governance'],
  },
  {
    title: 'IDC & NEF Growth Finance',
    recipient: 'Sipho Khumalo',
    amount: 'R5,000,000',
    searchQuery: 'IDC',
    accent: '#3b82f6',
    icon: 'briefcase',
    skills: ['B-BBEE & Tax Clear', 'Audited Financials', 'Job Creation', 'Growth Stage'],
  },
];

const SA_FUNDER_LOGOS: ProvablyCustomLogo[] = [
  { label: 'NYDA', src: '/assets/logos/hero/nyda.png', height: 22 },
  { label: 'NEF', src: '/assets/logos/hero/nef.png', height: 22 },
  { label: 'IDC', src: '/assets/logos/hero/idc.png', height: 22 },
  { label: 'FNB', src: '/assets/logos/hero/fnb.svg', height: 20 },
  { label: 'Standard Bank', src: '/assets/logos/hero/standardbank.png', height: 20 },
  { label: 'Nedbank', src: '/assets/logos/hero/nedbank.svg', height: 18 },
  { label: 'DBSA', src: '/assets/logos/hero/dbsa.svg', height: 20 },
];

const WORKFLOW_STEPS = [
  {
    step: '01.',
    title: 'Upload Your Docs Once',
    description:
      'Store your CIPC or NPO certificate, PBO letter, tax clearance, constitution, and ID in one secure vault. StacFund checks compliance readiness automatically.',
    icon: FolderUp,
    accent: 'text-violet-300 border-violet-500/30 bg-violet-500/15',
  },
  {
    step: '02.',
    title: 'Match Live SA Capital',
    description:
      'Cross-check your business or non-profit profile against 120+ active South African grants, CSI funds, donor calls, and development loans you genuinely qualify for.',
    icon: Radar,
    accent: 'text-blue-300 border-blue-500/30 bg-blue-500/15',
  },
  {
    step: '03.',
    title: 'Draft, Pack & Submit Fast',
    description:
      'Generate funder-ready business plans, grant proposals, and impact decks in minutes, then submit online with one-click portal copy cards and verified funder links.',
    icon: Rocket,
    accent: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/15',
  },
];

const Landing: React.FC<LandingProps> = ({
  onGetStarted,
  onLogin,
  onSearchFunding,
  onPricing,
  onOpenLegal,
}) => {
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  const howItWorksDialogRef = useDialogAccessibility<HTMLDivElement>({
    isOpen: showHowItWorks,
    onClose: () => setShowHowItWorks(false),
  });

  const scrollToShowcase = () => {
    const el = document.getElementById('showcase');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-[100svh] w-full overflow-x-clip bg-[#050510] text-white">
      <Provably
        theme="dark"
        brand={{
          name: 'StacFund',
          href: '#top',
          logoSrc: '/icon.png?v=2',
          onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
        }}
        navLinks={[
          { label: 'Explore Grants', onClick: () => onSearchFunding() },
          { label: 'How It Works', onClick: () => setShowHowItWorks(true) },
          { label: 'Pricing', onClick: () => (onPricing ? onPricing() : onGetStarted()) },
        ]}
        navSecondaryCta={{ label: 'Log In', onClick: onLogin }}
        navCta={{ label: 'Start Free', onClick: onGetStarted }}
        copy={{
          eyebrow: 'South African SMME & NGO Funding',
          lines: ['We make', 'funding'],
          lastWord: 'official.',
          subtext:
            'Match your business, NGO, or NPO with 120+ live SA grants, CSI funds, and loans worth R500M+, verify compliance once, and submit funder-ready packs in minutes.',
        }}
        links={{
          explore: { label: 'Explore 120+ Grants', onClick: () => onSearchFunding() },
          howItWorks: { label: 'See how it works', onClick: () => setShowHowItWorks(true) },
        }}
        toggle={{
          label: 'Verify funding readiness',
          hint: { pointer: 'Click to verify', touch: 'Tap to verify' },
        }}
        stats={{
          prefix: 'R',
          value: 500,
          suffix: 'M+',
          word: 'Capital',
          states: { off: 'tracked', on: 'verified' },
          note: 'Across 120+ live SA grants, CSI funds, loans & incubators',
        }}
        certificate={{
          kicker: 'SA Grant Match',
          type: 'Verified Funding Program',
          sampleLabel: 'Live SA Program',
          demoNote: 'Sample readiness preview matched by StacFund',
          recipientLabel: 'Matched organisation',
          recipientNote: 'example SA SMME or NPO profile',
          skillsHeading: 'Readiness criteria checked',
          status: { on: 'Verified', off: 'Ready to Check' },
          statusDetail: {
            on: 'CIPC or NPO, SARS/PBO, and funder eligibility checks passed for this match.',
            off: 'Switch verification on to preview instant readiness matching.',
          },
          hover: 'Inspect grant',
          share: { idle: 'Copy grant link', done: 'Link copied', locked: 'Verify to share' },
          exploreActionLabel: 'Explore This Grant',
          tilt: { rest: 9, verified: 4, hover: 0 },
        }}
        credentials={SA_GRANT_CREDENTIALS}
        onExploreCredential={(credential) =>
          onSearchFunding(credential.searchQuery || credential.title)
        }
        onSelectLogo={(funderName) => onSearchFunding(funderName)}
        statusBadge={{
          off: 'READY TO VERIFY',
          on: 'OFFICIALLY VERIFIED',
          tail: 'STACFUND SA CAPITAL',
          monogram: 'S',
          stampTilt: -6,
          hint: 'Inspect seal',
          back: {
            title: 'Funder Readiness',
            text: 'Compliance docs and pitch packs checked against 120+ live SA funders.',
            action: 'Back',
          },
        }}
        trust={{
          label: 'Tracking live South African capital from',
          customLogos: SA_FUNDER_LOGOS,
        }}
      />

      {/* Subtle Act 1 -> Act 2 transition cue */}
      <div className="relative z-10 -mt-2 flex flex-col items-center justify-center bg-[#050510] pb-2 pt-0 sm:pb-3">
        <button
          type="button"
          onClick={scrollToShowcase}
          className="sf-dither-btn sf-dither-glass group rounded-xl px-4 py-2 text-xs font-semibold text-slate-200 hover:border-violet-400/40 hover:text-white whitespace-nowrap"
        >
          <span>See StacFund in motion</span>
          <ChevronDown className="h-3.5 w-3.5 text-violet-300 transition-transform duration-200 group-hover:translate-y-0.5" />
        </button>
      </div>

      {/* Act 2: Balanced GSAP Cinematic Scroll Showcase + Violet-Indigo Dither-Wave Finale */}
      <section id="showcase" aria-label="StacFund platform showcase">
        <CinematicHero
          scrollDistancePx={3800}
          brandName="StacFund"
          tagline1="One workspace."
          tagline2="Every SA funder."
          cardHeading="From compliance to capital."
          cardDescription={
            <>
              <span className="text-white font-semibold">StacFund</span> turns scattered CIPC or
              NPO records, tax clearances, constitutions, and financial drafts into verified South
              African funding applications — ready to submit in minutes.
            </>
          }
          cardCoverNode={<StacFundWorkspacePreview />}
          cardCoverAlt="Explore StacFund South African funding workspace"
          cardCoverOnClick={() => onSearchFunding()}
          cardAspectRatio={1200 / 630}
          dockCardAtEnd={true}
          metricValue={100}
          metricLabel="Funder Ready"
          metricSublabel="CIPC / NPO · SARS · Proposals & Plans · SA Grants"
          phoneTitle="StacFund"
          phoneAvatar="SF"
          phoneHeadline1="SA funding."
          phoneHeadline2="Ready to win."
          phonePreviewNode={<StacFundWorkspacePreview compact />}
          phonePreviewAlt="StacFund mobile workspace preview"
          phonePreviewTag="120+ SA FUNDERS"
          phoneActionTitle="Plan, Proposal & Pitch Studios"
          phoneActionSubtitle="Packs for SMMEs & NGOs"
          phonePrimaryLabel="Explore"
          phoneSecondaryLabel="Start Free"
          ctaHeading="Ready to get funded?"
          ctaDescription="Match your business or NGO with 120+ live South African grants, CSI funds, and loans worth R500M+, verify compliance once, and submit with confidence."
          showDitherWave={true}
          primaryCta={{
            label: 'Start Free Account',
            onClick: onGetStarted,
            ariaLabel: 'Start Free Account',
          }}
          secondaryCta={{
            label: 'Explore 120+ Grants',
            onClick: () => onSearchFunding(),
            ariaLabel: 'Explore 120+ South African Grants',
          }}
        />
      </section>

      {/* Quiet Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-[#050510]">
        <div className="mx-auto max-w-6xl px-6 py-10 space-y-6">
          <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
            <div className="flex items-center gap-2.5">
              <img src="/icon.png?v=2" alt="StacFund" className="h-8 w-auto object-contain" />
              <span className="text-sm font-bold tracking-tight text-white">StacFund</span>
            </div>
            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-400"
            >
              <button
                type="button"
                onClick={() => onSearchFunding()}
                className="hover:text-white transition-colors whitespace-nowrap"
              >
                Explore Grants
              </button>
              <button
                type="button"
                onClick={() => setShowHowItWorks(true)}
                className="hover:text-white transition-colors whitespace-nowrap"
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={() => (onPricing ? onPricing() : onGetStarted())}
                className="hover:text-white transition-colors whitespace-nowrap"
              >
                Pricing
              </button>
              <button
                type="button"
                onClick={onLogin}
                className="hover:text-white transition-colors whitespace-nowrap"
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
                className="hover:text-white transition-colors whitespace-nowrap"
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
                className="hover:text-white transition-colors whitespace-nowrap"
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
                className="hover:text-white transition-colors whitespace-nowrap"
              >
                Refunds
              </a>
              <a
                href="mailto:support@stacfund.app"
                className="hover:text-white transition-colors whitespace-nowrap"
              >
                Support
              </a>
            </nav>
          </div>
          <div className="border-t border-white/5 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400 text-center sm:text-left">
            <p>© 2026 StacFund · Built for South African founders, SMMEs &amp; NGOs · Johannesburg, South Africa</p>
            <p>Payments secured in ZAR by Paystack · support@stacfund.app</p>
          </div>
        </div>
      </footer>

      {/* How It Works Glass Modal (full-screen scrollable sheet on mobile, centered modal on desktop) */}
      <AnimatePresence>
        {showHowItWorks && (
          <div className="fixed inset-0 z-[200] flex items-stretch sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              className="absolute inset-0 bg-[#050510]/85 backdrop-blur-md"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setShowHowItWorks(false)}
              aria-hidden
            />
            <motion.div
              ref={howItWorksDialogRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-labelledby="how-it-works-title"
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.97 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full h-[100dvh] sm:h-auto sm:max-h-[92vh] sm:max-w-2xl rounded-none sm:rounded-3xl border-0 sm:border sm:border-white/15 bg-[#0c0d22]/95 text-white shadow-[0_36px_80px_-20px_rgba(0,0,0,0.85)] backdrop-blur-2xl overflow-hidden flex flex-col focus:outline-none"
            >
              <button
                type="button"
                onClick={() => setShowHowItWorks(false)}
                aria-label="Close how it works dialog"
                className="absolute top-3 right-3 sm:top-5 sm:right-5 z-20 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-[#0c0d22]/80 backdrop-blur-md border border-white/15 text-slate-300 hover:bg-white/15 hover:text-white shadow-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                <X size={20} />
              </button>

              <div className="flex-1 overflow-y-auto overscroll-contain custom-scrollbar pt-14 sm:pt-8 px-5 sm:px-8 pb-10 sm:pb-8">
                <div className="mb-6 sm:pr-12">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
                    How StacFund Works
                  </p>
                  <h2
                    id="how-it-works-title"
                    className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance"
                  >
                    3 Steps. Zero Funding Friction.
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                  {WORKFLOW_STEPS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.step}
                        className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 flex flex-col"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div
                            className={`grid size-10 place-items-center rounded-xl border ${item.accent}`}
                          >
                            <Icon size={18} />
                          </div>
                          <span className="text-xs font-semibold text-slate-400 tabular-nums">
                            {item.step}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-white mb-1.5">{item.title}</h3>
                        <p className="text-xs text-slate-300 leading-relaxed">{item.description}</p>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 border-t border-white/10 pt-5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowHowItWorks(false);
                      onSearchFunding();
                    }}
                    className="sf-dither-btn sf-dither-secondary min-h-[44px] h-11 px-5 text-sm font-semibold whitespace-nowrap"
                  >
                    <Search size={16} className="text-violet-600" />
                    Browse 120+ Grants
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowHowItWorks(false);
                      onGetStarted();
                    }}
                    className="sf-dither-btn sf-dither-primary min-h-[44px] h-11 px-6 text-sm font-semibold whitespace-nowrap"
                  >
                    Start Free Account
                    <ArrowRight size={16} className="sf-dither-arrow" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Landing;
