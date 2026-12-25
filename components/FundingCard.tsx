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
import { useDialogAccessibility } from '../utils/useDialogAccessibility';
import { useTheme } from '../src/context/ThemeContext';
import { CosmicCardBackdrop } from './ui/CosmicCardBackdrop';

interface InstitutionBadgeProps {
  opportunity: FundingOpportunityDb;
}

/**
 * Verified, non-corrupt official institution logos bundled in /public/assets/logos/hero/.
 * Matched by opportunity_id first, then by issuer_name keyword so Firestore-loaded
 * opportunities also resolve instantaneously without third-party hotlink failures.
 */
const VERIFIED_LOCAL_LOGO_BY_ID: Record<string, string> = {
  nyda_grant_001: '/assets/logos/hero/nyda.png',
  tia_seed_002: '/assets/logos/hero/tia.png',
  nef_general_004: '/assets/logos/hero/nef.png',
  idc_general_005: '/assets/logos/hero/idc.png',
  landbank_agri_006: '/assets/logos/hero/landbank.png',
  dbsa_infra_007: '/assets/logos/hero/dbsa.svg',
  ecdc_finance_008: '/assets/logos/hero/ecdc.png',
  gep_sme_009: '/assets/logos/hero/gep.png',
  ttf_tourism_016: '/assets/logos/hero/nef.png',
  bp_private_017: '/assets/logos/hero/businesspartners.png',
};

const VERIFIED_LOCAL_LOGO_KEYWORDS: Array<[RegExp, string]> = [
  [/\bnyda\b|national youth development/i, '/assets/logos/hero/nyda.png'],
  [/\btia\b|technology innovation agency/i, '/assets/logos/hero/tia.png'],
  [/\bnef\b|national empowerment fund/i, '/assets/logos/hero/nef.png'],
  [/\bidc\b|industrial development corp/i, '/assets/logos/hero/idc.png'],
  [/land\s*bank/i, '/assets/logos/hero/landbank.png'],
  [/\bdbsa\b|development bank of southern africa/i, '/assets/logos/hero/dbsa.svg'],
  [/\becdc\b|eastern cape development/i, '/assets/logos/hero/ecdc.png'],
  [/\bgep\b|gauteng enterprise propeller/i, '/assets/logos/hero/gep.png'],
  [/business\s*partners/i, '/assets/logos/hero/businesspartners.png'],
  [/\bdtic\b|trade,\s*industry/i, '/assets/logos/hero/dtic.jpg'],
  [/\bfnb\b|first\s*national\s*bank/i, '/assets/logos/hero/fnb.svg'],
  [/nedbank/i, '/assets/logos/hero/nedbank.svg'],
  [/standard\s*bank/i, '/assets/logos/hero/standardbank.png'],
  [/cashbuild/i, '/assets/logos/hero/cashbuild.svg'],
  [/build\s*it/i, '/assets/logos/hero/buildit.png'],
];

/** Paths known to be missing or corrupted in legacy seed records. */
const BROKEN_LOGO_PATTERN = /\/assets\/logos\/(inst_1[4-9]\d\.svg|hero\/(sefa|seda|aeci|casidra|dbsa|fnb|glencore|ithala|lewis|momentum|nampak|nedbank)\.png|ecdc_finance_008\.png)$/i;

/** Domains whose site favicon is a generic CMS/document placeholder rather than a brand logo. */
const SKIP_FAVICON_DOMAINS = new Set(['sedfa.org.za']);

const MONOGRAM_OVERRIDES: Record<string, string> = {
  kzn_youth_fund_2026_27: 'KZN',
  sedfa_peo_pele_youth_001: 'SDF',
  sefa_ecrda_blended_001: 'SFA',
  sefa_direct_003: 'SFA',
  ithala_kzn_010: 'ITH',
  leda_limpopo_011: 'LDA',
  nwdc_bridge_012: 'NWD',
  fdc_fs_013: 'FDC',
  mega_mppu_014: 'MGA',
  casidra_wc_015: 'CSD',
  intl_usaid_018: 'USA',
  inst_143: 'MMH',
  inst_144: 'GLN',
  inst_145: 'AMS',
  inst_146: 'NPL',
  inst_147: 'ASP',
  inst_148: 'BAT',
  inst_149: 'ITL',
  inst_150: 'RSL',
  inst_151: 'HYP',
  inst_152: 'VPF',
  inst_153: 'BLT',
  inst_154: 'LWS',
  inst_155: 'TRW',
  inst_156: 'PAR',
  inst_157: 'THR',
  inst_158: 'AEC',
  inst_159: 'MPC',
  inst_160: 'NMP',
  inst_161: 'QFD',
};

