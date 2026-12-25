// utils/stacfundGuideData.ts
// Structured, typed content for the "What Does StacFund Do for Me?" customer guide
// and pain-point FAQ page. Shared across guest and authenticated views.

export type AudienceTrack = 'smme' | 'ngo';

export type WorkspaceTarget =
  | 'documents'
  | 'needs'
  | 'funding'
  | 'tools'
  | 'applications'
  | 'profile';

export interface AudienceStepVariant {
  summary: string;
  aiAction: string;
  deliverables: string[];
  exampleContext: string;
}

export interface GuideStep {
  number: string;
  id: string;
  title: string;
  stageLabel: string;
  workspaceTarget: WorkspaceTarget;
  workspaceActionLabel: string;
  smme: AudienceStepVariant;
  ngo: AudienceStepVariant;
}

export interface ComparisonRow {
  dimension: string;
  before: string;
  withStacFund: string;
}

export interface BoundaryColumn {
  does: {
    title: string;
    detail: string;
  }[];
  doesNot: {
    title: string;
    detail: string;
  }[];
}

export interface TrustPillar {
  title: string;
  detail: string;
}

export type FaqTopicId =
  | 'all'
  | 'eligibility'
  | 'documents'
  | 'ai'
  | 'billing'
  | 'edge_cases';

export interface FaqTopic {
  id: FaqTopicId;
  label: string;
  description: string;
}

export interface FaqItem {
  id: string;
  topic: Exclude<FaqTopicId, 'all'>;
  question: string;
  answer: string;
  highlightNote?: string;
}

export const AUDIENCE_META: Record<
  AudienceTrack,
  {
    label: string;
    shortLabel: string;
    headlineNote: string;
    sampleFunders: string;
  }
> = {
  smme: {
    label: 'SMMEs & Startups',
    shortLabel: 'SMME & Startup',
    headlineNote:
      'Tailored for South African sole proprietors, Pty (Ltd) companies, youth founders, and growth-stage SMMEs.',
    sampleFunders: 'NYDA · SEDFA · IDC · NEF · dtic · FNB · Standard Bank · Nedbank',
  },
  ngo: {
    label: 'NGOs & NPOs',
    shortLabel: 'NGO & NPO',
    headlineNote:
      'Tailored for registered NPOs, NPCs, community trusts, PBOs, and social enterprises applying for grants and CSI.',
    sampleFunders: 'DSD · National Lotteries · Corporate CSI · DBSA · Impact Foundations',
  },
};

