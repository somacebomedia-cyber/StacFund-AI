// pages/LegalPage.tsx
import React from 'react';
import { ArrowLeft, FileText, ShieldCheck, RefreshCw, Mail } from 'lucide-react';

export type LegalSection = 'terms' | 'privacy' | 'refunds';

interface LegalPageProps {
  section: LegalSection;
  onSelectSection: (section: LegalSection) => void;
  onBack: () => void;
}

const TABS: { id: LegalSection; label: string; href: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
  { id: 'terms', label: 'Terms of Service', href: '/terms', icon: FileText },
  { id: 'privacy', label: 'Privacy Policy (POPIA)', href: '/privacy', icon: ShieldCheck },
  { id: 'refunds', label: 'Refunds & Cancellations', href: '/refunds', icon: RefreshCw },
];

const LegalPage: React.FC<LegalPageProps> = ({ section, onSelectSection, onBack }) => {
  return (
    <div className="min-h-screen bg-[#050510] text-white flex flex-col">
      <header className="sticky top-0 z-40 bg-[#050510]/90 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-4xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300 hover:text-white transition-colors min-h-[44px] pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 rounded-lg"
          >
            <ArrowLeft size={16} />
            Back to StacFund
          </button>
          <div className="flex items-center gap-2.5">
            <img src="/icon.png?v=2" alt="StacFund" className="w-7 h-7 object-contain" />
            <span className="text-sm font-black tracking-tight text-white">StacFund Legal</span>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 max-w-4xl w-full mx-auto px-5 sm:px-8 py-10 sm:py-14 focus:outline-none">
        <nav aria-label="Legal documents" className="flex flex-wrap gap-2 mb-8">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <a
                key={tab.id}
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  onSelectSection(tab.id);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all border min-h-[44px] ${
                  active
                    ? 'bg-purple-600/20 border-purple-500/40 text-purple-200'
                    : 'bg-white/[0.03] border-white/10 text-slate-300 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Icon size={15} />
                {tab.label}
              </a>
            );
          })}
        </nav>

        <article className="glass-panel rounded-3xl p-6 sm:p-10 space-y-6 text-sm text-slate-300 leading-relaxed">
          {section === 'terms' && (
            <>
              <header className="border-b border-white/10 pb-6">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-purple-400 mb-2">
                  Last Updated · December 2026
                </p>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                  StacFund Terms of Service
                </h1>
              </header>

              <section className="space-y-3">
                <h2 className="text-base font-bold text-white">1. Scope of Platform</h2>
                <p>
                  StacFund provides South African SMME, startup, and NGO/NPO funding discovery, compliance
                  readiness tracking, and AI-assisted document preparation tools. StacFund is a software platform —
                  not a bank, registered credit provider, financial adviser, or government funding agency — and does
                  not guarantee funding approval or disbursement from any third-party institution.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-base font-bold text-white">2. Accuracy &amp; Submission Responsibility</h2>
                <p>
                  You remain solely responsible for reviewing all AI-drafted business plans, grant proposals,
                  pitch decks, autofilled application forms, and financial projections for factual, legal, and
                  financial accuracy before submitting them to any funder (including NYDA, SEFA, IDC, NEF, DSD,
                  corporate CSI programmes, or commercial lenders).
                </p>
                <p>
                  Opportunity deadlines, eligibility rules, and funding amounts are curated from public funder
                  announcements and updated regularly, but funders may amend or close calls without notice. Always
                  confirm final criteria on the official funder portal.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-base font-bold text-white">3. Accounts, Plans &amp; Paystack Billing</h2>
                <p>
                  StacFund offers a free Cadet tier and paid Orbital and Constellation subscriptions billed in South
                  African Rand (ZAR) via Paystack. Paid plans renew according to your chosen monthly or annual
                  billing cycle unless you cancel beforehand.
                </p>
                <p>
                  You may cancel or downgrade to the free Cadet tier at any time from your Profile Subscription
                  settings. See our{' '}
                  <a
                    href="/refunds"
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectSection('refunds');
                    }}
                    className="text-purple-400 hover:text-purple-300 underline"
                  >
                    Refunds &amp; Cancellations Policy
                  </a>{' '}
                  for full billing and Consumer Protection Act terms.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-base font-bold text-white">4. Acceptable Use &amp; Intellectual Property</h2>
                <p>
                  You retain ownership of all business records, documents, and generated drafts you create inside
                  your StacFund workspace. You agree not to misuse the platform, attempt to bypass rate limits or
                  access controls, scrape proprietary catalog data in bulk, or submit fraudulent applications.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-base font-bold text-white">5. Governing Law</h2>
                <p>
                  These Terms are governed by the laws of the Republic of South Africa. Questions regarding these
                  Terms may be sent to{' '}
                  <a href="mailto:support@stacfund.app" className="text-purple-400 hover:text-purple-300 underline">
                    support@stacfund.app
                  </a>
                  .
                </p>
              </section>
            </>
          )}

          {section === 'privacy' && (
            <>
              <header className="border-b border-white/10 pb-6">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400 mb-2">
                  POPIA Compliant · Last Updated December 2026
                </p>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                  StacFund Privacy Policy (POPIA)
                </h1>
              </header>

              <section className="space-y-3">
                <h2 className="text-base font-bold text-white">1. Purpose of Processing (POPIA Alignment)</h2>
                <p>
                  StacFund processes your business profile, director/founder information, and uploaded compliance
                  documents strictly to deliver funding matching, compliance readiness scoring, application tracking,
                  and AI-assisted document generation in alignment with South Africa&apos;s Protection of Personal
                  Information Act, 2013 (POPIA).
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-base font-bold text-white">2. Data Isolation &amp; Payment Security</h2>
                <p>
                  Your uploaded Documents Vault files, funding needs, applications, and saved studio drafts are
                  scoped privately to your authenticated account using strict database security rules. We do not sell
                  your personal or business data to third parties or brokers.
                </p>
                <p>
                  All card and payment details are processed directly by Paystack (PCI-DSS compliant) and are never
                  stored on StacFund servers.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-base font-bold text-white">3. AI Processing &amp; Third-Party Sub-Processors</h2>
                <p>
                  When you invoke AI features (Funding Copilot, Business Plan Studio, Proposal Studio, Pitch Deck
                  Designer, or Form Digitizer), only the prompt and relevant business context needed to generate your
                  requested output are transmitted over encrypted connections to our AI service providers.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-base font-bold text-white">4. Your Rights Under POPIA</h2>
                <p>
                  You have the right to access, correct, export, or delete your personal information at any time. You
                  may delete uploaded documents, funding needs, applications, or saved drafts directly from your
                  account, or request full account deletion by emailing our Information Officer at{' '}
                  <a href="mailto:privacy@stacfund.app" className="text-purple-400 hover:text-purple-300 underline">
                    privacy@stacfund.app
                  </a>
                  .
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-base font-bold text-white">5. Cookies &amp; Analytics</h2>
                <p>
                  StacFund uses essential browser storage solely for authentication session persistence, offline PWA
                  functionality, and UI preferences. If product analytics are enabled, we use privacy-first,
                  cookieless or POPIA-aligned aggregate event measurement without cross-site ad tracking.
                </p>
              </section>
            </>
          )}

          {section === 'refunds' && (
            <>
              <header className="border-b border-white/10 pb-6">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400 mb-2">
                  CPA &amp; ECTA Aligned · Last Updated December 2026
                </p>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                  Refund &amp; Cancellation Policy
                </h1>
              </header>

              <section className="space-y-3">
                <h2 className="text-base font-bold text-white">1. Cancel Anytime</h2>
                <p>
                  You can cancel or downgrade your paid Orbital or Constellation subscription to the free Cadet plan
                  at any time from your Profile → Subscription settings. Cancellation stops future recurring billing
                  immediately.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-base font-bold text-white">2. 7-Day Cooling-Off Period (ECTA / CPA)</h2>
                <p>
                  In line with South Africa&apos;s Electronic Communications and Transactions Act (ECTA) and Consumer
                  Protection Act (CPA), first-time paid subscribers who have not made substantial use of paid
                  export/generation quotas may request a full refund within 7 calendar days of initial purchase.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-base font-bold text-white">3. Duplicate Charges &amp; Billing Errors</h2>
                <p>
                  If you experience an accidental duplicate charge, unauthorized billing, or a technical issue where
                  a verified Paystack payment failed to activate your subscription tier, we will resolve the tier
                  immediately or issue a full refund upon verification of your Paystack transaction reference.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-base font-bold text-white">4. How Refunds Are Processed</h2>
                <p>
                  Approved refunds are issued back to the original payment method via Paystack. Depending on your
                  South African bank, refunds typically reflect within 5–10 business days.
                </p>
              </section>

              <section className="space-y-3">
                <h2 className="text-base font-bold text-white">5. Support &amp; Response Times</h2>
                <p>
                  For billing, refund, or account support, email{' '}
                  <a href="mailto:support@stacfund.app" className="text-purple-400 hover:text-purple-300 underline">
                    support@stacfund.app
                  </a>{' '}
                  with your account email and Paystack reference. We respond to all billing requests within 1–2
                  South African business days (Monday–Friday, 08:00–17:00 SAST).
                </p>
              </section>
            </>
          )}

          <footer className="border-t border-white/10 pt-6 mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-400">
            <div>
              <p className="font-semibold text-slate-300">StacFund (South Africa)</p>
              <p>Proprietary Software · Operated from Johannesburg, Republic of South Africa</p>
            </div>
            <a
              href="mailto:support@stacfund.app"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-200 hover:text-white hover:bg-white/10 transition-colors w-fit"
            >
              <Mail size={14} />
              support@stacfund.app
            </a>
          </footer>
        </article>
      </main>
    </div>
  );
};

export default LegalPage;