const CREST_PALETTES: Array<[string, string, string]> = [
  ['#1e134b', '#6d4aff', '#c4b5fd'],
  ['#101d4f', '#3b82f6', '#93c5fd'],
  ['#271157', '#8b5cf6', '#ddd6fe'],
  ['#161b4d', '#6366f1', '#a5b4fc'],
];

const getInstitutionMonogram = (opportunityId: string, issuerName: string): string => {
  if (MONOGRAM_OVERRIDES[opportunityId]) return MONOGRAM_OVERRIDES[opportunityId];
  const parenMatch = issuerName.match(/\(([A-Z]{2,4})\)/);
  if (parenMatch) return parenMatch[1].slice(0, 3);
  const stopWords = new Set(['of', 'the', 'and', 'for', 'south', 'africa', 'limited', 'group', 'holdings', 'pty', 'ltd']);
  const words = issuerName
    .split(/[^A-Za-z]+/)
    .filter((w) => w.length > 0 && !stopWords.has(w.toLowerCase()));
  if (words.length >= 2) {
    return (words[0][0] + words[1][0] + (words[2]?.[0] ?? '')).toUpperCase().slice(0, 3);
  }
  return (words[0] || issuerName || 'SF').slice(0, 2).toUpperCase();
};

const InstitutionBadge: React.FC<InstitutionBadgeProps> = React.memo(({ opportunity }) => {
  const [fallbackStage, setFallbackStage] = useState(0);
  const [imageReady, setImageReady] = useState(false);

  const domain = useMemo(() => {
    const parseHost = (raw?: string): string | null => {
      if (!raw) return null;
      const firstToken = raw.trim().split(/\s+/)[0];
      if (!firstToken) return null;
      try {
        return new URL(firstToken).hostname.replace(/^www\./i, '');
      } catch {
        return null;
      }
    };
    return parseHost(opportunity.source_url) || parseHost(opportunity.application_url);
  }, [opportunity.source_url, opportunity.application_url]);

  const candidates = useMemo(() => {
    const list: string[] = [];
    const verifiedById = VERIFIED_LOCAL_LOGO_BY_ID[opportunity.opportunity_id];
    if (verifiedById) {
      list.push(verifiedById);
    } else {
      const matchedKeyword = VERIFIED_LOCAL_LOGO_KEYWORDS.find(([re]) => re.test(opportunity.issuer_name || ''));
      if (matchedKeyword) list.push(matchedKeyword[1]);
    }

    if (
      opportunity.logo_url &&
      !BROKEN_LOGO_PATTERN.test(opportunity.logo_url) &&
      !opportunity.logo_url.includes('google.com/s2/favicons') &&
      !list.includes(opportunity.logo_url)
    ) {
      list.push(opportunity.logo_url);
    }

    if (domain && list.length === 0 && !SKIP_FAVICON_DOMAINS.has(domain.toLowerCase())) {
      list.push(`https://www.google.com/s2/favicons?domain=${domain}&sz=128`);
    }

    return list;
  }, [opportunity.opportunity_id, opportunity.issuer_name, opportunity.logo_url, domain]);

  const logoUrl = candidates[fallbackStage] ?? null;
  const monogram = useMemo(
    () => getInstitutionMonogram(opportunity.opportunity_id, opportunity.issuer_name || ''),
    [opportunity.opportunity_id, opportunity.issuer_name],
  );
  const [crestFrom, crestTo, crestRing] = useMemo(
    () => CREST_PALETTES[hashString(opportunity.opportunity_id) % CREST_PALETTES.length],
    [opportunity.opportunity_id],
  );
  const crestGradId = `crest-${opportunity.opportunity_id.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  useEffect(() => {
    setFallbackStage(0);
    setImageReady(false);
  }, [opportunity.opportunity_id]);

  const advanceCandidate = useCallback(() => {
    setImageReady(false);
    setFallbackStage((prev) => Math.min(prev + 1, candidates.length));
  }, [candidates.length]);

  const handleImageLoad = useCallback(
    (e: React.SyntheticEvent<HTMLImageElement>) => {
      const img = e.currentTarget;
      const isFaviconEndpoint = (logoUrl ?? '').includes('google.com/s2/favicons');
      // Google's s2/favicons returns a 16x16 generic grey globe icon with HTTP 200 when missing.
      if (img.naturalWidth === 0 || (isFaviconEndpoint && (img.naturalWidth <= 24 || img.naturalHeight <= 24))) {
        advanceCandidate();
        return;
      }
      setImageReady(true);
    },
    [logoUrl, advanceCandidate],
  );

  return (
    <span
      className={`relative w-[22px] h-[22px] rounded-md flex items-center justify-center overflow-hidden shrink-0 shadow-sm ${
        imageReady ? 'bg-white/95 ring-1 ring-white/30' : 'bg-[#0c0a22] ring-1 ring-violet-300/35'
      }`}
    >
      {/* Bespoke StacFund monogram crest stays visible until a verified high-res logo decodes */}
      {!imageReady && (
        <svg viewBox="0 0 24 24" width={22} height={22} aria-hidden="true" className="w-full h-full block">
          <defs>
            <linearGradient id={crestGradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={crestFrom} />
              <stop offset="100%" stopColor={crestTo} />
            </linearGradient>
          </defs>
          <rect width="24" height="24" rx="5" fill={`url(#${crestGradId})`} />
          <path d="M0 0H24L0 14Z" fill="#ffffff" fillOpacity="0.12" />
          <rect x="0.75" y="0.75" width="22.5" height="22.5" rx="4.5" fill="none" stroke={crestRing} strokeOpacity="0.4" strokeWidth="0.9" />
          <text
            x="12"
            y="12.6"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#ffffff"
            fontFamily="Plus Jakarta Sans, ui-sans-serif, system-ui, sans-serif"
            fontSize={monogram.length >= 3 ? '7.2' : '8.8'}
            fontWeight="800"
            letterSpacing="-0.03em"
          >
            {monogram}
          </text>
        </svg>
      )}
      {logoUrl && (
        <img
          src={logoUrl}
          alt=""
          loading="lazy"
          width={22}
          height={22}
          className={`w-full h-full object-contain p-[2px] ${imageReady ? 'block' : 'opacity-0 absolute inset-0'}`}
          onLoad={handleImageLoad}
          onError={advanceCandidate}
          referrerPolicy="no-referrer"
        />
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
      return 'text-violet-700 dark:text-violet-300';
    case FundingType.EQUITY:
      return 'text-purple-700 dark:text-purple-300';
    case FundingType.LOAN:
      return 'text-blue-700 dark:text-blue-300';
    case FundingType.COMPETITION:
      return 'text-indigo-700 dark:text-indigo-300';
    default:
      return 'text-violet-700 dark:text-violet-300';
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
  tabColorClass: string;
  shortLabel: string;
  tabLabel: string;
}

const getUrgencyIndicator = (opportunity: FundingOpportunityDb): UrgencyInfo => {
  if (opportunity.status === 'UPCOMING') {
    const expected = opportunity.expected_open_month || 'Soon';
    return {
      colorClass: 'text-indigo-700 dark:text-indigo-300',
      tabColorClass: 'text-indigo-200',
      shortLabel: `Opens ${expected}`,
      tabLabel: 'UPCOMING',
    };
  }

  if (opportunity.status === 'CLOSED') {
    return {
      colorClass: 'text-slate-600 dark:text-slate-400',
      tabColorClass: 'text-slate-300',
      shortLabel: 'Window closed',
      tabLabel: 'CLOSED',
    };
  }

  if (!opportunity.closing_date || opportunity.closing_date === 'Rolling' || opportunity.closing_date === 'Unknown') {
    return {
      colorClass: 'text-blue-700 dark:text-blue-300',
      tabColorClass: 'text-blue-200',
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
      colorClass: 'text-rose-700 dark:text-rose-300',
      tabColorClass: 'text-rose-200',
      shortLabel: `${hrs}h left`,
      tabLabel: `< ${hrs}H LEFT`,
    };
  }
  if (diffDays <= 7 && diffDays > 0) {
    return {
      colorClass: 'text-rose-700 dark:text-rose-300',
      tabColorClass: 'text-rose-200',
      shortLabel: `${diffDays}d left · Submit`,
      tabLabel: `${diffDays}D LEFT`,
    };
  }
  if (diffDays <= 21 && diffDays > 0) {
    return {
      colorClass: 'text-amber-800 dark:text-amber-300',
      tabColorClass: 'text-amber-200',
      shortLabel: `${diffDays}d left`,
      tabLabel: `${diffDays}D LEFT`,
    };
  }
  if (diffDays > 21) {
    return {
      colorClass: 'text-violet-700 dark:text-violet-300',
      tabColorClass: 'text-violet-200',
      shortLabel: `Closes ${closeDate.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' })}`,
      tabLabel: 'OPEN',
    };
  }
  return {
    colorClass: 'text-blue-700 dark:text-blue-300',
    tabColorClass: 'text-blue-200',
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
  const { resolvedTheme } = useTheme();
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

  const roadmapDialogRef = useDialogAccessibility<HTMLDivElement>({
    isOpen: showRoadmapModal,
    onClose: () => setShowRoadmapModal(false),
  });

  const shareDialogRef = useDialogAccessibility<HTMLDivElement>({
    isOpen: showShareModal,
    onClose: () => setShowShareModal(false),
  });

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
          colorClass: 'text-rose-700 dark:text-rose-300',
          summary: eligibilityReport.blockingReasons[0] || 'Does not meet one or more funder rules.',
        };
      }
      if (eligibilityReport.hasUnknowns) {
        return {
          short: 'Needs data',
          meta: 'CHECK FIT',
          colorClass: 'text-amber-800 dark:text-amber-300',
          summary: eligibilityReport.missingDataReasons[0] || 'Add missing profile fields to verify eligibility.',
        };
      }
      return {
        short: 'Eligible',
        meta: 'ELIGIBLE',
        colorClass: 'text-violet-700 dark:text-violet-300',
        summary: opportunity.eligibility_summary,
      };
    }
    if (matchReason) {
      return {
        short: 'Matched',
        meta: 'FIT',
        colorClass: 'text-blue-700 dark:text-blue-300',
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
        art: folderArt === 'none' ? undefined : folderArt,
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
    return { text: urgency.tabLabel, cls: urgency.tabColorClass };
  }, [matchScore, isNew, urgency]);

  const isElevated = folderOpen || menuOpen;

  return (
    <article
      className={`relative w-full flex flex-col items-center ${isElevated ? 'z-40' : 'z-10'}`}
      data-funding-card={opportunity.opportunity_id}
    >
      <GlassFolder
        label={opportunity.programme_name}
        tone={resolvedTheme}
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
              className={`font-mono text-xs font-bold uppercase tracking-[0.09em] truncate ${getTypeAccentClass(opportunity.funding_type)}`}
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
                  ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/15'
                  : 'text-slate-600 dark:text-slate-300/70 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-slate-200/70 dark:hover:bg-white/10'
              }`}
            >
              <Heart size={18} fill={isSaved ? 'currentColor' : 'none'} />
            </button>
          ) : null
        }
        frontContent={
          <>
            <div className="space-y-1">
              <h4 className="text-[15.5px] font-extrabold leading-[1.22] tracking-tight text-slate-950 dark:text-white line-clamp-2">
                {opportunity.programme_name}
              </h4>
              <p className="text-[12px] font-medium text-slate-700 dark:text-slate-300/80 flex items-center gap-1.5 min-w-0">
                <span className="truncate">{opportunity.issuer_name}</span>
                {opportunity.official_status && (
                  <ShieldCheck
                    size={13}
                    className="text-blue-700 dark:text-blue-400 shrink-0"
                    aria-label="Official Source Verified"
                  />
                )}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="text-[16px] font-black tracking-tight text-slate-950 dark:text-white tabular-nums leading-none">
                {amountRange}
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[10.5px] tracking-[0.02em] text-slate-700 dark:text-slate-300/75 truncate">
                {eligibilityStatus ? (
                  <span className={`font-semibold ${eligibilityStatus.colorClass}`}>
                    {eligibilityStatus.short}
                  </span>
                ) : (
                  <span className={`font-semibold ${urgency.colorClass}`}>{urgency.shortLabel}</span>
                )}
                <span aria-hidden="true" className="text-slate-500 dark:text-slate-400">
                  ·
                </span>
                <span className="truncate text-slate-600 dark:text-slate-400">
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
              className="absolute inset-0 bg-slate-950/60 dark:bg-black/80 backdrop-blur-md"
              onClick={() => setShowRoadmapModal(false)}
            />
            <div
              ref={roadmapDialogRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-label={`${opportunity.programme_name} preparation roadmap`}
              data-cosmic-scene="custom"
              className="sf-cosmic-card relative w-full sm:max-w-xl bg-white dark:bg-[#0a0b1a] border border-slate-200 dark:border-white/12 rounded-t-3xl sm:rounded-3xl p-6 sm:p-7 shadow-2xl max-h-[86vh] flex flex-col focus:outline-none"
            >
              <CosmicCardBackdrop variant="cassini-drift" intensity="subtle" scrim="top" phase={index} />
              <div className="w-10 h-1 bg-slate-300 dark:bg-white/15 rounded-full mx-auto mb-4 sm:hidden" aria-hidden="true" />
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10">
                <div className="min-w-0">
                  <p className="font-mono text-xs uppercase tracking-widest text-violet-700 dark:text-violet-300 font-semibold">
                    Preparation Roadmap · {opportunity.funding_type}
                  </p>
                  <h3 className="text-lg sm:text-xl font-black text-slate-950 dark:text-white mt-1 leading-snug">
                    {opportunity.programme_name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{opportunity.issuer_name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRoadmapModal(false)}
                  aria-label="Close preparation roadmap"
                  className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors shrink-0"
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
                          ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-300 dark:border-amber-500/30 text-amber-900 dark:text-amber-200'
                          : 'bg-violet-50 dark:bg-violet-500/10 border-violet-300 dark:border-violet-500/30 text-violet-900 dark:text-violet-200'
                        : 'bg-rose-50 dark:bg-rose-500/10 border-rose-300 dark:border-rose-500/30 text-rose-900 dark:text-rose-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-black uppercase tracking-wider text-xs mb-2">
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
                  <div className="bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/25 rounded-2xl p-4 flex gap-3">
                    <Info className="text-indigo-700 dark:text-indigo-300 shrink-0 mt-0.5" size={18} />
                    <div>
                      <h4 className="text-indigo-900 dark:text-indigo-200 text-xs font-black uppercase tracking-wider mb-1">
                        Preparation Phase
                      </h4>
                      <p className="text-xs text-indigo-800 dark:text-indigo-100/80 leading-relaxed">
                        You are preparing ahead of the window opening. Complete your vault documents so you can submit immediately once open.
                      </p>
                    </div>
                  </div>
                )}

                {opportunity.preparation_checklist && opportunity.preparation_checklist.length > 0 && (
                  <div className="p-4 bg-slate-50 dark:bg-white/[0.03] rounded-2xl border border-slate-200 dark:border-white/10">
                    <h4 className="text-xs font-black uppercase tracking-[0.16em] text-violet-700 dark:text-violet-300 mb-3 flex items-center gap-2">
                      <CheckCircle2 size={14} /> Preparation Checklist
                    </h4>
                    <ul className="space-y-2.5">
                      {opportunity.preparation_checklist.map((item, idx) => (
                        <li key={idx} className="flex gap-2.5 text-sm text-slate-800 dark:text-slate-200 leading-snug">
                          <span className="w-1.5 h-1.5 rounded-full bg-violet-600 dark:bg-violet-400 mt-2 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {opportunity.common_rejection_reasons && opportunity.common_rejection_reasons.length > 0 && (
                  <div className="p-4 bg-rose-50 dark:bg-rose-500/[0.06] rounded-2xl border border-rose-200 dark:border-rose-500/15">
                    <h4 className="text-xs font-black uppercase tracking-[0.16em] text-rose-700 dark:text-rose-400 mb-3 flex items-center gap-2">
                      <AlertTriangle size={14} /> Why Applications Fail
                    </h4>
                    <ul className="space-y-2.5">
                      {opportunity.common_rejection_reasons.map((item, idx) => (
                        <li key={idx} className="flex gap-2.5 text-sm text-rose-900 dark:text-rose-100/85 leading-snug">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-600 dark:bg-rose-400 mt-2 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <h4 className="text-xs font-black uppercase tracking-[0.16em] text-slate-600 dark:text-slate-400 mb-4 flex items-center gap-2">
                    <Info size={14} className="text-violet-700 dark:text-violet-400" /> Standard Process
                  </h4>
                  <div className="relative space-y-5 ml-2">
                    <div className="absolute left-[7px] top-2 bottom-2 w-0.5 bg-slate-200 dark:bg-white/10" />
                    {steps.map((step) => (
                      <div key={step.id} className="relative flex gap-3.5 items-start">
                        <div
                          className={`mt-1 w-4 h-4 rounded-full flex items-center justify-center z-10 ${
                            step.isCompleted
                              ? 'bg-violet-600 dark:bg-violet-500 shadow-[0_0_10px_rgba(139,92,246,0.45)]'
                              : 'bg-white dark:bg-[#16172a] border-2 border-slate-300 dark:border-white/15'
                          }`}
                        >
                          {step.isCompleted ? (
                            <CheckCircle2 size={10} className="text-white" />
                          ) : (
                            <span className="w-1 h-1 bg-slate-400 dark:bg-white/30 rounded-full" />
                          )}
                        </div>
                        <div>
                          <h5 className={`font-bold text-sm ${step.isCompleted ? 'text-slate-950 dark:text-white' : 'text-slate-800 dark:text-slate-300'}`}>
                            {step.label}
                          </h5>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{step.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={isClosed}
                  onClick={() => {
                    setShowRoadmapModal(false);
                    onStartApplication(opportunity.opportunity_id);
                  }}
                  className={`flex-1 min-h-[48px] font-black px-5 rounded-xl flex items-center justify-center gap-2 transition-all ${
                    isClosed
                      ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed'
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
                    className="min-h-[48px] px-4 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-300 dark:border-white/10 text-slate-900 dark:text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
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
              className="absolute inset-0 bg-slate-950/60 dark:bg-black/80 backdrop-blur-sm"
              onClick={() => setShowShareModal(false)}
            />
            <div
              ref={shareDialogRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-label="Share funding opportunity"
              data-cosmic-scene="custom"
              className="sf-cosmic-card relative bg-white dark:bg-[#0a0b1a] border border-slate-200 dark:border-white/12 rounded-3xl p-7 w-full max-w-sm shadow-2xl focus:outline-none"
            >
              <CosmicCardBackdrop variant="comet-hush" intensity="balanced" scrim="center" phase={index + 2} />
              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                aria-label="Close share dialog"
                className="absolute top-4 right-4 min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center hover:bg-slate-100 dark:hover:bg-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
              <div className="text-center mb-6 pt-2">
                <div className="w-14 h-14 rounded-2xl bg-violet-100 dark:bg-purple-500/15 text-violet-700 dark:text-purple-300 flex items-center justify-center mx-auto mb-3">
                  <Share2 size={26} />
                </div>
                <h3 className="text-lg font-black text-slate-950 dark:text-white mb-1">Share Opportunity</h3>
                <p className="text-slate-600 dark:text-slate-400 text-xs line-clamp-1">{opportunity.programme_name}</p>
              </div>
              <div className="space-y-3">
                <a
                  href={whatsappShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[52px] flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-emerald-50 dark:bg-[#25D366]/10 border border-emerald-300 dark:border-[#25D366]/25 hover:bg-emerald-100 dark:hover:bg-[#25D366]/20 text-emerald-800 dark:text-[#25D366] font-bold text-sm transition-colors"
                >
                  <span className="p-2 rounded-lg bg-[#25D366] text-white">
                    <MessageCircle size={18} />
                  </span>
                  Share to WhatsApp
                </a>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full min-h-[52px] flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-950 dark:text-white font-bold text-sm transition-colors"
                >
                  <span className="p-2 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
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