export const GUIDE_STEPS: GuideStep[] = [
  {
    number: '01.',
    id: 'vault',
    title: 'Build your profile and upload compliance docs once',
    stageLabel: 'Setup · 5 minutes',
    workspaceTarget: 'documents',
    workspaceActionLabel: 'Open Documents Vault',
    smme: {
      summary:
        'Instead of hunting through WhatsApp chats, emails, and USB sticks every time a grant opens, you capture your company details and store core documents once in your encrypted Documents Vault.',
      aiAction:
        'StacFund structures your business profile (sector, province, turnover, B-BBEE level, ownership demographics, and funding need) so every downstream match and AI draft uses accurate facts about your company.',
      deliverables: [
        'Central vault for CIPC registration (COR14.3), SARS Tax Clearance / PIN, B-BBEE affidavit, ID copies, and bank confirmation letter',
        'Single reusable company profile linked to all AI tools and form fillers',
        'Expiry and missing-file visibility before a deadline hits',
      ],
      exampleContext: 'e.g. Youth-owned Gauteng Pty (Ltd) seeking R250k equipment & working capital',
    },
    ngo: {
      summary:
        'Stop digging up signed constitutions and governance letters every quarter. Store your organisation profile and governance records once in a single vault ready for CSI and donor calls.',
      aiAction:
        'StacFund maps your mission, beneficiary reach, province, NPO/PBO registration status, and programme budget so grants and proposals stay aligned with your real impact metrics.',
      deliverables: [
        'Central vault for DSD NPO certificate, MOI / Constitution, SARS PBO & Section 18A letter, board list, and audited financials',
        'Reusable organisation profile powering proposals, budgets, and impact decks',
        'Instant visibility into missing governance documents before applying',
      ],
      exampleContext: 'e.g. Registered Eastern Cape Youth NPO seeking R500k programme grant',
    },
  },
  {
    number: '02.',
    id: 'readiness',
    title: 'Spot compliance gaps before a funder rejects you',
    stageLabel: 'Compliance Check · Automatic',
    workspaceTarget: 'needs',
    workspaceActionLabel: 'Open Compliance & Needs',
    smme: {
      summary:
        'Most South African funding applications are disqualified on technicalities—an expired tax PIN, missing B-BBEE sworn affidavit, or mismatched CIPC status—before anyone reads the business idea.',
      aiAction:
        'StacFund calculates a live Funding Readiness Score against local South African funder requirements and tells you in plain English exactly which documents or profile gaps to fix first.',
      deliverables: [
        'Clear Funding Readiness Score tied to real SA grant & loan prerequisites',
        'Actionable checklist of missing statutory items (CIPC, SARS, B-BBEE, FICA)',
        'Funding Needs Tracker so your requested amount matches funder ticket sizes',
      ],
      exampleContext: 'Flags missing SARS Good Standing PIN before you spend days on a SEDFA pack',
    },
    ngo: {
      summary:
        'Corporate CSI teams and institutional donors immediately filter out NPOs with outdated annual reports, missing Section 18A letters, or unsigned constitutions.',
      aiAction:
        'StacFund checks your governance pack against South African NPO and donor standards, highlighting exactly which compliance documents unlock higher-value CSI and grant tiers.',
      deliverables: [
        'Live Governance & Grant Readiness Score built for SA NPOs and NPCs',
        'Prioritised gap list covering DSD standing, PBO/18A status, and annual narrative reports',
        'Programme funding breakdown linked to grant size eligibility',
      ],
      exampleContext: 'Shows which CSI funds accept NPO registration alone vs. requiring Section 18A',
    },
  },
  {
    number: '03.',
    id: 'matching',
    title: 'Match with 120+ live South African grants, CSI funds & loans',
    stageLabel: 'Discovery · Real-time',
    workspaceTarget: 'funding',
    workspaceActionLabel: 'Open Funding Explorer',
    smme: {
      summary:
        'Stop scrolling dead blog posts from 2021 or chasing overseas funds you cannot legally apply for. StacFund tracks over 120 active South African grants, incubators, and development finance programmes.',
      aiAction:
        'AI eligibility matching cross-checks your industry, province, stage, revenue, and demographics against each funder’s rules—ranking the opportunities you actually qualify for.',
      deliverables: [
        'Eligibility match insights explaining why you fit (and any conditions to note)',
        'Filters by funding type (grant, loan, equity, competition), province, and rand value',
        'Verified links straight to the official funder application portal',
      ],
      exampleContext: 'Matches you to NYDA Grant, NEF Youth/Women funds, IDC, or sector incubators',
    },
    ngo: {
      summary:
        'No more trawling dozens of corporate websites hoping a CSI window is open. StacFund aggregates South African donor calls, corporate social investment grants, and foundation programmes in one place.',
      aiAction:
        'AI matching pairs your cause area (education, youth, health, climate, food security), province, and registration status with open SA calls—plus live cutoff countdowns.',
      deliverables: [
        'Curated SA NGO, NPO, and corporate CSI grant directory with live windows',
        'Clear eligibility breakdown showing required governance docs per call',
        'Direct verified links to official donor guidelines and portals',
      ],
      exampleContext: 'Surfaces open SA Corporate CSI windows, Lotteries, and youth impact funds',
    },
  },
  {
    number: '04.',
    id: 'drafting',
    title: 'Generate funder-ready business plans, proposals & pitch decks',
    stageLabel: 'AI Drafting Studios · Minutes',
    workspaceTarget: 'tools',
    workspaceActionLabel: 'Open Smart Tools Hub',
    smme: {
      summary:
        'Hiring a consultant to write a business plan costs R5,000–R25,000 and takes weeks. Starting from a blank Word document leaves founders stuck on financial projections and market sizing.',
      aiAction:
        'StacFund’s AI Studios draft structured, South African funder-ready Business Plans (with built-in ZAR financial tables), Grant Proposals, Visual Pitch Decks, and even brand logos/adverts—grounded in your saved profile.',
      deliverables: [
        'Business Plan Studio with executive summary, market analysis, and 3-year ZAR financials',
        'Proposal Studio tailored to the exact funder opportunity you selected',
        'AI Pitch Deck Designer & Custom Brand Kit exports (PDF, branded .docx, PPTX on Constellation)',
      ],
      exampleContext: 'Drafts a full NYDA or IDC-aligned plan in minutes that you edit section by section',
    },
    ngo: {
      summary:
        'Small NGO teams rarely have a full-time grant writer. Turning genuine community impact into structured problem statements, theories of change, and M&E budgets eats up weeks of delivery time.',
      aiAction:
        'StacFund’s Proposal and Pitch Studios turn your programme facts into clear donor proposals, impact budgets in ZAR, and visual presentation decks tailored to the specific CSI call.',
      deliverables: [
        'Donor-ready Grant Proposal Studio with problem statement, impact goals, and ZAR budget',
        'Visual Impact Pitch Deck Designer for corporate CSI committees and trustees',
        'Editable outline and section controls so your authentic community voice stays intact',
      ],
      exampleContext: 'Builds a structured Corporate CSI proposal with beneficiary targets and cost lines',
    },
  },
  {
    number: '05.',
    id: 'submission',
    title: 'Auto-fill forms and paste cleanly into official funder portals',
    stageLabel: 'Submission · Fast & Accurate',
    workspaceTarget: 'tools',
    workspaceActionLabel: 'Open Form Auto-Fill',
    smme: {
      summary:
        'Many South African agencies use clunky online portals or scanned PDF/paper forms that time out if you type answers from scratch—forcing you to repeat your company history ten times.',
      aiAction:
        'Snap a photo or upload an offline form with the Form Digitizer to map and auto-fill fields from your profile, or open one-click Portal Copy Cards to paste clean, character-counted answers straight into online portals.',
      deliverables: [
        'Offline Form Digitizer (camera scan / upload) & Funder Form Auto-Fill (NYDA, SEDFA, Municipal)',
        'Portal Copy Cards formatted for quick, error-free paste into external websites',
        'Guided Application Workflow keeping required attachments together in one pack',
      ],
      exampleContext: 'Scan a municipal LED form or copy pre-written answers into a portal in 10 minutes',
    },
    ngo: {
      summary:
        'Donor portals and provincial DSD forms ask the same governance, beneficiary, and narrative questions in slightly different formats, leading to rushed last-minute submissions.',
      aiAction:
        'Use the Offline Form Digitizer for PDF/paper donor applications and Portal Copy Cards to transfer pre-checked organisation details, impact summaries, and budgets into online CSI forms without typos.',
      deliverables: [
        'Camera-scan Offline Form Digitizer for paper or PDF grant templates',
        'One-click Portal Copy Cards for corporate CSI and foundation portals',
        'Document checklist tied directly to the active application workflow',
      ],
      exampleContext: 'Fill repeating governance & impact fields cleanly across multiple CSI calls',
    },
  },
  {
    number: '06.',
    id: 'tracking',
    title: 'Track every application and never miss a cutoff window',
    stageLabel: 'Ongoing · Stay Ahead',
    workspaceTarget: 'applications',
    workspaceActionLabel: 'Open Applications Tracker',
    smme: {
      summary:
        'South African grant cycles open and close fast—sometimes within 14 days. Applying once and forgetting to follow up or missing the next tranche costs founders real capital.',
      aiAction:
        'StacFund tracks every draft, submitted pack, and follow-up in your Applications pipeline, displays live Cutoff Countdown Radars, and sends Email, Push, or WhatsApp alerts when matching funds open.',
      deliverables: [
        'Visual Applications Pipeline (Drafting → Submitted → Under Review → Funded)',
        'Live Cutoff Countdown Radar for closing SA grants and competitions',
        'Email, Push & WhatsApp funding alerts + in-app AI Funding Assistant for quick questions',
      ],
      exampleContext: 'Alerts you the morning a new provincial SMME grant or youth tranche opens',
    },
    ngo: {
      summary:
        'NGO sustainability depends on maintaining a steady pipeline of multi-year grants and CSI renewals rather than scrambling when current funding ends.',
      aiAction:
        'Manage every active proposal in one pipeline, track closing windows on the Cutoff Countdown Radar, and receive proactive Email, Push, or WhatsApp alerts for new matching CSI calls.',
      deliverables: [
        'Central Applications Tracker shared across your funding cycle',
        'Cutoff Countdowns so trustees can sign off days before a portal closes',
        'Multi-channel WhatsApp, Push & Email alerts when matching donor calls open',
      ],
      exampleContext: 'Keeps Q1–Q4 corporate CSI deadlines visible weeks ahead of submission day',
    },
  },
];

