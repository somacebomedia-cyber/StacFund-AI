// components/FundingCard.tsx
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { FundingOpportunityDb, FundingType, RoadmapStep } from '../types';
import {
  Heart,
  CheckCircle2,
  Share2,
  Copy,
  MessageCircle,
  X,
  ArrowUpRight,
  Info,
  Download,
  ShieldCheck,
  AlertTriangle,
  ChevronRight,
} from 'lucide-react';
import type { EligibilityResult } from '../services/eligibilityEngine';
import GlassFolder, {
  type ArtRecipe,
  type FolderArt,
  type FolderFile,
  type FolderMenuItem,
  hashString,
} from './ui/glass-folder-cards';

interface InstitutionBadgeProps {
  opportunity: FundingOpportunityDb;
}

const InstitutionBadge: React.FC<InstitutionBadgeProps> = React.memo(({ opportunity }) => {
  const [fallbackStage, setFallbackStage] = useState(0);

  const domain = useMemo(() => {
    try {
      if (opportunity.source_url) return new URL(opportunity.source_url).hostname.replace('www.', '');
      if (opportunity.application_url) return new URL(opportunity.application_url).hostname.replace('www.', '');
    } catch {
      return null;
    }
    return null;
  }, [opportunity.source_url, opportunity.application_url]);

  const candidates = useMemo(() => {
    const list: string[] = [];
    if (opportunity.logo_url) list.push(opportunity.logo_url);
    if (domain) list.push(`https://www.google.com/s2/favicons?domain=${domain}&sz=128`);
    list.push(`/assets/logos/${opportunity.opportunity_id}.svg`);
    list.push(`/assets/logos/${opportunity.opportunity_id}.png`);
    return list;
  }, [opportunity.logo_url, opportunity.opportunity_id, domain]);

  const logoUrl = candidates[fallbackStage] ?? null;

  useEffect(() => {
    setFallbackStage(0);
  }, [opportunity.opportunity_id]);

  return (
    <span className="w-[22px] h-[22px] rounded-md flex items-center justify-center overflow-hidden shrink-0 bg-white/95 shadow-sm ring-1 ring-white/25">
      {logoUrl ? (
        <img
          src={logoUrl}
          alt=""
          loading="lazy"
          width={22}
          height={22}
          className="w-full h-full object-contain p-[2px]"
          onError={() => setFallbackStage((prev) => Math.min(prev + 1, candidates.length))}
          referrerPolicy="no-referrer"
        />
      ) : (
        <span className="text-[9px] font-black text-slate-900 leading-none">
          {(opportunity.issuer_name || '?').substring(0, 2).toUpperCase()}
        </span>
      )}
    </span>
  );
});

const getRoadmap = (type: string | FundingType): RoadmapStep[] => {
  const baseSteps: RoadmapStep[] = [
    { id: '1', label: 'Profile Completion', isCompleted: true, description: 'Verify business details and owner info.' },
    { id: '2', label: 'Document Verification', isCompleted: false, description: 'Upload ID, CIPC, and Tax docs.' },
  ];

  switch (type) {
    case FundingType.GRANT:
      return [
        ...baseSteps,
        { id: '3', label: 'Impact Analysis', isCompleted: false, description: 'Describe the social or economic impact.' },
        { id: '4', label: 'Compliance Check', isCompleted: false, description: 'Verify alignment with grant mandates.' },
      ];
    case FundingType.LOAN:
      return [
        ...baseSteps,
        { id: '3', label: 'Credit Assessment', isCompleted: false, description: 'Analyze creditworthiness and repayment.' },
        { id: '4', label: 'Collateral Review', isCompleted: false, description: 'Verify business assets or guarantees.' },
      ];
    case FundingType.EQUITY:
      return [
        ...baseSteps,
        { id: '3', label: 'Pitch Deck Review', isCompleted: false, description: 'Expert evaluation of business model.' },
        { id: '4', label: 'Due Diligence', isCompleted: false, description: 'Deep dive into financials and legal.' },
      ];
    default:
      return [...baseSteps, { id: '3', label: 'Submission', isCompleted: false, description: 'Final review and send.' }];
  }
};

