// components/ApplicationWorkflow.tsx
import React, { useState, useEffect } from 'react';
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
} from 'lucide-react';
import JSZip from 'jszip';
import { FundingOpportunityDb, User, ApplicationStatus, AppDocument } from '../types';
import { buildAutofillContext } from '../services/autofillContext';
import type { AutofillContext } from '../services/autofillContext';
import { db, handleFirestoreError, OperationType } from '../services/firebase';
import { addDoc, collection, updateDoc, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { getDocumentContent } from '../services/documentStorage';
import { listSavedPlans, getPlanDoc, type SavedDocSummary } from '../services/studioDocs';
import { planToPlainText } from '../utils/plainTextExport';
import { showToast } from './FeedbackProvider';

import BusinessPlanStudio from './businessPlan/BusinessPlanStudio';
import { canUsePaidDraftingTools } from '../utils/pricing';

interface ApplicationWorkflowProps {
  opportunity: FundingOpportunityDb;
  user: User;
  onClose: () => void;
  onComplete: () => void;
  onUpgrade?: () => void;
}

const steps = [
  { num: 1, label: 'Application Form', description: 'Basic details required', icon: FileSignature },
  { num: 2, label: 'Business Plan', description: 'Funder-ready proposal', icon: Briefcase },
  { num: 3, label: 'Compliance Docs', description: 'Select attached files', icon: ShieldCheck },
  { num: 4, label: 'Pack & Submit', description: 'Download & submit on portal', icon: Send },
];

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
  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  const [includeAppForm, setIncludeAppForm] = useState(true);
  const [includeBusinessPlan, setIncludeBusinessPlan] = useState(true);

  const [planStudioOpen, setPlanStudioOpen] = useState(false);

  const [formData, setFormData] = useState({
    businessName: user.businessName || '',
    registrationNumber: '',
    fundingRequested: '',
    purpose: '',
    contactName: '',
    contactEmail: user.email || '',
    contactPhone: user.whatsapp || '',
  });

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
  }, [user.id, opportunity.opportunity_id]);

  const refreshSavedPlans = async () => {
    try {
      const plans = await listSavedPlans(user.id);
      setSavedPlans(plans);
    } catch {
      setSavedPlans([]);
    }
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const userDocRef = doc(db, 'users', user.id);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists() && userDoc.data().profile) {
          const parsed = userDoc.data().profile;
          setFormData((prev) => ({
            ...prev,
            registrationNumber: parsed.registration || '',
            businessName: parsed.name || prev.businessName,
            contactPhone: parsed.whatsapp || prev.contactPhone,
          }));
        }
      } catch (e) {
        console.error('Error fetching profile data', e);
      }
    };
    fetchProfile();
    refreshSavedPlans();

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
            return cat.includes('cipc') || cat.includes('tax') || name.includes('cipc') || name.includes('tax');
          })
          .map((d) => d.id);
        setSelectedDocs(preselected);
      } catch (error) {
        console.error('Error fetching documents:', error);
      }
    };
    fetchDocs();
  }, [user.id]);

  const handleAutoFill = async () => {
    setIsAutoFilling(true);
    try {
      let parsed: Record<string, unknown> = {};
      if (autofillCtx) {
        parsed = autofillCtx.profile as Record<string, unknown>;
      } else {
        const userDocRef = doc(db, 'users', user.id);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists() && userDoc.data().profile) {
          parsed = userDoc.data().profile as Record<string, unknown>;
        }
      }

      let suggestedFunding = '';
      if (autofillCtx?.suggestedTier) {
        const t = autofillCtx.suggestedTier;
        suggestedFunding =
          t.amount_max !== null ? String(t.amount_max) : t.amount_min !== null ? String(t.amount_min) : '';
      }

      setFormData((prev) => ({
        ...prev,
        businessName: (parsed.name as string) || user.businessName || prev.businessName,
        registrationNumber: (parsed.registration as string) || prev.registrationNumber,
        contactEmail: user.email || prev.contactEmail,
        contactPhone: user.whatsapp || (parsed.whatsapp as string) || prev.contactPhone,
        fundingRequested: prev.fundingRequested || suggestedFunding,
      }));
      showToast('Application form auto-filled from your business profile.', 'success');
    } catch (error) {
      console.error('Error auto-filling from profile', error);
      showToast('Could not auto-fill from profile.', 'warning');
    }

    setTimeout(() => setIsAutoFilling(false), 500);
  };

  const openBusinessPlanStudio = () => {
    if (!canUsePaidDraftingTools(user.subscriptionPlan) && onUpgrade) {
      onUpgrade();
      return;
    }
    setPlanStudioOpen(true);
  };

  const toggleDocSelection = (docId: string) => {
    setSelectedDocs((prev) => (prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]));
  };

  const upsertApplicationRecord = async (status: ApplicationStatus, submissionMethod?: string) => {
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

    const recordData = {
      opportunityId: opportunity.opportunity_id,
      opportunityTitle: opportunity.programme_name,
      provider: opportunity.issuer_name,
      logoUrl,
      status,
      ...(submissionMethod ? { submissionMethod } : {}),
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
      handleFirestoreError(e, OperationType.UPDATE, `users/${user.id}/applications`);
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
          'APPLICANT DETAILS',
          '-----------------',
          `Business Name: ${formData.businessName}`,
          `Registration Number: ${formData.registrationNumber || 'Not provided'}`,
          `Funding Requested: ${formData.fundingRequested || 'Not specified'}`,
          `Contact Email: ${formData.contactEmail}`,
          `Contact Phone: ${formData.contactPhone || 'Not provided'}`,
          '',
          'PURPOSE OF FUNDING',
          '------------------',
          formData.purpose || 'Not specified',
          '',
          'REQUIRED DOCUMENTS CHECKLIST',
          '----------------------------',
          ...(opportunity.required_documents || []).map((d) => `[ ] ${d}`),
        ];
        zip.file('01_Application_Summary.txt', summaryLines.join('\n'));
      }

      if (includeBusinessPlan && savedPlans.length > 0) {
        try {
          const latestPlan = await getPlanDoc(user.id, savedPlans[0].id);
          if (latestPlan) {
            zip.file('02_Business_Plan.txt', planToPlainText(latestPlan));
          }
        } catch (planErr) {
          console.warn('Could not bundle saved business plan:', planErr);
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
        `Application Pack downloaded (${attachedFiles} compliance file${attachedFiles === 1 ? '' : 's'} included). Submit it on the official portal next!`,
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
      await upsertApplicationRecord(ApplicationStatus.SUBMITTED, 'OFFICIAL_PORTAL');
      onComplete();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.id}/applications`);
      showToast('Could not update application status. Please try again.', 'error');
    } finally {
      setIsMarkingSubmitted(false);
    }
  };

  const officialPortalUrl =
    opportunity.application_url && opportunity.application_url !== 'N/A'
      ? opportunity.application_url
      : opportunity.source_url || '';

  const hasSavedPlan = savedPlans.length > 0;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-300">
      {planStudioOpen && (
        <BusinessPlanStudio
          user={user}
          onClose={() => {
            setPlanStudioOpen(false);
            refreshSavedPlans();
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

      <div className="relative bg-[#0a0a1a] border border-white/10 rounded-[2rem] w-full max-w-5xl h-[90vh] flex flex-col md:flex-row shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
        {/* Sidebar Flow Diagram */}
        <div className="hidden md:flex flex-col w-[300px] border-r border-white/5 bg-gradient-to-b from-white/5 to-transparent p-8">
          <button
            onClick={onClose}
            className="self-start p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors mb-12"
            aria-label="Close application workflow"
          >
            <X size={20} />
          </button>

          <div className="mb-12">
            <h2 className="text-xl font-black text-white mb-2 leading-tight">
              Apply for
              <br />
              <span className="text-purple-400">{opportunity.programme_name}</span>
            </h2>
            <p className="text-xs text-gray-500 uppercase tracking-widest">{opportunity.issuer_name}</p>
          </div>

          <div className="flex-1 relative space-y-12">
            <div className="absolute left-[19px] top-6 bottom-8 w-0.5 bg-gradient-to-b from-purple-500/50 via-white/5 to-transparent"></div>

            {steps.map((s) => {
              const isCurrent = step === s.num;
              const isPast = step > s.num;

              return (
                <div key={s.num} className="relative flex items-start gap-4">
                  <div
                    className={`mt-1 flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center shadow-xl z-10 transition-all duration-500 ${
                      isCurrent
                        ? 'bg-purple-500 text-white shadow-purple-500/30 scale-110'
                        : isPast
                          ? 'bg-white text-black'
                          : 'bg-black border-2 border-white/10 text-gray-600'
                    }`}
                  >
                    {isPast ? <Check size={18} /> : <s.icon size={18} />}
                  </div>
                  <div className={`transition-all duration-300 ${isCurrent ? 'opacity-100' : 'opacity-40'}`}>
                    <h4 className={`text-sm font-black uppercase tracking-wider mb-1 ${isCurrent ? 'text-white' : 'text-gray-300'}`}>
                      Step {s.num}
                    </h4>
                    <p className={`text-sm font-bold ${isCurrent ? 'text-purple-300' : 'text-gray-500'}`}>{s.label}</p>
                    <p className="text-xs text-gray-600 mt-1">{s.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mobile Header */}
        <div className="md:hidden p-4 border-b border-white/10 flex justify-between items-center bg-white/5">
          <div>
            <h2 className="text-base font-black text-white truncate max-w-[200px]">{opportunity.programme_name}</h2>
            <p className="text-[10px] text-gray-400 uppercase tracking-widest">Step {step} of 4</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col relative overflow-hidden bg-gradient-to-br from-[#0a0a1a] to-[#12122b]">
          <div className="flex-1 overflow-y-auto p-6 md:p-12 custom-scrollbar relative z-10">
            {autofillCtx && !autofillCtx.eligibility.eligible && (
              <div className="max-w-2xl mx-auto mb-6 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 animate-in slide-in-from-top-4 fade-in">
                <div className="flex items-center gap-2 font-black uppercase tracking-wider text-[10px] text-rose-300 mb-2">
                  <AlertTriangle size={14} /> Hard-rule issues
                </div>
                <ul className="space-y-1 text-xs text-rose-200/90">
                  {autofillCtx.eligibility.blockingReasons.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
                <p className="text-[11px] text-rose-300/70 mt-2">
                  You can still prepare your pack, but verify these eligibility requirements before submitting.
                </p>
              </div>
            )}

            {autofillCtx && autofillCtx.eligibility.eligible && autofillCtx.eligibility.hasUnknowns && (
              <div className="max-w-2xl mx-auto mb-6 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 animate-in slide-in-from-top-4 fade-in">
                <div className="flex items-center gap-2 font-black uppercase tracking-wider text-[10px] text-amber-300 mb-2">
                  <AlertTriangle size={14} /> Missing profile data
                </div>
                <ul className="space-y-1 text-xs text-amber-200/90">
                  {autofillCtx.eligibility.missingDataReasons.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
              </div>
            )}

            {autofillCtx && autofillCtx.missingDocuments.length > 0 && (
              <div className="max-w-2xl mx-auto mb-6 rounded-2xl border border-cyan-500/30 bg-cyan-500/5 p-4 animate-in slide-in-from-top-4 fade-in">
                <div className="flex items-center gap-2 font-black uppercase tracking-wider text-[10px] text-cyan-300 mb-2">
                  <FileText size={14} /> Documents requested by funder
                </div>
                <p className="text-xs text-cyan-100/80">
                  Recommended documents: <span className="font-bold">{autofillCtx.missingDocuments.join(', ')}</span>.
                </p>
              </div>
            )}

            {/* STEP 1: Form */}
            {step === 1 && (
              <div className="max-w-2xl mx-auto animate-in slide-in-from-right-8 fade-in duration-500">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h3 className="text-2xl font-black mb-2 flex items-center gap-2">
                      <FileSignature className="text-purple-400" /> Basic Details
                    </h3>
                    <p className="text-gray-400 text-sm">Provide the core details to include in your submission pack.</p>
                  </div>
                  <button
                    onClick={handleAutoFill}
                    disabled={isAutoFilling}
                    className="group relative inline-flex h-10 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 px-4 font-bold text-neutral-50 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70"
                  >
                    <span className="mr-2 flex items-center justify-center">
                      {isAutoFilling ? (
                        <CheckCircle2 size={16} />
                      ) : (
                        <Sparkles size={16} className="text-purple-200 group-hover:text-white transition-colors" />
                      )}
                    </span>
                    <span className="text-sm">{isAutoFilling ? 'Auto-filled!' : 'Auto-fill'}</span>
                  </button>
                </div>

                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
                    <div className="space-y-2">
                      <label className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-2">
                        <Building size={14} className="text-gray-600" /> Business Name
                      </label>
                      <input
                        type="text"
                        value={formData.businessName}
                        onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                        className="w-full bg-black/40 border border-white/5 rounded-2xl px-4 py-4 text-white focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50 transition-all font-medium"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-2">
                        <Hash size={14} className="text-gray-600" /> Reg Number (optional)
                      </label>
                      <input
                        type="text"
                        value={formData.registrationNumber}
                        onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                        className="w-full bg-black/40 border border-white/5 rounded-2xl px-4 py-4 text-white focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50 transition-all font-medium"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-2">
                        <Banknote size={14} className="text-gray-600" /> Funding Requested
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. R500,000"
                        value={formData.fundingRequested}
                        onChange={(e) => setFormData({ ...formData, fundingRequested: e.target.value })}
                        className="w-full bg-black/40 border border-white/5 rounded-2xl px-4 py-4 text-emerald-400 font-bold focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50 transition-all placeholder:text-emerald-900/50"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-2">
                        <Phone size={14} className="text-gray-600" /> Contact Phone
                      </label>
                      <input
                        type="text"
                        value={formData.contactPhone}
                        onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                        className="w-full bg-black/40 border border-white/5 rounded-2xl px-4 py-4 text-white focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50 transition-all font-medium"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <label className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-2">
                      <HelpCircle size={14} className="text-gray-600" /> Purpose of Funding
                    </label>
                    <textarea
                      rows={4}
                      placeholder="Briefly describe how you will use the funds to grow or sustain your business..."
                      value={formData.purpose}
                      onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                      className="w-full bg-black/40 border border-white/5 rounded-2xl px-4 py-4 text-white focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50 transition-all resize-none font-medium text-sm leading-relaxed"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Business Plan Studio */}
            {step === 2 && (
              <div className="max-w-2xl mx-auto h-full flex items-center justify-center animate-in slide-in-from-right-8 fade-in duration-500">
                <div className="text-center w-full">
                  <div className="relative w-32 h-32 mx-auto mb-8">
                    <div className="absolute inset-0 bg-purple-500/20 blur-2xl rounded-full animate-pulse"></div>
                    <div className="relative bg-gradient-to-b from-purple-500/10 to-transparent border border-purple-500/20 w-full h-full rounded-full flex items-center justify-center">
                      <Wand2 size={48} className="text-purple-400" />
                    </div>
                    <div className="absolute -top-2 -right-2 bg-black border border-white/10 rounded-full p-2">
                      <Sparkles size={20} className="text-emerald-400" />
                    </div>
                  </div>

                  <h3 className="text-3xl font-black mb-4">Prepare Business Plan</h3>
                  <p className="text-gray-400 max-w-md mx-auto mb-8 text-sm leading-relaxed">
                    Generate a tailored {opportunity.issuer_name ? `${opportunity.issuer_name}-ready` : 'funder-ready'} business
                    plan with financials, compliance, and impact sections — or skip ahead if you already have one ready in your Vault.
                  </p>

                  {hasSavedPlan && (
                    <div className="mb-6 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                      <CheckCircle2 size={15} /> {savedPlans.length} saved business plan{savedPlans.length > 1 ? 's' : ''} found (
                      {savedPlans[0].title})
                    </div>
                  )}

                  <div>
                    <button
                      onClick={openBusinessPlanStudio}
                      className="relative inline-flex items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-purple-500 to-indigo-600 px-8 py-5 font-black text-white drop-shadow-[0_10px_30px_rgba(168,85,247,0.4)] transition-all hover:scale-[1.02] active:scale-[0.98]"
                    >
                      <span className="flex items-center gap-3">
                        <Wand2 size={24} />
                        {hasSavedPlan ? 'Open / Edit in Business Plan Studio' : 'Open Business Plan Studio'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Compliance Documents */}
            {step === 3 && (
              <div className="max-w-2xl mx-auto animate-in slide-in-from-right-8 fade-in duration-500">
                <div className="mb-8">
                  <h3 className="text-2xl font-black mb-2 flex items-center gap-2">
                    <ShieldCheck className="text-emerald-400" /> Compliance Files
                  </h3>
                  <p className="text-gray-400 text-sm">Select the documents to include in your downloadable application pack.</p>
                </div>

                <div className="bg-black/30 border border-white/5 rounded-[2rem] p-2 mb-8">
                  {userDocs.length > 0 ? (
                    <div className="grid gap-2">
                      {userDocs.map((docItem) => {
                        const isSelected = selectedDocs.includes(docItem.id);
                        return (
                          <div
                            key={docItem.id}
                            onClick={() => toggleDocSelection(docItem.id)}
                            className={`p-5 rounded-[1.5rem] cursor-pointer flex items-center justify-between transition-all group ${
                              isSelected
                                ? 'bg-purple-500/10 shadow-[inset_0_0_0_1px_rgba(168,85,247,0.5)]'
                                : 'bg-white/5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.05)] hover:bg-white/10'
                            }`}
                          >
                            <div className="flex items-center gap-4">
                              <div
                                className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${
                                  isSelected
                                    ? 'bg-purple-500/20 text-purple-400'
                                    : 'bg-black text-gray-500 group-hover:text-gray-300'
                                }`}
                              >
                                <FileCheck size={20} />
                              </div>
                              <div>
                                <p
                                  className={`font-bold text-sm transition-colors ${
                                    isSelected ? 'text-white' : 'text-gray-300 group-hover:text-white'
                                  }`}
                                >
                                  {docItem.name}
                                </p>
                                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-1">
                                  {docItem.category || 'General'}
                                </p>
                              </div>
                            </div>
                            <div
                              className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
                                isSelected ? 'bg-purple-500 text-white' : 'bg-black border border-white/10'
                              }`}
                            >
                              {isSelected && <Check size={14} strokeWidth={3} />}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-12 px-6">
                      <div className="w-16 h-16 rounded-3xl bg-white/5 flex items-center justify-center mx-auto mb-4 border border-white/10">
                        <Upload size={24} className="text-gray-500" />
                      </div>
                      <p className="text-white font-bold mb-2">No documents in vault</p>
                      <p className="text-xs text-gray-400 max-w-sm mx-auto">
                        Upload your CIPC, tax clearance, and ID documents in your Documents Vault to bundle them automatically.
                      </p>
                    </div>
                  )}
                </div>

                {hasSavedPlan ? (
                  <div className="bg-gradient-to-r from-emerald-500/10 to-transparent border border-emerald-500/20 rounded-2xl p-6 flex items-start gap-4">
                    <div className="p-2 bg-emerald-500/20 rounded-xl text-emerald-400">
                      <CheckCircle2 size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-emerald-400 mb-1">Saved Business Plan Ready</h4>
                      <p className="text-xs text-emerald-300/80 leading-relaxed font-medium">
                        &ldquo;{savedPlans[0].title}&rdquo; will be included automatically in your downloadable ZIP pack.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="font-bold text-white mb-1">No Business Plan Saved Yet</h4>
                      <p className="text-xs text-gray-400 leading-relaxed">
                        You can continue without one, or draft a tailored plan in Business Plan Studio first.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={openBusinessPlanStudio}
                      className="px-4 py-2.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 text-purple-300 text-xs font-black uppercase tracking-wider shrink-0"
                    >
                      Open Studio
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* STEP 4: Download Pack & Submit on Official Portal */}
            {step === 4 && (
              <div className="max-w-2xl mx-auto h-full flex flex-col justify-center animate-in slide-in-from-right-8 fade-in duration-500">
                <div className="text-center mb-8">
                  <h3 className="text-3xl font-black mb-3">Download Pack &amp; Submit</h3>
                  <p className="text-gray-400 text-sm max-w-md mx-auto">
                    Download your ready-to-submit ZIP bundle, submit it directly on {opportunity.issuer_name}&apos;s official
                    portal, then mark your application as submitted to track it on your Launchpad.
                  </p>
                </div>

                <div className="bg-black/40 border border-white/5 rounded-[2rem] p-7 mb-8 relative overflow-hidden backdrop-blur-xl">
                  <h4 className="font-black text-xs uppercase tracking-[0.2em] text-gray-500 mb-5">Pack Contents (.zip)</h4>

                  <div className="space-y-2 relative z-10">
                    <label className="flex items-center gap-4 p-4 rounded-2xl border border-white/5 bg-white/[0.02] cursor-pointer hover:bg-white/[0.04] transition-colors">
                      <div className="relative flex items-center justify-center">
                        <input
                          type="checkbox"
                          checked={includeAppForm}
                          onChange={(e) => setIncludeAppForm(e.target.checked)}
                          className="peer sr-only"
                        />
                        <div className="w-5 h-5 rounded border-2 border-gray-600 peer-checked:bg-purple-500 peer-checked:border-purple-500 flex items-center justify-center transition-colors">
                          <Check size={12} className="text-transparent peer-checked:text-white" strokeWidth={4} />
                        </div>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
                        <FileSignature size={18} />
                      </div>
                      <span className={`font-bold text-sm ${includeAppForm ? 'text-white' : 'text-gray-500'}`}>
                        01_Application_Summary.txt
                      </span>
                    </label>

                    {hasSavedPlan && (
                      <label className="flex items-center gap-4 p-4 rounded-2xl border border-white/5 bg-white/[0.02] cursor-pointer hover:bg-white/[0.04] transition-colors">
                        <div className="relative flex items-center justify-center">
                          <input
                            type="checkbox"
                            checked={includeBusinessPlan}
                            onChange={(e) => setIncludeBusinessPlan(e.target.checked)}
                            className="peer sr-only"
                          />
                          <div className="w-5 h-5 rounded border-2 border-gray-600 peer-checked:bg-purple-500 peer-checked:border-purple-500 flex items-center justify-center transition-colors">
                            <Check size={12} className="text-transparent peer-checked:text-white" strokeWidth={4} />
                          </div>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
                          <Briefcase size={18} />
                        </div>
                        <span className={`font-bold text-sm ${includeBusinessPlan ? 'text-white' : 'text-gray-500'}`}>
                          02_Business_Plan.txt
                        </span>
                      </label>
                    )}

                    <div className="flex items-center gap-4 p-4 rounded-2xl border border-white/5 bg-white/[0.02]">
                      <div className="w-5 h-5 rounded border-2 bg-emerald-500 border-emerald-500 flex items-center justify-center">
                        <Check size={12} className="text-white" strokeWidth={4} />
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                        <ShieldCheck size={18} />
                      </div>
                      <span className="font-bold text-sm text-white">03_Compliance_Docs/</span>
                      <span className="text-xs font-bold text-gray-400 bg-black px-2 py-1 rounded-lg ml-1">
                        {selectedDocs.length} file{selectedDocs.length === 1 ? '' : 's'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="ml-auto text-xs font-bold text-gray-400 hover:text-white uppercase tracking-wider bg-white/5 px-3 py-2 rounded-lg transition-colors"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <button
                    type="button"
                    onClick={handleDownloadPack}
                    disabled={isDownloadingPack || (!includeAppForm && !includeBusinessPlan && selectedDocs.length === 0)}
                    className="group flex flex-col items-start justify-between rounded-2xl bg-gradient-to-br from-indigo-500/90 to-purple-600/90 hover:from-indigo-500 hover:to-purple-600 p-6 font-black text-white transition-all disabled:opacity-50 text-left border border-white/10 shadow-[0_4px_20px_rgba(168,85,247,0.3)]"
                  >
                    <div className="p-3 bg-white/20 rounded-xl mb-4 inline-block">
                      {isDownloadingPack ? <Loader2 className="animate-spin" size={22} /> : <Download size={22} />}
                    </div>
                    <h4 className="text-lg mb-1">
                      {isDownloadingPack
                        ? 'Packaging ZIP...'
                        : packDownloaded
                          ? 'Download Pack Again (.ZIP)'
                          : '1. Download Pack (.ZIP)'}
                    </h4>
                    <p className="text-xs text-white/85 font-medium leading-relaxed">
                      Bundles your application summary, saved plan, and selected vault compliance documents.
                    </p>
                  </button>

                  {officialPortalUrl ? (
                    <a
                      href={officialPortalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex flex-col items-start justify-between rounded-2xl bg-white/5 border border-cyan-500/30 hover:bg-cyan-500/10 p-6 font-black text-white transition-all text-left"
                    >
                      <div className="p-3 bg-cyan-500/15 text-cyan-400 rounded-xl mb-4 inline-block">
                        <ExternalLink size={22} />
                      </div>
                      <h4 className="text-lg mb-1 text-cyan-300">2. Open Official Portal</h4>
                      <p className="text-xs text-gray-300 font-medium leading-relaxed">
                        Opens {opportunity.issuer_name}&apos;s verified submission portal in a new tab so you can upload your pack.
                      </p>
                    </a>
                  ) : (
                    <div className="rounded-2xl bg-white/5 border border-white/10 p-6 flex flex-col justify-between">
                      <div className="p-3 bg-white/10 text-gray-400 rounded-xl mb-4 inline-block w-fit">
                        <Send size={22} />
                      </div>
                      <h4 className="text-lg font-black mb-1">2. Submit Offline / Email</h4>
                      <p className="text-xs text-gray-400 font-medium leading-relaxed">
                        {opportunity.contact_email
                          ? `Email your ZIP pack to ${opportunity.contact_email}.`
                          : 'Follow the funder submission instructions included in your summary file.'}
                      </p>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleMarkSubmitted}
                  disabled={isMarkingSubmitted}
                  className="w-full py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-950/30"
                >
                  {isMarkingSubmitted ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                  {isMarkingSubmitted ? 'Recording Submission...' : '3. I Have Submitted — Track Application'}
                </button>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-6 border-t border-white/5 bg-black/20 flex flex-col sm:flex-row justify-between items-center gap-4 relative z-20 backdrop-blur-md">
            <button
              onClick={() => setStep(Math.max(1, step - 1))}
              disabled={step === 1 || isDownloadingPack || isMarkingSubmitted}
              className="w-full sm:w-auto px-6 py-4 rounded-xl font-bold text-gray-400 hover:text-white hover:bg-white/5 transition-all disabled:opacity-0 flex items-center justify-center gap-2"
            >
              <ArrowLeft size={18} /> Back
            </button>

            {step < 4 && (
              <button
                onClick={async () => {
                  if (step === 1) {
                    await saveDraft();
                  }
                  setStep(Math.min(4, step + 1));
                }}
                disabled={isDownloadingPack || (step === 1 && (!formData.businessName || !formData.fundingRequested))}
                className="w-full sm:w-auto px-10 py-4 rounded-xl font-black bg-purple-600 text-white hover:bg-purple-500 transition-all disabled:opacity-50 flex items-center justify-center gap-3 shadow-[0_0_20px_rgba(168,85,247,0.2)]"
              >
                Continue <ArrowRight size={18} />
              </button>
            )}
            {step === 4 && (
              <div className="text-[10px] uppercase tracking-widest font-bold text-gray-500 flex items-center gap-2">
                <ShieldCheck size={14} className="text-emerald-500" /> Verified Official Portal Workflow
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApplicationWorkflow;