export const BEFORE_VS_WITH_ROWS: ComparisonRow[] = [
  {
    dimension: 'Finding real SA funding',
    before:
      'Hours lost scrolling outdated social posts, expired government PDFs, and overseas grants that reject South African applicants.',
    withStacFund:
      '120+ tracked South African grants, CSI funds, and loans filtered automatically to your entity type, sector, and province.',
  },
  {
    dimension: 'Compliance & paperwork',
    before:
      'Discovering at 11pm before a deadline that your SARS Tax PIN expired or you are missing a sworn B-BBEE / Section 18A letter.',
    withStacFund:
      'Upload documents once into your vault and see compliance gaps upfront via your Funding Readiness Score.',
  },
  {
    dimension: 'Business plans & proposals',
    before:
      'Paying R5,000–R25,000 per consultant draft or staring at a blank document trying to build 3-year ZAR financials alone.',
    withStacFund:
      'Generate structured, editable business plans, grant proposals, and pitch decks in minutes using your real profile data.',
  },
  {
    dimension: 'Filling funder portals',
    before:
      'Re-typing the same company history and impact metrics across slow portals and scanning messy paper forms manually.',
    withStacFund:
      'Camera-scan offline forms with the Form Digitizer and paste polished answers straight into portals via Copy Cards.',
  },
  {
    dimension: 'Deadlines & follow-ups',
    before:
      'Hearing about a R250k grant two days after the portal closed and losing track of which version you submitted.',
    withStacFund:
      'Live Cutoff Countdowns, a structured application pipeline, and WhatsApp/Email alerts when new matching calls open.',
  },
];