const FOLDER_RECIPES: Record<'grant' | 'loan' | 'equity' | 'competition' | 'hybrid', ArtRecipe> = {
  grant: {
    style: 'marble',
    colors: ['#060514', '#1d144a', '#5b3df0', '#231957', '#8b5cf6', '#c4b5fd'],
    scale: 0.68,
    warp: 3.1,
    angle: 1.9,
    gloss: 0.48,
    veins: 0.42,
  },
  loan: {
    style: 'streak',
    colors: ['#050816', '#102052', '#2563eb', '#131d47', '#3b82f6', '#93c5fd'],
    scale: 0.72,
    warp: 1.7,
    angle: -0.55,
    gloss: 0.36,
    veins: 0.14,
  },
  equity: {
    style: 'marble',
    colors: ['#090516', '#2e1065', '#7c3aed', '#1e1042', '#a78bfa', '#ddd6fe'],
    scale: 0.7,
    warp: 3.3,
    angle: 0.75,
    gloss: 0.5,
    veins: 0.4,
  },
  competition: {
    style: 'marble',
    colors: ['#070718', '#1e1b4b', '#4f46e5', '#171544', '#6366f1', '#a5b4fc'],
    scale: 0.66,
    warp: 3.0,
    angle: -0.45,
    gloss: 0.46,
    veins: 0.44,
  },
  hybrid: {
    style: 'streak',
    colors: ['#050514', '#261a5e', '#6d4aff', '#162459', '#3b82f6', '#a78bfa'],
    scale: 0.7,
    warp: 1.6,
    angle: -0.4,
    gloss: 0.34,
    veins: 0.12,
  },
};

const getFolderArt = (type: string | FundingType): FolderArt => {
  switch (type) {
    case FundingType.GRANT:
      return FOLDER_RECIPES.grant;
    case FundingType.LOAN:
      return FOLDER_RECIPES.loan;
    case FundingType.EQUITY:
      return FOLDER_RECIPES.equity;
    case FundingType.COMPETITION:
      return FOLDER_RECIPES.competition;
    default:
      return FOLDER_RECIPES.hybrid;
  }
};

const getTypeAccentClass = (type: string | FundingType): string => {
  switch (type) {
    case FundingType.GRANT:
      return 'text-violet-300';
    case FundingType.EQUITY:
      return 'text-purple-300';
    case FundingType.LOAN:
      return 'text-blue-300';
    case FundingType.COMPETITION:
      return 'text-indigo-300';
    default:
      return 'text-violet-300';
  }
};

const formatZarCompact = (amount: number): string => {
  if (!Number.isFinite(amount) || amount <= 0) return 'R0';
  if (amount >= 1_000_000) {
    const m = amount / 1_000_000;
    return `R${Number.isInteger(m) ? m : m.toFixed(1)}M`;
  }
  if (amount >= 10_000) {
    const k = amount / 1_000;
    return `R${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `R${amount.toLocaleString('en-ZA')}`;
};

const formatAmountRange = (min: number, max: number): string => {
  if ((!min || min <= 0) && (!max || max <= 0)) return 'Amount varies';
  if (!min || min <= 0) return `Up to ${formatZarCompact(max)}`;
  if (!max || max <= 0 || max === min) return formatZarCompact(min);
  return `${formatZarCompact(min)} – ${formatZarCompact(max)}`;
};

interface UrgencyInfo {
  colorClass: string;
  shortLabel: string;
  tabLabel: string;
}

const getUrgencyIndicator = (opportunity: FundingOpportunityDb): UrgencyInfo => {
  if (opportunity.status === 'UPCOMING') {
    const expected = opportunity.expected_open_month || 'Soon';
    return {
      colorClass: 'text-indigo-300',
      shortLabel: `Opens ${expected}`,
      tabLabel: 'UPCOMING',
    };
  }

  if (opportunity.status === 'CLOSED') {
    return {
      colorClass: 'text-slate-400',
      shortLabel: 'Window closed',
      tabLabel: 'CLOSED',
    };
  }

  if (!opportunity.closing_date || opportunity.closing_date === 'Rolling' || opportunity.closing_date === 'Unknown') {
    return {
      colorClass: 'text-blue-300',
      shortLabel: 'Rolling · Open',
      tabLabel: 'OPEN NOW',
    };
  }

  const closeDate = new Date(opportunity.closing_date);
  const diffTime = closeDate.getTime() - Date.now();
  const diffHours = diffTime / (1000 * 60 * 60);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffHours <= 48 && diffHours > 0) {
    const hrs = Math.max(1, Math.round(diffHours));
    return {
      colorClass: 'text-rose-300',
      shortLabel: `${hrs}h left`,
      tabLabel: `< ${hrs}H LEFT`,
    };
  }
  if (diffDays <= 7 && diffDays > 0) {
    return {
      colorClass: 'text-rose-300',
      shortLabel: `${diffDays}d left · Submit`,
      tabLabel: `${diffDays}D LEFT`,
    };
  }
  if (diffDays <= 21 && diffDays > 0) {
    return {
      colorClass: 'text-amber-300',
      shortLabel: `${diffDays}d left`,
      tabLabel: `${diffDays}D LEFT`,
    };
  }
  if (diffDays > 21) {
    return {
      colorClass: 'text-violet-300',
      shortLabel: `Closes ${closeDate.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' })}`,
      tabLabel: 'OPEN',
    };
  }
  return {
    colorClass: 'text-blue-300',
    shortLabel: 'Open',
    tabLabel: 'OPEN',
  };
};

