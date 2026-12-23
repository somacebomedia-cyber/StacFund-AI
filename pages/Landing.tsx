// pages/Landing.tsx
import React from 'react';
import { ChevronDown } from 'lucide-react';
import Provably from '@/components/ui/provably';
import type { ProvablyCredential, ProvablyCustomLogo } from '@/components/ui/provably';
import { CinematicHero, StacFundWorkspacePreview } from '@/components/ui/cinematic-landing-hero';
import { useTheme } from '@/src/context/ThemeContext';
import ThemeToggle from '@/components/ThemeToggle';

interface LandingProps {
  onGetStarted: () => void;
  onLogin: () => void;
  onSearchFunding: (initialQuery?: string) => void;
  onWhatStacFundDoes: () => void;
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

const Landing: React.FC<LandingProps> = ({
  onGetStarted,
  onLogin,
  onSearchFunding,
  onWhatStacFundDoes,
  onPricing,
  onOpenLegal,
}) => {
  const { resolvedTheme } = useTheme();
  const scrollToShowcase = () => {
    const el = document.getElementById('showcase');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-[100svh] w-full overflow-x-clip bg-[#f4f6fa] dark:bg-[#050510] text-slate-950 dark:text-white">
      <Provably
        theme={resolvedTheme}
        brand={{
          name: 'StacFund',
          href: '#top',
          logoSrc: '/icon.png?v=2',
          onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
        }}
        navLinks={[
          { label: 'Explore Grants', onClick: () => onSearchFunding() },
          { label: 'What StacFund Does', href: '/what-stacfund-does', onClick: onWhatStacFundDoes },
          { label: 'Pricing', onClick: () => (onPricing ? onPricing() : onGetStarted()) },
        ]}
        navExtra={<ThemeToggle variant="compact" />}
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
          howItWorks: {
            label: 'What does StacFund do for me?',
            href: '/what-stacfund-does',
            onClick: onWhatStacFundDoes,
          },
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
      <div className="relative z-10 -mt-2 flex flex-col items-center justify-center bg-[#f4f6fa] dark:bg-[#050510] pb-2 pt-0 sm:pb-3">
        <button
          type="button"
          onClick={scrollToShowcase}
          className="sf-dither-btn sf-dither-glass group rounded-xl px-4 py-2 text-xs font-semibold text-slate-900 dark:text-slate-200 hover:border-violet-500/50 dark:hover:border-violet-400/40 hover:text-slate-950 dark:hover:text-white whitespace-nowrap"
        >
          <span>See StacFund in motion</span>
          <ChevronDown className="h-3.5 w-3.5 text-violet-700 dark:text-violet-300 transition-transform duration-200 group-hover:translate-y-0.5" />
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
      <footer className="relative z-10 border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#050510]">
        <div className="mx-auto max-w-6xl px-6 py-10 space-y-6">
          <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
            <div className="flex items-center gap-2.5">
              <img src="/icon.png?v=2" alt="StacFund" className="h-8 w-auto object-contain" />
              <span className="text-sm font-bold tracking-tight text-slate-950 dark:text-white">StacFund</span>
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
                Explore Grants
              </button>
              <a
                href="/what-stacfund-does"
                onClick={(e) => {
                  e.preventDefault();
                  onWhatStacFundDoes();
                }}
                className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
              >
                What StacFund Does
              </a>
              <button
                type="button"
                onClick={() => (onPricing ? onPricing() : onGetStarted())}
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
          <div className="border-t border-slate-200 dark:border-white/5 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 text-center sm:text-left">
            <p>© 2026 StacFund · Built for South African founders, SMMEs &amp; NGOs · Johannesburg, South Africa</p>
            <p>Payments secured in ZAR by Paystack · support@stacfund.app</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