export const BOUNDARIES: BoundaryColumn = {
  does: [
    {
      title: 'Matches you with verified South African funding programmes',
      detail:
        'Curates active SA grants, corporate CSI calls, incubators, and development finance with direct links to official funder portals.',
    },
    {
      title: 'Audits your compliance readiness before you apply',
      detail:
        'Checks your uploaded CIPC, NPO, SARS, B-BBEE, and financial records against common SA funder prerequisites.',
    },
    {
      title: 'Drafts tailored plans, proposals, financials & pitch decks',
      detail:
        'Turns your real business or NGO inputs into structured, editable packs formatted for South African funders.',
    },
    {
      title: 'Speeds up tedious form filling and deadline tracking',
      detail:
        'Digitizes offline forms, provides one-click Portal Copy Cards, tracks your pipeline, and sends timely cutoff alerts.',
    },
  ],
  doesNot: [
    {
      title: 'Is not a bank, lender, or government funding agency',
      detail:
        'StacFund does not disburse grants or loans directly; all funding decisions rest solely with the third-party funder.',
    },
    {
      title: 'Does not guarantee funding approval',
      detail:
        'No legitimate software can promise approval. We maximise your readiness, presentation quality, and speed so you submit stronger packs.',
    },
    {
      title: 'Does not submit blindly without your review',
      detail:
        'You stay in control. You review every financial figure, narrative claim, and uploaded document before submitting on the official portal.',
    },
    {
      title: 'Does not lock your documents or trap you in contracts',
      detail:
        'Your plans, proposals, and uploaded records belong to you. Paid plans are billed transparently in ZAR via Paystack and can be cancelled anytime.',
    },
  ],
};