export interface FundingCardProps {
  opportunity: FundingOpportunityDb;
  onViewDetails: (id: string) => void;
  onStartApplication: (id: string) => void;
  onDownloadForm?: (id: string) => void;
  isSaved?: boolean;
  onToggleSave?: (id: string) => void;
  matchScore?: number;
  /** Hard-rule eligibility breakdown. When present, the card shows eligibility status and full reasons in the readiness drawer. */
  eligibilityReport?: EligibilityResult;
  /** Optional one-line reason from the matching engine (used when eligibilityReport is absent). */
  matchReason?: string;
  /** Optional stagger index for entrance animation. */
  index?: number;
}

const FundingCard: React.FC<FundingCardProps> = ({
  opportunity,
  onViewDetails,
  onStartApplication,
  isSaved = false,
  onToggleSave,
  matchScore,
  eligibilityReport,
  matchReason,
  index = 0,
}) => {
  const [folderOpen, setFolderOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showRoadmapModal, setShowRoadmapModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!showRoadmapModal && !showShareModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowRoadmapModal(false);
        setShowShareModal(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [showRoadmapModal, showShareModal]);

  const handleCopyLink = useCallback(async () => {
    const link = `${window.location.origin}/?oppId=${opportunity.opportunity_id}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted iframe context
    }
  }, [opportunity.opportunity_id]);

  const whatsappShareUrl = useMemo(() => {
    const link = typeof window !== 'undefined' ? `${window.location.origin}/?oppId=${opportunity.opportunity_id}` : '';
    const text = `Check out this funding opportunity: ${opportunity.programme_name} by ${opportunity.issuer_name}. Range: ${formatAmountRange(opportunity.amount_min, opportunity.amount_max)}. ${link}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }, [opportunity.opportunity_id, opportunity.programme_name, opportunity.issuer_name, opportunity.amount_min, opportunity.amount_max]);

  const officialFormUrl = useMemo(() => {
    if (opportunity.pdf_form_url) return opportunity.pdf_form_url;
    if (opportunity.application_url && opportunity.application_url !== 'N/A' && opportunity.application_url !== '') {
      return opportunity.application_url;
    }
    return opportunity.source_url;
  }, [opportunity.pdf_form_url, opportunity.application_url, opportunity.source_url]);

  const steps = useMemo(() => getRoadmap(opportunity.funding_type), [opportunity.funding_type]);
  const isNew = useMemo(
    () => new Date(opportunity.last_verified_at) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    [opportunity.last_verified_at],
  );
  const urgency = useMemo(
    () => getUrgencyIndicator(opportunity),
    [opportunity.status, opportunity.expected_open_month, opportunity.closing_date],
  );
  const folderArt = useMemo(() => getFolderArt(opportunity.funding_type), [opportunity.funding_type]);
  // Pool seeds to 1..3 per funding type so canvases stay cached across the list
  const artSeed = useMemo(() => (hashString(opportunity.opportunity_id) % 3) + 1, [opportunity.opportunity_id]);
  const amountRange = useMemo(
    () => formatAmountRange(opportunity.amount_min, opportunity.amount_max),
    [opportunity.amount_min, opportunity.amount_max],
  );

  const isClosed = opportunity.status === 'CLOSED';
  const primaryActionLabel =
    opportunity.status === 'UPCOMING'
      ? 'Prepare Application'
      : isClosed
        ? 'Window Closed'
        : 'Start Application';

  const eligibilityStatus = useMemo(() => {
    if (eligibilityReport) {
      if (!eligibilityReport.eligible) {
        return {
          short: 'Not eligible',
          meta: 'BLOCKED',
          colorClass: 'text-rose-300',
          summary: eligibilityReport.blockingReasons[0] || 'Does not meet one or more funder rules.',
        };
      }
      if (eligibilityReport.hasUnknowns) {
        return {
          short: 'Needs data',
          meta: 'CHECK FIT',
          colorClass: 'text-amber-300',
          summary: eligibilityReport.missingDataReasons[0] || 'Add missing profile fields to verify eligibility.',
        };
      }
      return {
        short: 'Eligible',
        meta: 'ELIGIBLE',
        colorClass: 'text-violet-300',
        summary: opportunity.eligibility_summary,
      };
    }
    if (matchReason) {
      return {
        short: 'Matched',
        meta: 'FIT',
        colorClass: 'text-blue-300',
        summary: matchReason,
      };
    }
    return null;
  }, [eligibilityReport, matchReason, opportunity.eligibility_summary]);

  const folderFiles = useMemo<FolderFile[]>(() => {
    const checklistCount = opportunity.preparation_checklist?.length || steps.length;
    return [
      {
        name: opportunity.pdf_form_url ? 'Official PDF Form' : 'Official Source',
        meta: opportunity.pdf_form_url ? 'PDF ↗' : 'PORTAL ↗',
        href: officialFormUrl || opportunity.source_url,
        external: true,
      },
      {
        name: 'Prep Roadmap',
        meta: `${checklistCount} STEPS`,
      },
      {
        name: 'Eligibility & Brief',
        meta: eligibilityStatus?.meta || 'DETAILS',
      },
      {
        name: primaryActionLabel,
        meta: isClosed ? 'CLOSED' : 'LAUNCH →',
        art: folderArt,
        disabled: isClosed,
      },
    ];
  }, [
    opportunity.pdf_form_url,
    opportunity.source_url,
    opportunity.preparation_checklist,
    officialFormUrl,
    steps.length,
    eligibilityStatus,
    primaryActionLabel,
    isClosed,
    folderArt,
  ]);

  const handleFileSelect = useCallback(
    (_file: FolderFile, fileIndex: number) => {
      if (fileIndex === 0) {
        // External link handled natively by <a>
        setFolderOpen(false);
        return;
      }
      setFolderOpen(false);
      if (fileIndex === 1) {
        setShowRoadmapModal(true);
      } else if (fileIndex === 2) {
        onViewDetails(opportunity.opportunity_id);
      } else if (fileIndex === 3 && !isClosed) {
        onStartApplication(opportunity.opportunity_id);
      }
    },
    [isClosed, onStartApplication, onViewDetails, opportunity.opportunity_id],
  );

  const menuItems = useMemo<FolderMenuItem[]>(() => {
    const items: FolderMenuItem[] = [
      {
        label: primaryActionLabel,
        disabled: isClosed,
        onSelect: () => {
          setFolderOpen(false);
          onStartApplication(opportunity.opportunity_id);
        },
      },
      {
        label: 'View Full Details',
        onSelect: () => {
          setFolderOpen(false);
          onViewDetails(opportunity.opportunity_id);
        },
      },
      {
        label: 'Preparation Roadmap',
        onSelect: () => {
          setFolderOpen(false);
          setShowRoadmapModal(true);
        },
      },
    ];

    if (officialFormUrl) {
      items.push({
        label: opportunity.pdf_form_url ? 'Official PDF Form ↗' : 'Official Form ↗',
        href: officialFormUrl,
        external: true,
      });
    }

    if (opportunity.source_url && opportunity.source_url !== officialFormUrl) {
      items.push({
        label: 'Official Source ↗',
        href: opportunity.source_url,
        external: true,
      });
    }

    if (onToggleSave) {
      items.push({
        label: isSaved ? 'Remove from Saved' : 'Save Opportunity',
        onSelect: () => onToggleSave(opportunity.opportunity_id),
      });
    }

    items.push({
      label: 'Share Opportunity',
      onSelect: () => setShowShareModal(true),
    });

    return items;
  }, [
    primaryActionLabel,
    isClosed,
    onStartApplication,
    onViewDetails,
    opportunity.opportunity_id,
    opportunity.pdf_form_url,
    opportunity.source_url,
    officialFormUrl,
    onToggleSave,
    isSaved,
  ]);

  const backTabText = useMemo(() => {
    if (matchScore !== undefined) {
      return { text: `${matchScore}% MATCH`, cls: 'text-violet-200' };
    }
    if (isNew) {
      return { text: 'FEATURED', cls: 'text-violet-200' };
    }
    return { text: urgency.tabLabel, cls: urgency.colorClass };
  }, [matchScore, isNew, urgency]);

  const isElevated = folderOpen || menuOpen;

  return (
    <article
      className={`relative w-full flex flex-col items-center ${isElevated ? 'z-40' : 'z-10'}`}
      data-funding-card={opportunity.opportunity_id}
    >
      <GlassFolder
        label={opportunity.programme_name}
        tone="dark"
        art={folderArt}
        seed={artSeed}
        action="more"
        responsive
        minWidth={280}
        maxWidth={368}
        appear
        appearDelay={Math.min(index, 6) * 55}
        open={folderOpen}
        onOpenChange={setFolderOpen}
        onMenuOpenChange={setMenuOpen}
        files={folderFiles}
        onFileSelect={handleFileSelect}
        menu={menuItems}
        ariaLabel={`${folderOpen ? 'Close' : 'Open'} ${opportunity.programme_name} funding folder`}
        backTabContent={
          <span
            className={`font-mono text-[10.5px] font-bold tracking-[0.08em] uppercase tabular-nums drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] truncate ${backTabText.cls}`}
          >
            {backTabText.text}
          </span>
        }
        frontTabContent={
          <>
            <InstitutionBadge opportunity={opportunity} />
            <span
              className={`font-mono text-[10px] font-bold uppercase tracking-[0.09em] truncate ${getTypeAccentClass(opportunity.funding_type)}`}
            >
              {opportunity.funding_type}
            </span>
          </>
        }
        frontTopRight={
          onToggleSave ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave(opportunity.opportunity_id);
              }}
              aria-label={isSaved ? 'Remove from saved opportunities' : 'Save opportunity'}
              title={isSaved ? 'Saved' : 'Save opportunity'}
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                isSaved
                  ? 'text-rose-400 hover:bg-rose-500/15'
                  : 'text-slate-300/70 hover:text-rose-300 hover:bg-white/10'
              }`}
            >
              <Heart size={18} fill={isSaved ? 'currentColor' : 'none'} />
            </button>
          ) : null
        }
        frontContent={
          <>
            <div className="space-y-1">
              <h4 className="text-[15.5px] font-extrabold leading-[1.22] tracking-tight text-white line-clamp-2">
                {opportunity.programme_name}
              </h4>
              <p className="text-[12px] font-medium text-slate-300/80 flex items-center gap-1.5 min-w-0">
                <span className="truncate">{opportunity.issuer_name}</span>
                {opportunity.official_status && (
                  <ShieldCheck
                    size={13}
                    className="text-blue-400 shrink-0"
                    aria-label="Official Source Verified"
                  />
                )}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="text-[16px] font-black tracking-tight text-white tabular-nums leading-none">
                {amountRange}
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[10.5px] tracking-[0.02em] text-slate-300/75 truncate">
                {eligibilityStatus ? (
                  <span className={`font-semibold ${eligibilityStatus.colorClass}`}>
                    {eligibilityStatus.short}
                  </span>
                ) : (
                  <span className={`font-semibold ${urgency.colorClass}`}>{urgency.shortLabel}</span>
                )}
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <span className="truncate text-slate-400">
                  {folderOpen ? 'Pick a sheet above' : 'Tap to open'}
                </span>
              </div>
            </div>
          </>
        }
      />

      {/* Preparation Roadmap & Eligibility Drawer / Modal */}
      {showRoadmapModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[140] flex items-end sm:items-center justify-center p-0 sm:p-6">
            <div
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
              onClick={() => setShowRoadmapModal(false)}
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`${opportunity.programme_name} preparation roadmap`}
              className="relative w-full sm:max-w-xl bg-[#0a0b1a] border border-white/12 rounded-t-3xl sm:rounded-3xl p-6 sm:p-7 shadow-2xl max-h-[86vh] flex flex-col"
            >
              <div className="w-10 h-1 bg-white/15 rounded-full mx-auto mb-4 sm:hidden" aria-hidden="true" />
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] uppercase tracking-widest text-violet-300 font-semibold">
                    Preparation Roadmap · {opportunity.funding_type}
                  </p>
                  <h3 className="text-lg sm:text-xl font-black text-white mt-1 leading-snug">
                    {opportunity.programme_name}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">{opportunity.issuer_name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRoadmapModal(false)}
                  aria-label="Close preparation roadmap"
                  className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="overflow-y-auto py-5 space-y-6 pr-1">
                {eligibilityReport && (
                  <div
                    className={`rounded-2xl p-4 border text-xs ${
                      eligibilityReport.eligible
                        ? eligibilityReport.hasUnknowns
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                          : 'bg-violet-500/10 border-violet-500/30 text-violet-200'
                        : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-black uppercase tracking-wider text-[11px] mb-2">
                      {eligibilityReport.eligible ? (
                        eligibilityReport.hasUnknowns ? (
                          <>
                            <AlertTriangle size={14} /> Eligible — missing profile data
                          </>
                        ) : (
                          <>
                            <CheckCircle2 size={14} /> Eligible based on your profile
                          </>
                        )
                      ) : (
                        <>
                          <X size={14} /> Not eligible
                        </>
                      )}
                    </div>
                    {eligibilityReport.blockingReasons.length > 0 && (
                      <ul className="space-y-1 text-xs leading-relaxed">
                        {eligibilityReport.blockingReasons.map((reason, idx) => (
                          <li key={`b-${idx}`}>• {reason}</li>
                        ))}
                      </ul>
                    )}
                    {eligibilityReport.missingDataReasons.length > 0 && (
                      <ul className="space-y-1 text-xs leading-relaxed mt-1.5 opacity-90">
                        {eligibilityReport.missingDataReasons.map((reason, idx) => (
                          <li key={`u-${idx}`}>• {reason}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {opportunity.status === 'UPCOMING' && (
                  <div className="bg-indigo-500/10 border border-indigo-500/25 rounded-2xl p-4 flex gap-3">
                    <Info className="text-indigo-300 shrink-0 mt-0.5" size={18} />
                    <div>
                      <h4 className="text-indigo-200 text-xs font-black uppercase tracking-wider mb-1">
                        Preparation Phase
                      </h4>
                      <p className="text-xs text-indigo-100/80 leading-relaxed">
                        You are preparing ahead of the window opening. Complete your vault documents so you can submit immediately once open.
                      </p>
                    </div>
                  </div>
                )}

                {opportunity.preparation_checklist && opportunity.preparation_checklist.length > 0 && (
                  <div className="p-4 bg-white/[0.03] rounded-2xl border border-white/10">
                    <h4 className="text-[11px] font-black uppercase tracking-[0.16em] text-violet-300 mb-3 flex items-center gap-2">
                      <CheckCircle2 size={14} /> Preparation Checklist
                    </h4>
                    <ul className="space-y-2.5">
                      {opportunity.preparation_checklist.map((item, idx) => (
                        <li key={idx} className="flex gap-2.5 text-sm text-slate-200 leading-snug">
                          <span className="w-1.5 h-1.5 rounded-full bg-violet-400 mt-2 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {opportunity.common_rejection_reasons && opportunity.common_rejection_reasons.length > 0 && (
                  <div className="p-4 bg-rose-500/[0.06] rounded-2xl border border-rose-500/15">
                    <h4 className="text-[11px] font-black uppercase tracking-[0.16em] text-rose-400 mb-3 flex items-center gap-2">
                      <AlertTriangle size={14} /> Why Applications Fail
                    </h4>
                    <ul className="space-y-2.5">
                      {opportunity.common_rejection_reasons.map((item, idx) => (
                        <li key={idx} className="flex gap-2.5 text-sm text-rose-100/85 leading-snug">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-400 mt-2 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <h4 className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-400 mb-4 flex items-center gap-2">
                    <Info size={14} className="text-violet-400" /> Standard Process
                  </h4>
                  <div className="relative space-y-5 ml-2">
                    <div className="absolute left-[7px] top-2 bottom-2 w-0.5 bg-white/10" />
                    {steps.map((step) => (
                      <div key={step.id} className="relative flex gap-3.5 items-start">
                        <div
                          className={`mt-1 w-4 h-4 rounded-full flex items-center justify-center z-10 ${
                            step.isCompleted
                              ? 'bg-violet-500 shadow-[0_0_10px_rgba(139,92,246,0.45)]'
                              : 'bg-[#16172a] border-2 border-white/15'
                          }`}
                        >
                          {step.isCompleted ? (
                            <CheckCircle2 size={10} className="text-white" />
                          ) : (
                            <span className="w-1 h-1 bg-white/30 rounded-full" />
                          )}
                        </div>
                        <div>
                          <h5 className={`font-bold text-sm ${step.isCompleted ? 'text-white' : 'text-slate-300'}`}>
                            {step.label}
                          </h5>
                          <p className="text-xs text-slate-400 mt-0.5">{step.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={isClosed}
                  onClick={() => {
                    setShowRoadmapModal(false);
                    onStartApplication(opportunity.opportunity_id);
                  }}
                  className={`flex-1 min-h-[48px] font-black px-5 rounded-xl flex items-center justify-center gap-2 transition-all ${
                    isClosed
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : 'sf-dither-btn sf-dither-primary text-white active:scale-[0.98]'
                  }`}
                >
                  {primaryActionLabel} <ChevronRight size={18} className="sf-dither-arrow" />
                </button>
                {officialFormUrl && (
                  <a
                    href={officialFormUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[48px] px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    {opportunity.pdf_form_url ? <Download size={16} /> : <ArrowUpRight size={16} />}
                    {opportunity.pdf_form_url ? 'PDF Form' : 'Official Portal'}
                  </a>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Share Modal */}
      {showShareModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-5">
            <div
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
              onClick={() => setShowShareModal(false)}
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Share funding opportunity"
              className="relative bg-[#0a0b1a] border border-white/12 rounded-3xl p-7 w-full max-w-sm shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                aria-label="Close share dialog"
                className="absolute top-4 right-4 min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
              <div className="text-center mb-6 pt-2">
                <div className="w-14 h-14 rounded-2xl bg-purple-500/15 text-purple-300 flex items-center justify-center mx-auto mb-3">
                  <Share2 size={26} />
                </div>
                <h3 className="text-lg font-black text-white mb-1">Share Opportunity</h3>
                <p className="text-slate-400 text-xs line-clamp-1">{opportunity.programme_name}</p>
              </div>
              <div className="space-y-3">
                <a
                  href={whatsappShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[52px] flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-[#25D366]/10 border border-[#25D366]/25 hover:bg-[#25D366]/20 text-[#25D366] font-bold text-sm transition-colors"
                >
                  <span className="p-2 rounded-lg bg-[#25D366] text-white">
                    <MessageCircle size={18} />
                  </span>
                  Share to WhatsApp
                </a>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full min-h-[52px] flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold text-sm transition-colors"
                >
                  <span className="p-2 rounded-lg bg-slate-800 text-slate-300">
                    <Copy size={18} />
                  </span>
                  {copied ? 'Copied to Clipboard!' : 'Copy Opportunity Link'}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </article>
  );
};

export default React.memo(FundingCard);
