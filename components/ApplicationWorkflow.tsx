// components/ApplicationWorkflow.tsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  CheckCircle2,
  FileText,
  Download,
  Loader2,
  ArrowRight,
  ArrowLeft,
  FileSignature,
  Briefcase,
  ShieldCheck,
  FileCheck,
  Upload,
  Wand2,
  Sparkles,
  Building,
  Hash,
  Phone,
  Banknote,
  HelpCircle,
  Check,
  Send,
  AlertTriangle,
  ExternalLink,
  BookOpen,
  ClipboardCheck,
} from 'lucide-react';
import JSZip from 'jszip';
import { FundingOpportunityDb, User, ApplicationStatus, AppDocument, FundingType } from '../types';
import { buildAutofillContext } from '../services/autofillContext';
import type { AutofillContext } from '../services/autofillContext';
import { db, handleFirestoreError, OperationType } from '../services/firebase';
import { addDoc, collection, updateDoc, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { getDocumentContent } from '../services/documentStorage';
import {
  listSavedPlans,
  getPlanDoc,
  listSavedProposals,
  getProposalDoc,
  type SavedDocSummary,
} from '../services/studioDocs';
import { planToPlainText, proposalToPlainText } from '../utils/plainTextExport';
import { showToast } from './FeedbackProvider';
import { triggerCelebration } from '../utils/celebrate';
import { trackEvent } from '../utils/analytics';
import { findPortalTemplate } from '../services/portalFormTemplates';
import { findFormTemplate } from '../services/formTemplates';
import type { PortalFormTemplate } from '../services/formModel';
import {
  buildCopySectionsFromPortalTemplate,
  buildCopySectionsFromApplicationDetails,
} from '../utils/portalAnswerFormatter';
import { isNonProfitEntity } from '../utils/orgTypes';

import BusinessPlanStudio from './businessPlan/BusinessPlanStudio';
import ProposalStudio from './proposal/ProposalStudio';
import FormAutofillWizard, { type PortalReadyPayload, type PdfReadyPayload } from './FormAutofillWizard';
import PortalCopyCards from './PortalCopyCards';
import { canUsePaidDraftingTools } from '../utils/pricing';
import { useDialogAccessibility } from '../utils/useDialogAccessibility';

interface ApplicationWorkflowProps {
  opportunity: FundingOpportunityDb;
  user: User;
  onClose: () => void;
  onComplete: () => void;
  onUpgrade?: () => void;
}

function dataUrlToBase64(dataUrl: string): string | null {
  const match = dataUrl.match(/^data:[^;]+;base64,(.+)$/);
  return match ? match[1] : null;
}

const ApplicationWorkflow: React.FC<ApplicationWorkflowProps> = ({
  opportunity,
  user,
  onClose,
  onComplete,
  onUpgrade,
}) => {
  const [step, setStep] = useState(1);
  const [isDownloadingPack, setIsDownloadingPack] = useState(false);
  const [isMarkingSubmitted, setIsMarkingSubmitted] = useState(false);
  const [packDownloaded, setPackDownloaded] = useState(false);
  const [isAutoFilling, setIsAutoFilling] = useState(false);
  const [userDocs, setUserDocs] = useState<AppDocument[]>([]);
  const [savedPlans, setSavedPlans] = useState<SavedDocSummary[]>([]);
  const [savedProposals, setSavedProposals] = useState<SavedDocSummary[]>([]);
  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  const [includeAppForm, setIncludeAppForm] = useState(true);
  const [includeBusinessPlan, setIncludeBusinessPlan] = useState(true);
  const [includeProposal, setIncludeProposal] = useState(true);
  const [portalReference, setPortalReference] = useState('');

  const [planStudioOpen, setPlanStudioOpen] = useState(false);
  const [proposalStudioOpen, setProposalStudioOpen] = useState(false);
  const [officialFormOpen, setOfficialFormOpen] = useState(false);

  const [portalPayload, setPortalPayload] = useState<PortalReadyPayload | null>(null);
  const [pdfPayload, setPdfPayload] = useState<PdfReadyPayload | null>(null);

  const hasChildDialogOpen = planStudioOpen || proposalStudioOpen || officialFormOpen;
  const dialogRef = useDialogAccessibility<HTMLDivElement>({
    isOpen: true,
    onClose,
    disableEscape: hasChildDialogOpen,
    trapFocus: !hasChildDialogOpen,
  });

  const [formData, setFormData] = useState({
    businessName: user.businessName || '',
    registrationNumber: '',
    npoNumber: '',
    pboNumber: '',
    entityType: '',
    industry: '',
    province: '',
    fundingRequested: '',
    purpose: '',
    impactFocus: '',
    contactName: '',
    contactEmail: user.email || '',
    contactPhone: user.whatsapp || '',
  });

  // Auto-detect matched official portal or PDF template for this funder
  const matchedPortalTemplate = useMemo(() => findPortalTemplate(opportunity), [opportunity]);
  const matchedPdfTemplate = useMemo(() => findFormTemplate(opportunity), [opportunity]);
  const activeOfficialTemplate = matchedPortalTemplate ?? matchedPdfTemplate;

  const isNonProfit = isNonProfitEntity(formData.entityType);
  const isGrantOpportunity = String(opportunity.funding_type).toUpperCase() === FundingType.GRANT;

  const workflowSteps = useMemo(
    () => [
      {
        num: 1,
        label: activeOfficialTemplate ? 'Details & Official Form' : 'Application Details',
        description: isNonProfit ? 'Organisation & funding request' : 'Core details & eligibility',
        icon: FileSignature,
      },
      {
        num: 2,
        label: isNonProfit ? 'Proposal or Plan' : 'Plan or Proposal',
        description: isNonProfit ? 'Grant proposal or business plan' : 'Funder-ready narrative',
        icon: Briefcase,
      },
      {
        num: 3,
        label: isNonProfit ? 'Governance & Compliance' : 'Compliance Files',
        description: isNonProfit ? 'NPO, PBO, constitution & bank' : 'Select verified vault files',
        icon: ShieldCheck,
      },
      {
        num: 4,
        label: 'Portal Launchpad',
        description: 'Copy answers, pack & submit',
        icon: Send,
      },
    ],
    [activeOfficialTemplate, isNonProfit]
  );

  const [autofillCtx, setAutofillCtx] = useState<AutofillContext | null>(null);
  useEffect(() => {
    let cancelled = false;
    buildAutofillContext(user.id, opportunity)
      .then((ctx) => {
        if (!cancelled) setAutofillCtx(ctx);
      })
      .catch((e) => console.warn('[ApplicationWorkflow] autofill context failed', e));
    return () => {
      cancelled = true;
    };
  }, [user.id, opportunity]);

  const refreshSavedStudioDocs = async () => {
    try {
      const [plans, proposals] = await Promise.all([
        listSavedPlans(user.id),
        listSavedProposals(user.id),
      ]);
      setSavedPlans(plans);
      setSavedProposals(proposals);
    } catch {
      setSavedPlans([]);
      setSavedProposals([]);
    }
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const userDocRef = doc(db, 'users', user.id);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          const raw = userDoc.data();
          const parsed = (raw.profile ?? {}) as Record<string, unknown>;
          const owner = (raw.ownerInfo ?? {}) as Record<string, unknown>;
          setFormData((prev) => ({
            ...prev,
            businessName: String(parsed.name || raw.businessName || prev.businessName || ''),
            registrationNumber: String(parsed.registration || prev.registrationNumber || ''),
            npoNumber: String(parsed.npoNumber || ''),
            pboNumber: String(parsed.pboNumber || ''),
            entityType: String(parsed.type || parsed.entityType || ''),
            industry: String(parsed.industry || ''),
            province: String(parsed.province || ''),
            impactFocus: String(parsed.impactFocus || ''),
            contactName: String(owner.name || prev.contactName || ''),
            contactPhone: String(parsed.whatsapp || user.whatsapp || prev.contactPhone || ''),
          }));
        }
      } catch (e) {
        console.error('Error fetching profile data', e);
      }
    };
    void fetchProfile();
    void refreshSavedStudioDocs();

    const fetchDocs = async () => {
      try {
        const docsRef = collection(db, 'users', user.id, 'documents');
        const docSnapshot = await getDocs(docsRef);
        const fetchedDocs = docSnapshot.docs.map((d) => ({ id: d.id, ...d.data() } as AppDocument));
        setUserDocs(fetchedDocs);
        const preselected = fetchedDocs
          .filter((d) => {
            const name = (d.name || '').toLowerCase();
            const cat = (d.category || '').toLowerCase();
            return (
              cat.includes('cipc') ||
              cat.includes('tax') ||
              cat.includes('npo') ||
              cat.includes('governance') ||
              name.includes('cipc') ||
              name.includes('tax') ||
              name.includes('npo') ||
              name.includes('pbo') ||
              name.includes('constitution')
            );
          })
          .map((d) => d.id);
        setSelectedDocs(preselected);
      } catch (error) {
        console.error('Error fetching documents:', error);
      }
    };
    void fetchDocs();
  }, [user.id, user.whatsapp]);

  const handleAutoFill = async () => {
    setIsAutoFilling(true);
    try {
      let parsed: Record<string, unknown> = {};
      let owner: Record<string, unknown> = {};
      const userDocRef = doc(db, 'users', user.id);
      const userDoc = await getDoc(userDocRef);
      if (userDoc.exists()) {
        const raw = userDoc.data();
        parsed = (raw.profile ?? {}) as Record<string, unknown>;
        owner = (raw.ownerInfo ?? {}) as Record<string, unknown>;
      } else if (autofillCtx) {
        parsed = autofillCtx.profile as Record<string, unknown>;
      }

      let suggestedFunding = '';
      if (autofillCtx?.suggestedTier) {
        const t = autofillCtx.suggestedTier;
        suggestedFunding =
          t.amount_max !== null ? String(t.amount_max) : t.amount_min !== null ? String(t.amount_min) : '';
      } else if (opportunity.amount_min > 0) {
        suggestedFunding = `R${opportunity.amount_min.toLocaleString('en-ZA')}`;
      }

      setFormData((prev) => ({
        ...prev,
        businessName: String(parsed.name || user.businessName || prev.businessName || ''),
        registrationNumber: String(parsed.registration || prev.registrationNumber || ''),
        npoNumber: String(parsed.npoNumber || prev.npoNumber || ''),
        pboNumber: String(parsed.pboNumber || prev.pboNumber || ''),
        entityType: String(parsed.type || parsed.entityType || prev.entityType || ''),
        industry: String(parsed.industry || prev.industry || ''),
        province: String(parsed.province || prev.province || ''),
        impactFocus: String(parsed.impactFocus || prev.impactFocus || ''),
        contactName: String(owner.name || prev.contactName || ''),
        contactEmail: user.email || prev.contactEmail,
        contactPhone: user.whatsapp || String(parsed.whatsapp || prev.contactPhone || ''),
        fundingRequested: prev.fundingRequested || suggestedFunding,
      }));
      showToast(
        `Application details auto-filled from your ${isNonProfit ? 'organisation' : 'business'} profile.`,
        'success'
      );
    } catch (error) {
      console.error('Error auto-filling from profile', error);
      showToast('Could not auto-fill from profile.', 'warning');
    }

    setTimeout(() => setIsAutoFilling(false), 450);
  };

  const openBusinessPlanStudio = () => {
    if (!canUsePaidDraftingTools(user.subscriptionPlan) && onUpgrade) {
      onUpgrade();
      return;
    }
    setPlanStudioOpen(true);
  };

  const openProposalStudio = () => {
    if (!canUsePaidDraftingTools(user.subscriptionPlan) && onUpgrade) {
      onUpgrade();
      return;
    }
    setProposalStudioOpen(true);
  };

  const toggleDocSelection = (docId: string) => {
    setSelectedDocs((prev) => (prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]));
  };

  const upsertApplicationRecord = async (
    status: ApplicationStatus,
    submissionMethod?: string,
    referenceNumber?: string
  ) => {
    const appsRef = collection(db, 'users', user.id, 'applications');
    const q = query(appsRef, where('opportunityId', '==', opportunity.opportunity_id));

    let logoUrl = '';
    if (opportunity.logo_url) {
      logoUrl = opportunity.logo_url;
    } else if (opportunity.source_url) {
      try {
        logoUrl = `https://www.google.com/s2/favicons?domain=${new URL(opportunity.source_url).hostname}&sz=128`;
      } catch {
        logoUrl = '';
      }
    }

    const cleanRef = referenceNumber?.trim().slice(0, 120);
    const recordData = {
      opportunityId: opportunity.opportunity_id,
      opportunityTitle: opportunity.programme_name,
      provider: opportunity.issuer_name,
      logoUrl,
      status,
      ...(submissionMethod ? { submissionMethod } : {}),
      ...(cleanRef ? { portalReference: cleanRef } : {}),
      date: new Date().toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' }),
      type: opportunity.funding_type,
    };

    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      const existingDoc = snapshot.docs[0];
      if (status === ApplicationStatus.DRAFT && existingDoc.data().status !== ApplicationStatus.DRAFT) {
        return;
      }
      await updateDoc(doc(db, 'users', user.id, 'applications', existingDoc.id), recordData);
    } else {
      await addDoc(appsRef, recordData);
    }
  };

  const saveDraft = async () => {
    if (!formData.businessName) return;
    try {
      await upsertApplicationRecord(ApplicationStatus.DRAFT);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${user.id}/applications`, 'saving your application draft');
    }
  };

  const handleDownloadPack = async () => {
    setIsDownloadingPack(true);
    try {
      const zip = new JSZip();

      if (includeAppForm) {
        const summaryLines = [
          'STACFUND APPLICATION SUMMARY & CHECKLIST',
          '========================================',
          `Programme: ${opportunity.programme_name}`,
          `Funder / Issuer: ${opportunity.issuer_name}`,
          `Funding Type: ${opportunity.funding_type}`,
          `Official Portal: ${opportunity.application_url || opportunity.source_url || 'See funder website'}`,
          `Closing Date: ${opportunity.closing_date || 'Rolling'}`,
          '',
          isNonProfit ? 'ORGANISATION DETAILS' : 'APPLICANT DETAILS',
          '-----------------',
          `${isNonProfit ? 'Organisation Name' : 'Business Name'}: ${formData.businessName}`,
          ...(formData.entityType ? [`Entity Type: ${formData.entityType}`] : []),
          `Registration Number: ${formData.registrationNumber || 'Not provided'}`,
          ...(formData.npoNumber ? [`DSD NPO Number: ${formData.npoNumber}`] : []),
          ...(formData.pboNumber ? [`SARS PBO / Section 18A: ${formData.pboNumber}`] : []),
          `Funding Requested: ${formData.fundingRequested || 'Not specified'}`,
          ...(formData.contactName ? [`Primary Contact: ${formData.contactName}`] : []),
          `Contact Email: ${formData.contactEmail}`,
          `Contact Phone: ${formData.contactPhone || 'Not provided'}`,
          '',
          isNonProfit ? 'GRANT PURPOSE & PROGRAMME OUTCOMES' : 'PURPOSE OF FUNDING',
          '----------------------------------',
          formData.purpose || 'Not specified',
          ...(formData.impactFocus ? ['', 'COMMUNITY IMPACT & BENEFICIARIES', '--------------------------------', formData.impactFocus] : []),
          '',
          'REQUIRED DOCUMENTS CHECKLIST',
          '----------------------------',
          ...(opportunity.required_documents || []).map((d) => `[ ] ${d}`),
        ];
        zip.file('01_Application_Summary.txt', summaryLines.join('\n'));
      }

      if (pdfPayload) {
        zip.file(`01_${pdfPayload.fileName}`, pdfPayload.bytes);
      }

      if (portalPayload) {
        zip.file('01_Portal_Answers.json', portalPayload.jsonText);
      }

      if (includeBusinessPlan && savedPlans.length > 0) {
        try {
          const latestPlanRecord = await getPlanDoc(user.id, savedPlans[0].id);
          if (latestPlanRecord?.plan) {
            zip.file('02_Business_Plan.txt', planToPlainText(latestPlanRecord.plan));
          }
        } catch (planErr) {
          console.warn('Could not bundle saved business plan:', planErr);
        }
      }

      if (includeProposal && savedProposals.length > 0) {
        try {
          const latestProposal = await getProposalDoc(user.id, savedProposals[0].id);
          if (latestProposal) {
            zip.file('02_Funding_Proposal.txt', proposalToPlainText(latestProposal));
          }
        } catch (propErr) {
          console.warn('Could not bundle saved funding proposal:', propErr);
        }
      }

      let attachedFiles = 0;
      if (selectedDocs.length > 0) {
        const docsFolder = zip.folder('03_Compliance_Docs');
        for (const docId of selectedDocs) {
          const docItem = userDocs.find((d) => d.id === docId);
          if (!docItem || !docsFolder) continue;

          let rawContent = docItem.content || '';
          if (!rawContent && docItem.hasChunks) {
            rawContent = (await getDocumentContent(user.id, docItem.id)) || '';
          }
          if (!rawContent) continue;

          const safeName = docItem.name.replace(/[^a-zA-Z0-9._-]/g, '_');
          const b64 = dataUrlToBase64(rawContent);
          if (b64) {
            docsFolder.file(safeName, b64, { base64: true });
            attachedFiles++;
          } else {
            docsFolder.file(safeName.endsWith('.txt') ? safeName : `${safeName}.txt`, rawContent);
            attachedFiles++;
          }
        }
      }

      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const slug = `${formData.businessName || 'StacFund'}_${opportunity.issuer_name || 'Application'}`
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 50);
      a.download = `${slug}_Pack.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      await saveDraft();
      setPackDownloaded(true);
      showToast(
        `Application Pack downloaded (${attachedFiles} compliance file${attachedFiles === 1 ? '' : 's'} included). Open the portal below to submit!`,
        'success'
      );
    } catch (error) {
      console.error('Error building application pack:', error);
      showToast('Could not package your application ZIP. Please try again.', 'error');
    } finally {
      setIsDownloadingPack(false);
    }
  };

  const handleMarkSubmitted = async () => {
    setIsMarkingSubmitted(true);
    try {
      await upsertApplicationRecord(ApplicationStatus.SUBMITTED, 'OFFICIAL_PORTAL', portalReference);
      void triggerCelebration('submission');
      trackEvent('first_application', { funder: opportunity.issuer_name || 'unknown' });
      showToast(`Application for ${opportunity.programme_name} marked as submitted!`, 'success');
      onComplete();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.id}/applications`, 'marking your application as submitted');
    } finally {
      setIsMarkingSubmitted(false);
    }
  };

  const officialPortalUrl =
    portalPayload?.portalUrl ||
    (opportunity.application_url && opportunity.application_url !== 'N/A'
      ? opportunity.application_url
      : opportunity.source_url || '');

  const hasSavedPlan = savedPlans.length > 0;
  const hasSavedProposal = savedProposals.length > 0;

  // Build ordered copy-ready portal cards for Step 4
  const launchpadCopySections = useMemo(() => {
    if (matchedPortalTemplate && portalPayload) {
      return buildCopySectionsFromPortalTemplate(
        matchedPortalTemplate as PortalFormTemplate,
        portalPayload.answers
      );
    }
    return buildCopySectionsFromApplicationDetails(formData);
  }, [matchedPortalTemplate, portalPayload, formData]);

  const portalInstructionsList: string[] = useMemo(() => {
    if (matchedPortalTemplate) {
      return matchedPortalTemplate.portalInstructions;
    }
    if (opportunity.how_to_apply) {
      return [opportunity.how_to_apply];
    }
    return [
      `Open ${opportunity.issuer_name}'s official portal below and sign in or create your applicant account.`,
      'Use the Copy buttons above to paste your prepared details field by field without re-typing.',
      'Upload your business plan / grant proposal and compliance files from your downloaded ZIP pack, then submit.',
    ];
  }, [matchedPortalTemplate, opportunity.how_to_apply, opportunity.issuer_name]);

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-300">
      {planStudioOpen && (
        <BusinessPlanStudio
          user={user}
          onClose={() => {
            setPlanStudioOpen(false);
            void refreshSavedStudioDocs();
          }}
          onUpgrade={onUpgrade}
          prefill={{
            opportunityId: opportunity.opportunity_id,
            amount: formData.fundingRequested,
            purpose: formData.purpose,
            businessName: formData.businessName,
          }}
        />
      )}

      {proposalStudioOpen && (
        <ProposalStudio
          user={user}
          onClose={() => {
            setProposalStudioOpen(false);
            void refreshSavedStudioDocs();
          }}
          onUpgrade={onUpgrade}
          prefill={{
            opportunityId: opportunity.opportunity_id,
            amount: formData.fundingRequested,
            purpose: formData.purpose,
            businessName: formData.businessName,
            preparedFor: opportunity.issuer_name,
          }}
        />
      )}

      {officialFormOpen && activeOfficialTemplate && (
        <FormAutofillWizard
          template={activeOfficialTemplate}
          user={user}
          onClose={() => setOfficialFormOpen(false)}
          onPortalAnswersReady={(payload) => {
            setPortalPayload(payload);
            const wizardBizName = payload.answers['biz.name'] || payload.answers['a.business_name'];
            const wizardAmount = payload.answers['ask.amount'] || payload.answers['f.amount'];
            const wizardReg = payload.answers['biz.reg_number'];
            setFormData((prev) => ({
              ...prev,
              businessName: wizardBizName || prev.businessName,
              fundingRequested: wizardAmount ? `R${Number(wizardAmount).toLocaleString('en-ZA')}` : prev.fundingRequested,
              registrationNumber: wizardReg || prev.registrationNumber,
            }));
            showToast(
              `Official ${opportunity.programme_name} portal answers saved to your Launchpad!`,
              'success'
            );
          }}
          onPdfReady={(payload) => {
            setPdfPayload(payload);
            showToast(`Official PDF "${payload.fileName}" added to your submission pack.`, 'success');
          }}
        />
      )}

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-workflow-title"
        tabIndex={-1}
        className="relative bg-white dark:bg-[#0a0a1a] border border-slate-200 dark:border-white/10 rounded-[2rem] w-full max-w-5xl h-[92vh] flex flex-col md:flex-row shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 focus:outline-none"
      >
        {/* Sidebar Stepper */}
        <div className="hidden md:flex flex-col w-[290px] border-r border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.02] p-8 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="self-start p-2 rounded-full hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white transition-colors mb-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
            aria-label="Close application workflow"
          >
            <X size={20} />
          </button>

          <div className="mb-10">
            <h2 id="app-workflow-title" className="text-xl font-black text-slate-950 dark:text-white mb-2 leading-tight [text-wrap:balance]">
              Apply for
              <br />
              <span className="text-purple-700 dark:text-purple-400">{opportunity.programme_name}</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {opportunity.issuer_name} · {opportunity.geo_scope}
            </p>
          </div>

          <div className="flex-1 relative space-y-9">
            <div className="absolute left-[19px] top-6 bottom-8 w-px bg-slate-200 dark:bg-white/10" />

            {workflowSteps.map((s) => {
              const isCurrent = step === s.num;
              const isPast = step > s.num;

              return (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => {
                    if (s.num < step || (formData.businessName && formData.fundingRequested)) {
                      setStep(s.num);
                    }
                  }}
                  className="relative flex w-full items-start gap-4 text-left group"
                >
                  <div
                    className={`mt-0.5 flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center z-10 transition-all duration-200 ${
                      isCurrent
                        ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/25'
                        : isPast
                          ? 'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-black'
                          : 'bg-white dark:bg-[#0a0a1a] border border-slate-300 dark:border-white/15 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {isPast ? <Check size={17} strokeWidth={3} /> : <s.icon size={17} />}
                  </div>
                  <div className={`transition-opacity duration-200 ${isCurrent ? 'opacity-100' : isPast ? 'opacity-90 dark:opacity-80' : 'opacity-65 dark:opacity-45'}`}>
                    <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
                      Step {s.num} of 4
                    </span>
                    <p className={`text-sm font-bold mt-0.5 ${isCurrent ? 'text-slate-950 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>
                      {s.label}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{s.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile Header */}
        <div className="md:hidden p-4 border-b border-slate-200 dark:border-white/10 flex justify-between items-center bg-slate-50 dark:bg-white/[0.03]">
          <div className="min-w-0">
            <h2 className="text-base font-black text-slate-950 dark:text-white truncate">{opportunity.programme_name}</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              Step {step} of 4 · {workflowSteps[step - 1]?.label}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white transition-colors shrink-0"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col relative overflow-hidden bg-white dark:bg-gradient-to-br dark:from-[#0a0a1a] dark:to-[#111127]">
          <div className="flex-1 overflow-y-auto p-6 md:p-10 custom-scrollbar relative z-10">
            {/* Hard-Rule Eligibility Notices */}
            {autofillCtx && !autofillCtx.eligibility.eligible && (
              <div className="max-w-2xl mx-auto mb-6 rounded-2xl border border-rose-300 dark:border-rose-500/35 bg-rose-50 dark:bg-rose-500/10 p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-rose-800 dark:text-rose-300 mb-1.5">
                  <AlertTriangle size={15} /> Eligibility checks to review
                </div>
                <ul className="space-y-1 text-xs text-rose-700 dark:text-rose-200/90">
                  {autofillCtx.eligibility.blockingReasons.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
              </div>
            )}

            {autofillCtx && autofillCtx.eligibility.eligible && autofillCtx.eligibility.hasUnknowns && (
              <div className="max-w-2xl mx-auto mb-6 rounded-2xl border border-amber-300 dark:border-amber-500/35 bg-amber-50 dark:bg-amber-500/10 p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300 mb-1.5">
                  <AlertTriangle size={15} /> Complete your profile for full verification
                </div>
                <ul className="space-y-1 text-xs text-amber-900 dark:text-amber-200/90">
                  {autofillCtx.eligibility.missingDataReasons.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* STEP 1: Organisation Details + Integrated Official Funder Form */}
            {step === 1 && (
              <div className="max-w-2xl mx-auto space-y-6 animate-in slide-in-from-right-8 fade-in duration-300">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3 className="text-2xl font-black text-slate-950 dark:text-white mb-1 flex items-center gap-2">
                      <FileSignature className="text-purple-700 dark:text-purple-400" size={22} />
                      {isNonProfit ? 'Organisation & Grant Details' : 'Application Details'}
                    </h3>
                    <p className="text-slate-600 dark:text-slate-400 text-sm">
                      Prepare your core details once — StacFund formats them for your pack and Portal Launchpad.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoFill}
                    disabled={isAutoFilling}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 px-4 py-2 text-xs font-bold text-white transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {isAutoFilling ? <CheckCircle2 size={15} /> : <Sparkles size={15} />}
                    <span>{isAutoFilling ? 'Auto-filled' : 'Auto-fill Profile'}</span>
                  </button>
                </div>

                {/* Integrated Official Funder Form Panel (SEDFA Peo Pele, TREP, Amavulandlela, NYDA, KZN) */}
                {activeOfficialTemplate && (
                  <div className="rounded-2xl border border-cyan-300 dark:border-cyan-500/30 bg-cyan-50 dark:bg-cyan-500/[0.07] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs font-bold text-cyan-800 dark:text-cyan-300">
                        <ClipboardCheck size={16} />
                        <span>
                          {matchedPortalTemplate ? 'Official Online Portal Form Ready' : 'Official Fillable PDF Form Ready'}
                        </span>
                        {(portalPayload || pdfPayload) && (
                          <span className="text-emerald-700 dark:text-emerald-300">· Completed</span>
                        )}
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-950 dark:text-white">
                        {activeOfficialTemplate.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        {matchedPortalTemplate
                          ? 'Answer the exact funder portal questions here so Step 4 generates one-click copy cards tailored for every screen on the portal.'
                          : 'Fill in the official form fields directly inside StacFund and bundle the completed PDF into your application pack.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOfficialFormOpen(true)}
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 dark:bg-cyan-400 dark:hover:bg-cyan-300 px-5 py-2.5 text-xs font-black text-white dark:text-black transition-colors whitespace-nowrap"
                    >
                      <FileSignature size={15} />
                      <span>
                        {portalPayload || pdfPayload ? 'Review / Edit Official Form' : 'Open Official Form'}
                      </span>
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label htmlFor="wf-business-name" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Building size={13} className="text-slate-500 dark:text-slate-400" />
                      {isNonProfit ? 'Organisation Name' : 'Business / Organisation Name'}
                    </label>
                    <input
                      id="wf-business-name"
                      type="text"
                      value={formData.businessName}
                      onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                      placeholder={isNonProfit ? 'e.g. Ubuntu Youth Foundation' : 'e.g. Mokoena Agri (Pty) Ltd'}
                      className="w-full bg-white dark:bg-black/40 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-sm text-slate-950 dark:text-white placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/60 focus:border-purple-500/60 transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="wf-reg-number" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Hash size={13} className="text-slate-500 dark:text-slate-400" />
                      {isNonProfit ? 'CIPC / NPC / NPO Registration Number' : 'Registration Number (CIPC / NPO)'}
                    </label>
                    <input
                      id="wf-reg-number"
                      type="text"
                      value={formData.registrationNumber || formData.npoNumber}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          registrationNumber: e.target.value,
                        })
                      }
                      placeholder={isNonProfit ? 'e.g. 123-456 NPO or 2023/123456/08' : 'e.g. 2024/123456/07'}
                      className="w-full bg-white dark:bg-black/40 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-sm text-slate-950 dark:text-white placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/60 focus:border-purple-500/60 transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="wf-funding-requested" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Banknote size={13} className="text-slate-500 dark:text-slate-400" /> Funding Requested
                    </label>
                    <input
                      id="wf-funding-requested"
                      type="text"
                      placeholder="e.g. R500,000"
                      value={formData.fundingRequested}
                      onChange={(e) => setFormData({ ...formData, fundingRequested: e.target.value })}
                      className="w-full bg-white dark:bg-black/40 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400 font-bold tabular-nums placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/60 focus:border-purple-500/60 transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="wf-contact-phone" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Phone size={13} className="text-slate-500 dark:text-slate-400" /> Contact Phone / WhatsApp
                    </label>
                    <input
                      id="wf-contact-phone"
                      type="text"
                      value={formData.contactPhone}
                      onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                      placeholder="+27 71 234 5678"
                      className="w-full bg-white dark:bg-black/40 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-sm text-slate-950 dark:text-white placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/60 focus:border-purple-500/60 transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="wf-purpose" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <HelpCircle size={13} className="text-slate-500 dark:text-slate-400" />
                    {isNonProfit ? 'Grant Purpose & Community Outcomes' : 'Purpose of Funding'}
                  </label>
                  <textarea
                    id="wf-purpose"
                    rows={4}
                    placeholder={
                      isNonProfit
                        ? 'Describe the programme, beneficiaries served, and measurable impact this grant will fund...'
                        : 'Briefly describe how you will use the funds to grow, equip, or sustain your venture...'
                    }
                    value={formData.purpose}
                    onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                    className="w-full bg-white dark:bg-black/40 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-sm text-slate-950 dark:text-white placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/60 focus:border-purple-500/60 transition-colors resize-none leading-relaxed"
                  />
                </div>
              </div>
            )}

            {/* STEP 2: Business Plan Studio OR Grant & Funding Proposal Studio */}
            {step === 2 && (
              <div className="max-w-2xl mx-auto space-y-6 animate-in slide-in-from-right-8 fade-in duration-300">
                <div>
                  <h3 className="text-2xl font-black text-slate-950 dark:text-white mb-1">
                    {isNonProfit ? 'Prepare Grant Proposal or Plan' : 'Prepare Business Plan or Proposal'}
                  </h3>
                  <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                    Generate a tailored {opportunity.issuer_name}-ready narrative directly inside StacFund, or continue if your document is already uploaded in your Vault.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Proposal Studio Card (Recommended for NGOs / NPOs & Grants) */}
                  <div
                    className={`rounded-2xl border p-6 flex flex-col justify-between transition-colors ${
                      isNonProfit || isGrantOpportunity
                        ? 'border-emerald-300 dark:border-emerald-500/35 bg-emerald-50 dark:bg-emerald-500/[0.06]'
                        : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.02]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <BookOpen size={22} className="text-emerald-700 dark:text-emerald-400" />
                        {(isNonProfit || isGrantOpportunity) && (
                          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Recommended for grants &amp; NGOs</span>
                        )}
                      </div>
                      <h4 className="text-lg font-bold text-slate-950 dark:text-white">Grant &amp; Funding Proposal</h4>
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        Tailored motivation, programme impact, budget breakdown, and funder alignment — ideal for NGOs, NPOs, CSI grants, and youth funds.
                      </p>
                      {hasSavedProposal && (
                        <p className="mt-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                          <CheckCircle2 size={14} /> Saved: {savedProposals[0].title}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={openProposalStudio}
                      className="mt-5 w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 px-4 py-2.5 text-xs font-black text-white dark:text-black flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <Wand2 size={15} />
                      <span>{hasSavedProposal ? 'Open / Edit Proposal' : 'Open Proposal Studio'}</span>
                    </button>
                  </div>

                  {/* Business Plan Studio Card */}
                  <div
                    className={`rounded-2xl border p-6 flex flex-col justify-between transition-colors ${
                      !isNonProfit && !isGrantOpportunity
                        ? 'border-purple-300 dark:border-purple-500/40 bg-purple-50 dark:bg-purple-500/[0.07]'
                        : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.02]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <Briefcase size={22} className="text-purple-700 dark:text-purple-400" />
                        {!isNonProfit && !isGrantOpportunity && (
                          <span className="text-xs font-semibold text-purple-700 dark:text-purple-300">Recommended for DFIs &amp; loans</span>
                        )}
                      </div>
                      <h4 className="text-lg font-bold text-slate-950 dark:text-white">Funder-Ready Business Plan</h4>
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        Comprehensive plan with 3-year ZAR financial projections, market analysis, and job-creation metrics for DFIs, banks, and blended finance.
                      </p>
                      {hasSavedPlan && (
                        <p className="mt-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                          <CheckCircle2 size={14} /> Saved: {savedPlans[0].title}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={openBusinessPlanStudio}
                      className="mt-5 w-full min-h-[44px] rounded-xl bg-purple-600 hover:bg-purple-500 px-4 py-2.5 text-xs font-black text-white flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <Wand2 size={15} />
                      <span>{hasSavedPlan ? 'Open / Edit Business Plan' : 'Open Business Plan Studio'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Compliance & Governance Documents */}
            {step === 3 && (
              <div className="max-w-2xl mx-auto space-y-6 animate-in slide-in-from-right-8 fade-in duration-300">
                <div>
                  <h3 className="text-2xl font-black text-slate-950 dark:text-white mb-1 flex items-center gap-2">
                    <ShieldCheck className="text-emerald-700 dark:text-emerald-400" size={22} />
                    {isNonProfit ? 'Governance & Compliance Vault' : 'Compliance Files'}
                  </h3>
                  <p className="text-slate-600 dark:text-slate-400 text-sm">
                    Select the verified files to package in upload order for {opportunity.issuer_name}.
                  </p>
                </div>

                {opportunity.required_documents && opportunity.required_documents.length > 0 && (
                  <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.02] p-5">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-300 mb-2">
                      Requested by {opportunity.issuer_name}
                    </p>
                    <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                      {opportunity.required_documents.map((req, idx) => (
                        <span key={req}>
                          {idx > 0 && <span className="mr-3 text-slate-400" aria-hidden="true">·</span>}
                          {req}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-black/30 overflow-hidden">
                  {userDocs.length > 0 ? (
                    <div className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                      {userDocs.map((docItem) => {
                        const isSelected = selectedDocs.includes(docItem.id);
                        return (
                          <button
                            type="button"
                            key={docItem.id}
                            onClick={() => toggleDocSelection(docItem.id)}
                            className={`w-full px-5 py-4 flex items-center justify-between gap-4 text-left transition-colors ${
                              isSelected ? 'bg-purple-50 dark:bg-purple-500/10' : 'hover:bg-white dark:hover:bg-white/[0.03]'
                            }`}
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div
                                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                  isSelected ? 'bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300' : 'bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-transparent text-slate-600 dark:text-slate-400'
                                }`}
                              >
                                <FileCheck size={18} />
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-sm text-slate-950 dark:text-white truncate">{docItem.name}</p>
                                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                                  {docItem.category || 'General'} · {docItem.uploadDate}
                                </p>
                              </div>
                            </div>
                            <div
                              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                isSelected ? 'bg-purple-600 dark:bg-purple-500 text-white' : 'border border-slate-300 dark:border-white/20 bg-white dark:bg-black/40'
                              }`}
                            >
                              {isSelected && <Check size={14} strokeWidth={3} />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-10 px-6">
                      <Upload size={24} className="text-slate-500 dark:text-slate-400 mx-auto mb-3" />
                      <p className="text-slate-950 dark:text-white font-bold text-sm mb-1">No documents in your Vault yet</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                        {isNonProfit
                          ? 'Upload your DSD NPO certificate, PBO/Section 18A letter, constitution, and board IDs in Organisation Profile to bundle them automatically.'
                          : 'Upload your CIPC registration, SARS Tax PIN, bank statements, and director IDs in Profile to bundle them automatically.'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 4: Guided Portal Launchpad */}
            {step === 4 && (
              <div className="max-w-2xl mx-auto space-y-6 animate-in slide-in-from-right-8 fade-in duration-300">
                <div>
                  <h3 className="text-2xl font-black text-slate-950 dark:text-white mb-1">Guided Portal Launchpad</h3>
                  <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                    Everything is prepared and verified. Open {opportunity.issuer_name}&apos;s portal, copy your answers cleanly field by field, upload your pack, and save your submission reference below.
                  </p>
                </div>

                {/* 1. One-click Copyable Answer Cards */}
                <PortalCopyCards
                  sections={launchpadCopySections}
                  rawJsonText={portalPayload?.jsonText}
                  jsonFileName={`${matchedPortalTemplate?.id || opportunity.opportunity_id}.json`}
                  heading={
                    matchedPortalTemplate && portalPayload
                      ? `${matchedPortalTemplate.title} — One-Click Copy Cards`
                      : `${opportunity.programme_name} — One-Click Copy Cards`
                  }
                />

                {/* Prompt to complete official portal template if available & not yet filled */}
                {matchedPortalTemplate && !portalPayload && (
                  <div className="rounded-2xl border border-cyan-300 dark:border-cyan-500/25 bg-cyan-50 dark:bg-cyan-500/[0.06] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-cyan-900 dark:text-cyan-100/90 leading-relaxed">
                      Want every single {opportunity.programme_name} portal question pre-formatted here? Complete the official form wizard first.
                    </p>
                    <button
                      type="button"
                      onClick={() => setOfficialFormOpen(true)}
                      className="shrink-0 min-h-[40px] rounded-xl border border-cyan-300 dark:border-cyan-400/40 bg-white dark:bg-cyan-500/15 hover:bg-cyan-100 dark:hover:bg-cyan-500/25 px-4 py-2 text-xs font-bold text-cyan-800 dark:text-cyan-200 whitespace-nowrap transition-colors"
                    >
                      Fill Official Questions
                    </button>
                  </div>
                )}

                {/* 2. Pack Contents & Portal Instructions */}
                <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-black/35 divide-y divide-slate-200 dark:divide-white/[0.08] overflow-hidden">
                  <div className="px-5 py-4">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-300 mb-3">Submission Pack (.zip)</h4>
                    <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeAppForm}
                          onChange={(e) => setIncludeAppForm(e.target.checked)}
                          className="rounded border-slate-400 dark:border-slate-600 bg-white dark:bg-black"
                        />
                        <span>01_Application_Summary.txt</span>
                      </label>
                      {hasSavedPlan && (
                        <label className="flex items-center gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={includeBusinessPlan}
                            onChange={(e) => setIncludeBusinessPlan(e.target.checked)}
                            className="rounded border-slate-400 dark:border-slate-600 bg-white dark:bg-black"
                          />
                          <span>02_Business_Plan.txt ({savedPlans[0].title})</span>
                        </label>
                      )}
                      {hasSavedProposal && (
                        <label className="flex items-center gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={includeProposal}
                            onChange={(e) => setIncludeProposal(e.target.checked)}
                            className="rounded border-slate-400 dark:border-slate-600 bg-white dark:bg-black"
                          />
                          <span>02_Funding_Proposal.txt ({savedProposals[0].title})</span>
                        </label>
                      )}
                      {pdfPayload && (
                        <div className="flex items-center gap-3 text-emerald-700 dark:text-emerald-300">
                          <Check size={14} />
                          <span>01_{pdfPayload.fileName} (Official filled PDF)</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between pt-1 text-slate-600 dark:text-slate-400">
                        <span className="tabular-nums">
                          03_Compliance_Docs/ · {selectedDocs.length} vault file{selectedDocs.length === 1 ? '' : 's'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setStep(3)}
                          className="text-xs font-semibold text-purple-700 dark:text-purple-300 hover:text-purple-900 dark:hover:text-white transition-colors"
                        >
                          Edit files
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-4">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-300 mb-2">How to submit on the official portal</h4>
                    <ol className="list-decimal pl-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {portalInstructionsList.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ol>
                  </div>
                </div>

                {/* 3. Primary Launch Actions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleDownloadPack}
                    disabled={
                      isDownloadingPack ||
                      (!includeAppForm && !includeBusinessPlan && !includeProposal && selectedDocs.length === 0)
                    }
                    className="min-h-[52px] rounded-xl border border-slate-300 dark:border-white/15 bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.05] dark:hover:bg-white/[0.09] px-5 py-3.5 text-sm font-bold text-slate-950 dark:text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    {isDownloadingPack ? <Loader2 className="animate-spin" size={17} /> : <Download size={17} />}
                    <span>
                      {isDownloadingPack
                        ? 'Packaging ZIP...'
                        : packDownloaded
                          ? 'Download Pack Again'
                          : '1. Download Pack (.ZIP)'}
                    </span>
                  </button>

                  {officialPortalUrl ? (
                    <a
                      href={officialPortalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[52px] rounded-xl bg-cyan-600 hover:bg-cyan-700 dark:bg-cyan-400 dark:hover:bg-cyan-300 px-5 py-3.5 text-sm font-black text-white dark:text-black flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <ExternalLink size={17} />
                      <span>2. Open Official Portal</span>
                    </a>
                  ) : (
                    <div className="min-h-[52px] rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] px-4 py-3 text-xs text-slate-700 dark:text-slate-300 flex items-center gap-2">
                      <Send size={15} className="shrink-0 text-slate-500 dark:text-slate-400" />
                      <span>
                        {opportunity.contact_email
                          ? `Submit pack to ${opportunity.contact_email}`
                          : 'Follow the submission steps in your summary file.'}
                      </span>
                    </div>
                  )}
                </div>

                {/* 4. Optional Portal Reference Tracking + Final Confirmation */}
                <div className="rounded-2xl border border-emerald-300 dark:border-emerald-500/25 bg-emerald-50 dark:bg-emerald-500/[0.06] p-5 space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-emerald-900 dark:text-emerald-200 block">
                      Portal Reference Number (optional — saved to your Dashboard tracker)
                    </label>
                    <input
                      type="text"
                      value={portalReference}
                      onChange={(e) => setPortalReference(e.target.value)}
                      placeholder="e.g. SEDFA-2026-004812"
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-black/40 px-4 py-3 text-sm text-slate-950 dark:text-white placeholder-slate-500 focus:border-emerald-500 dark:focus:border-emerald-400/60 focus:outline-none font-mono"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleMarkSubmitted}
                    disabled={isMarkingSubmitted}
                    className="w-full min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 disabled:opacity-60 text-white dark:text-black font-black text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    {isMarkingSubmitted ? <Loader2 size={17} className="animate-spin" /> : <CheckCircle2 size={17} />}
                    <span>
                      {isMarkingSubmitted ? 'Recording Submission...' : '3. Mark as Submitted & Track'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Footer Navigation */}
          <div className="px-6 py-4 border-t border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/30 flex flex-col sm:flex-row justify-between items-center gap-3 relative z-20">
            <button
              type="button"
              onClick={() => setStep(Math.max(1, step - 1))}
              disabled={step === 1 || isDownloadingPack || isMarkingSubmitted}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl font-bold text-sm text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/5 transition-colors disabled:opacity-0 flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <ArrowLeft size={16} /> Back
            </button>

            {step < 4 ? (
              <button
                type="button"
                onClick={async () => {
                  if (step === 1) {
                    await saveDraft();
                  }
                  setStep(Math.min(4, step + 1));
                }}
                disabled={isDownloadingPack || (step === 1 && (!formData.businessName || !formData.fundingRequested))}
                className="w-full sm:w-auto min-h-[44px] px-8 py-2.5 rounded-xl font-black text-sm bg-purple-600 text-white hover:bg-purple-500 transition-colors disabled:opacity-45 flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <span>Continue</span> <ArrowRight size={16} />
              </button>
            ) : (
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400 flex items-center gap-2">
                <ShieldCheck size={15} className="text-emerald-700 dark:text-emerald-400" />
                <span>Verified StacFund Portal Launchpad</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApplicationWorkflow;