export const TRUST_PILLARS: TrustPillar[] = [
  {
    title: 'POPIA-aligned South African privacy',
    detail:
      'Built around South Africa’s Protection of Personal Information Act (POPIA). Your records are used strictly to power your profile, readiness checks, and document drafts—never sold to brokers or third-party marketers.',
  },
  {
    title: 'Account-isolated Documents Vault',
    detail:
      'Every CIPC certificate, ID copy, tax PIN, constitution, and financial statement is scoped exclusively to your authenticated account with encrypted transit and storage.',
  },
  {
    title: 'You own every export and edit',
    detail:
      'Download your business plans, proposals, and pitch decks whenever you need them, and delete uploaded files or your account data at any time.',
  },
  {
    title: 'Secured ZAR payments via Paystack',
    detail:
      'StacFund never stores your card details. All Rand (ZAR) subscriptions are processed and verified through Paystack with clear refund and cancellation terms.',
  },
];

export const FAQ_TOPICS: FaqTopic[] = [
  {
    id: 'all',
    label: 'All Topics',
    description: 'Every common question across eligibility, privacy, AI, and pricing.',
  },
  {
    id: 'eligibility',
    label: 'Eligibility & Approval',
    description: 'How matching works, approval odds, and official funder links.',
  },
  {
    id: 'documents',
    label: 'Documents & POPIA',
    description: 'Safety of uploading CIPC, IDs, SARS PINs, and NPO records.',
  },
  {
    id: 'ai',
    label: 'AI Drafting & Accuracy',
    description: 'Editing drafts, financial realism, and funder perception of AI.',
  },
  {
    id: 'billing',
    label: 'Pricing & ZAR Billing',
    description: 'Free Cadet limits, Paystack payments, upgrades, and cancellations.',
  },
  {
    id: 'edge_cases',
    label: 'NGOs, Startups & Edge Cases',
    description: 'Idea-stage founders, unregistered businesses, and WhatsApp features.',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  // Eligibility & Approval
  {
    id: 'guarantee-funding',
    topic: 'eligibility',
    question: 'Does StacFund guarantee that my business or NGO will get funded?',
    answer:
      'No—and you should be wary of any platform or consultant that promises guaranteed funding. Funding agencies like NYDA, SEDFA, IDC, NEF, and corporate CSI committees make independent adjudication decisions. What StacFund guarantees is that you stop wasting time on expired or mismatched calls, fix compliance blind spots early, and submit sharper, complete applications in a fraction of the time.',
  },
  {
    id: 'does-stacfund-submit',
    topic: 'eligibility',
    question: 'Does StacFund submit the application on my behalf, or do I submit it?',
    answer:
      'You submit the final application on the official funder portal (or via their official email/offline form). StacFund prepares your entire pack—business plan, proposal, pitch deck, autofilled form, and one-click Portal Copy Cards—and links you directly to the verified funder portal so your submission always comes directly from you with zero middleman risk.',
  },
  {
    id: 'funder-accuracy',
    topic: 'eligibility',
    question: 'How current are the 120+ South African funding opportunities?',
    answer:
      'Opportunities are curated specifically for South Africa (national agencies, provincial funds, corporate CSI programmes, incubators, and commercial banks) and refreshed continuously with cutoff countdowns. Because funders occasionally pause or amend calls without prior notice, we always link directly to the official source so you can confirm the final closing time before submitting.',
  },
  {
    id: 'loans-vs-grants',
    topic: 'eligibility',
    question: 'Are these only free grants, or does StacFund also list loans and equity?',
    answer:
      'StacFund tracks all major South African capital types: non-repayable grants (like NYDA and corporate CSI), concessional development loans (like SEDFA, IDC, and NEF), competitions, incubators, and equity programmes. You can filter the Funding Explorer strictly to "Grants only" if you do not want debt.',
  },

  // Documents & POPIA
  {
    id: 'safe-to-upload-docs',
    topic: 'documents',
    question: 'Is it safe to upload my CIPC certificate, ID, bank letter, or Tax PIN?',
    answer:
      'Yes. Your Documents Vault is locked to your authenticated account using strict access rules and encrypted storage, and StacFund operates in line with South Africa’s POPIA principles. We never sell, rent, or expose your documents to third-party brokers or lead generators, and you can remove any document from your vault at any time.',
  },
  {
    id: 'upload-required',
    topic: 'documents',
    question: 'Do I have to upload documents immediately just to browse grants?',
    answer:
      'No. You can explore South African funding opportunities and test the platform before uploading a single file. Uploading documents into the vault simply unlocks automated compliance checks, faster form auto-fill, and more tailored AI drafts when you are ready to apply.',
  },
  {
    id: 'what-docs-needed',
    topic: 'documents',
    question: 'What documents do most South African funders ask for?',
    answer:
      'For SMMEs: CIPC registration (COR14.3), certified director ID(s), SARS Tax Compliance Status PIN, sworn B-BBEE affidavit (or certificate), business bank confirmation letter, and a business plan or 6–12 months of bank statements for loans. For NGOs/NPOs: DSD NPO certificate, signed Constitution or MOI, board member IDs, bank letter, annual narrative/financial report, and a SARS PBO / Section 18A letter for corporate CSI.',
  },

  // AI Drafting & Accuracy
  {
    id: 'ai-detection',
    topic: 'ai',
    question: 'Will funders reject my business plan or proposal because AI helped write it?',
    answer:
      'Funders reject vague, generic, copy-pasted templates—not well-structured documents. StacFund grounds every draft in your real business model, province, ZAR pricing, team, and local context, and lets you edit every outline and section directly in the studio. Reviewing the draft and adding your own lived traction numbers ensures it reads authentically as yours.',
  },
  {
    id: 'financial-projections',
    topic: 'ai',
    question: 'Can StacFund really help with financial projections if I am not an accountant?',
    answer:
      'Yes. Our Business Plan Studio includes structured South African Rand (ZAR) revenue, cost, and startup-budget tables aligned with your requested funding amount. You should always sanity-check the unit prices and monthly expenses against your real supplier quotes—and for multi-million Rand IDC/bank loans, have an accountant review your final pack—but StacFund eliminates 90% of the blank-spreadsheet headache.',
  },
  {
    id: 'offline-form-digitizer',
    topic: 'ai',
    question: 'How does the Offline Form Digitizer work for paper or PDF forms?',
    answer:
      'Many municipal LED offices, provincial departments, and local trusts still issue scanned PDF or printed paper forms. With StacFund’s Offline Form Digitizer, you snap a photo or upload the form, and StacFund extracts the questions and maps your saved business or NGO details into clean, ready-to-transfer answers.',
  },
  {
    id: 'ai-tokens-explained',
    topic: 'ai',
    question: 'What are monthly AI tokens and how far does my allowance go?',
    answer:
      'AI tokens measure the volume of text our studios read and generate for you. Cadet (Free) includes 500k tokens/month—plenty for exploring matches, compliance insights, and assistant Q&A. Orbital includes 1M tokens/month for drafting full business plans, proposals, and form auto-fills, while Constellation provides 5M tokens/month for heavy visual decks, multiple tailored funder packs, and ongoing revisions.',
  },

  // Pricing & ZAR Billing
  {
    id: 'what-is-free',
    topic: 'billing',
    question: 'What can I genuinely do on the free Cadet plan without entering a card?',
    answer:
      'No credit card is required to start. On Cadet (R0 forever), you can search the SA Funding Directory, check your Funding Readiness Score, store files in the Documents Vault, track applications and cutoff countdowns, scan forms with the Offline Form Digitizer, and use 500k AI tokens per month.',
  },
  {
    id: 'orbital-vs-constellation',
    topic: 'billing',
    question: 'What is the practical difference between Orbital and Constellation?',
    answer:
      'Choose Orbital (R99/mo or R599/yr) if you want WhatsApp/Email/Push funding alerts, Funder Form Auto-Fill, AI Logo & Advert generation, and text-only AI Business Plans & Proposals (.txt, plain .docx, and copy). Choose Constellation (R399/mo or R2,899/yr) if you want full visual-designed PDF & branded .docx plans/proposals, the AI Pitch Deck Designer (PPTX/PDF), a Custom Brand Kit, 5× AI quota, and priority support.',
  },
  {
    id: 'cancel-or-refund',
    topic: 'billing',
    question: 'Can I cancel anytime, and how do South African payments work?',
    answer:
      'Yes. All subscriptions are billed transparently in South African Rand (ZAR) via Paystack (card, EFT, or supported local methods). You can cancel or downgrade back to the free Cadet plan at any time directly inside your Profile → Subscription settings, and our Refund & Cancellation Policy is publicly linked in the footer.',
  },

  // NGOs, Startups & Edge Cases
  {
    id: 'not-registered-yet',
    topic: 'edge_cases',
    question: 'What if I only have a business idea and am not CIPC-registered yet?',
    answer:
      'You can still start on StacFund right away. Many youth grants, incubators, and competitions accept idea-stage founders—or tell you upfront that CIPC registration is required before disbursement. StacFund shows you which opportunities fit pre-revenue/idea stage today and helps you draft your business plan while you complete registration.',
  },
  {
    id: 'ngo-npo-support',
    topic: 'edge_cases',
    question: 'Is StacFund only for profit-making businesses, or does it properly support NGOs and NPOs?',
    answer:
      'NGOs, NPOs, NPCs, and community trusts are first-class users on StacFund. Our directory includes South African corporate CSI funds, donor calls, and foundation grants, our compliance tracker recognises DSD NPO certificates, constitutions, and Section 18A / PBO letters, and our Proposal Studio drafts donor-focused impact narratives rather than commercial sales fluff.',
  },
  {
    id: 'multiple-applications',
    topic: 'edge_cases',
    question: 'Can I tailor different proposals for different funders without starting over?',
    answer:
      'Yes—that is one of the biggest time-savers. Because your core organisation profile and vault documents stay saved once, you can open any matched opportunity in the Funding Explorer and generate a tailored proposal, pitch angle, or Portal Copy Card pack specifically aligned to that funder’s criteria in minutes.',
  },
  {
    id: 'whatsapp-alerts',
    topic: 'edge_cases',
    question: 'How do WhatsApp and deadline alerts work so I don’t miss short grant windows?',
    answer:
      'On Orbital and Constellation plans, you can configure Alert Preferences in your workspace to receive notifications via Email, browser Push, and WhatsApp whenever high-match South African grants open or when a saved application is approaching its closing date.',
  },
];
