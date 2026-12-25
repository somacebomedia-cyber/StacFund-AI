// pages/ProfileForm.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Save,
  Building2,
  FileText,
  Upload,
  X,
  File,
  CheckCircle2,
  Loader2,
  Sparkles,
  Phone,
  MessageCircle,
  BookOpen,
  PenTool,
  ChevronRight,
  Copy,
  Check,
  ShoppingBag,
  BarChart3,
  Package,
  Printer,
  Lock,
  Crown,
  CreditCard,
  Download,
  Presentation,
} from 'lucide-react';
import JSZip from 'jszip';
import { createGeminiClient } from '../services/geminiClient';
import { doc, getDoc, setDoc, collection, addDoc, getDocs, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../services/firebase';
import { handleGeminiError } from '../services/geminiError';
import { saveDocumentContent, getDocumentContent, deleteDocumentContent } from '../services/documentStorage';
import { AppDocument, User } from '../types';
import { getQuotaInfo } from '../services/tokenQuotaService';
import { getTierDisplayName, canUsePitchDeck } from '../utils/pricing';
import { showToast, showConfirm } from '../components/FeedbackProvider';
import BusinessPlanStudio from '../components/businessPlan/BusinessPlanStudio';
import ProposalStudio from '../components/proposal/ProposalStudio';
import PresentationDesigner from '../components/PresentationDesigner';
import ThemeToggle from '../components/ThemeToggle';
import {
  ENTITY_TYPE_OPTIONS,
  isNonProfitEntity,
  getRegPlaceholderForEntity,
  categorizeVaultDocument,
} from '../utils/orgTypes';
import { CosmicCardBackdrop } from '../components/ui/CosmicCardBackdrop';

interface ProfileFormProps {
  onBack: () => void;
  user: User | null;
  onUpgrade: () => void;
  onCancelSubscription?: () => void;
}

type TabType = 'business' | 'owner' | 'documents' | 'subscription';

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

function dataUrlToBase64Parts(dataUrl: string): { mimeType: string; base64: string } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], base64: match[2] };
}

const ProfileForm: React.FC<ProfileFormProps> = ({ onBack, user, onUpgrade, onCancelSubscription }) => {
  const [activeTab, setActiveTab] = useState<TabType>(() => {
    try {
      const requested = localStorage.getItem('stacfund_profile_active_tab');
      if (requested === 'business' || requested === 'owner' || requested === 'documents' || requested === 'subscription') {
        localStorage.removeItem('stacfund_profile_active_tab');
        return requested;
      }
    } catch {
      // ignore storage errors
    }
    return 'business';
  });

  const [documents, setDocuments] = useState<AppDocument[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);
  const [isScanning, setIsScanning] = useState<string | null>(null);
  const [activeStudio, setActiveStudio] = useState<'businessplan' | 'proposal' | 'pitchdeck' | null>(null);

  const [quotaInfo, setQuotaInfo] = useState(() => getQuotaInfo(user?.id, user?.subscriptionPlan));

  useEffect(() => {
    const handleTokenUpdate = () => {
      setQuotaInfo(getQuotaInfo(user?.id, user?.subscriptionPlan));
    };
    window.addEventListener('stacfund_token_usage_updated', handleTokenUpdate);
    return () => {
      window.removeEventListener('stacfund_token_usage_updated', handleTokenUpdate);
    };
  }, [user]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const [showSubmissionPack, setShowSubmissionPack] = useState(false);

  const [businessInfo, setBusinessInfo] = useState({
    name: '',
    registration: '',
    type: 'Pty Ltd',
    npoNumber: '',
    pboNumber: '',
    impactFocus: '',
    industry: '',
    description: '',
    productsServices: '',
    employees: '',
    revenue: '',
    years: '',
    whatsapp: '',
    financialData: '',
    b2bConnection: '',
    logoUrl: '',
  });

  const isNonProfit = isNonProfitEntity(businessInfo.type);

  const [ownerInfo, setOwnerInfo] = useState({
    name: '',
    idNumber: '',
    race: '',
    gender: '',
    age: '',
  });

  const [viewingDocument, setViewingDocument] = useState<AppDocument | null>(null);

  useEffect(() => {
    const fetchProfileData = async () => {
      if (!user) return;

      try {
        const userDocRef = doc(db, 'users', user.id);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          const data = userDoc.data();
          if (data.profile) {
            const normalizedType =
              data.profile.type === 'Private Company'
                ? 'Pty Ltd'
                : data.profile.type || 'Pty Ltd';
            setBusinessInfo((prev) => ({
              ...prev,
              ...data.profile,
              type: normalizedType,
              name: data.profile.name || data.businessName || user.businessName || '',
            }));
          } else {
            setBusinessInfo((prev) => ({ ...prev, name: data.businessName || user.businessName || '' }));
          }
          if (data.ownerInfo) {
            setOwnerInfo((prev) => ({ ...prev, ...data.ownerInfo }));
          }
        } else {
          setBusinessInfo((prev) => ({ ...prev, name: user.businessName || '' }));
        }

        const docsRef = collection(db, 'users', user.id, 'documents');
        const docsSnap = await getDocs(docsRef);
        const fetchedDocs = docsSnap.docs.map((d) => ({ id: d.id, ...d.data() } as AppDocument));
        setDocuments(fetchedDocs);
      } catch (error: unknown) {
        const err = error as { message?: string; code?: string };
        if (err?.message?.includes('offline') || err?.code === 'unavailable') {
          console.warn('Profile data fetch offline, will sync once connected.');
        } else {
          handleFirestoreError(error, OperationType.GET, `users/${user.id}`, "We couldn't load your profile details.");
        }
      }
    };

    fetchProfileData();
  }, [user]);

  const loadDocumentInlinePart = async (docItem: AppDocument) => {
    if (!user) return null;
    let dataUrl = docItem.content || '';
    if (!dataUrl && docItem.hasChunks) {
      dataUrl = (await getDocumentContent(user.id, docItem.id)) || '';
    }
    const parts = dataUrlToBase64Parts(dataUrl);
    if (!parts) return null;
    // Gemini supports PDF, images, plain text
    if (
      parts.mimeType.startsWith('image/') ||
      parts.mimeType === 'application/pdf' ||
      parts.mimeType.startsWith('text/')
    ) {
      return { inlineData: { mimeType: parts.mimeType, data: parts.base64 } };
    }
    return null;
  };

  const handleAIAnalyze = async (docItem: AppDocument) => {
    if (!user) return;
    setIsScanning(docItem.id);
    try {
      const ai = await createGeminiClient();
      const inlinePart = await loadDocumentInlinePart(docItem);
      const promptParts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
        {
          text: `Inspect this South African business or NGO/NPO compliance document ("${docItem.name}"). Extract ONLY factual organisation fields actually present in the document (do NOT invent or guess registration, NPO, PBO, or ID numbers). Return JSON with optional keys: "name", "registration", "npoNumber", "pboNumber", "industry", "description". Omit any field not clearly present.`,
        },
      ];
      if (inlinePart) {
        promptParts.push(inlinePart);
      }

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: promptParts,
        config: { responseMimeType: 'application/json' },
      });

      const data = JSON.parse(response.text || '{}') as Partial<typeof businessInfo>;
      const updatedInfo = {
        ...businessInfo,
        name: data.name || businessInfo.name,
        registration: data.registration || businessInfo.registration,
        npoNumber: data.npoNumber || businessInfo.npoNumber,
        pboNumber: data.pboNumber || businessInfo.pboNumber,
        industry: data.industry || businessInfo.industry,
        description: data.description || businessInfo.description,
      };
      setBusinessInfo(updatedInfo);

      await setDoc(doc(db, 'users', user.id), { profile: updatedInfo }, { merge: true });
      showToast(`Extracted details from ${docItem.name} and saved to your profile.`, 'success');
    } catch (e) {
      handleGeminiError(e);
      showToast('Could not extract details from that document. Please check your file or enter details manually.', 'error');
    } finally {
      setIsScanning(null);
    }
  };

  const handleAutoFillFromVault = async () => {
    if (!user) return;
    if (documents.length === 0) {
      showToast('No documents found in your Vault yet. Upload compliance documents first.', 'warning');
      return;
    }

    setIsSaving(true);
    try {
      const ai = await createGeminiClient();
      const promptParts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
        {
          text: `Inspect these uploaded South African business or non-profit compliance documents from the user's Vault (${documents
            .slice(0, 3)
            .map((d) => d.name)
            .join(', ')}). Extract ONLY factual profile fields found inside the documents. Never fabricate a CIPC, NPO, or PBO registration number. Return a JSON object with optional keys: "name", "registration", "npoNumber", "pboNumber", "industry", "description". Omit fields that cannot be verified.`,
        },
      ];

      for (const item of documents.slice(0, 3)) {
        const part = await loadDocumentInlinePart(item);
        if (part) promptParts.push(part);
      }

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: promptParts,
        config: { responseMimeType: 'application/json' },
      });

      const data = JSON.parse(response.text || '{}') as Partial<typeof businessInfo>;
      if (Object.values(data).some((v) => typeof v === 'string' && v.trim().length > 0)) {
        const updatedInfo = {
          ...businessInfo,
          name: data.name || businessInfo.name,
          registration: data.registration || businessInfo.registration,
          npoNumber: data.npoNumber || businessInfo.npoNumber,
          pboNumber: data.pboNumber || businessInfo.pboNumber,
          industry: data.industry || businessInfo.industry,
          description: data.description || businessInfo.description,
        };
        setBusinessInfo(updatedInfo);
        await setDoc(
          doc(db, 'users', user.id),
          { businessName: updatedInfo.name || user.businessName, profile: updatedInfo },
          { merge: true }
        );
        showToast('Vault scan complete! Verified details were added to your profile.', 'success');
      } else {
        showToast('Scan complete, but no extractable text fields were found in your uploaded files.', 'info');
      }
    } catch (e) {
      handleGeminiError(e);
      showToast('AI Vault scan failed. Please try again shortly.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAutoFillOwnerFromVault = async () => {
    if (!user) return;
    if (documents.length === 0) {
      showToast('No documents found in your Vault yet. Upload your ID or CIPC document first.', 'warning');
      return;
    }

    setIsSaving(true);
    try {
      const ai = await createGeminiClient();
      const promptParts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
        {
          text: `Inspect these uploaded South African documents (${documents
            .slice(0, 3)
            .map((d) => d.name)
            .join(', ')}). Extract ONLY factual owner, director, or trustee details clearly printed in the documents. NEVER invent or fabricate an ID number. Return a JSON object with optional keys: "name", "idNumber", "race" (African, Coloured, Indian, White, Other), "gender" (Male, Female, Other), "age". Omit any field not clearly printed.`,
        },
      ];

      for (const item of documents.slice(0, 3)) {
        const part = await loadDocumentInlinePart(item);
        if (part) promptParts.push(part);
      }

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: promptParts,
        config: { responseMimeType: 'application/json' },
      });

      const data = JSON.parse(response.text || '{}') as Partial<typeof ownerInfo>;
      if (Object.values(data).some((v) => v !== undefined && String(v).trim().length > 0)) {
        const updatedInfo = {
          ...ownerInfo,
          name: data.name || ownerInfo.name,
          idNumber: data.idNumber || ownerInfo.idNumber,
          race: data.race || ownerInfo.race,
          gender: data.gender || ownerInfo.gender,
          age: data.age ? String(data.age) : ownerInfo.age,
        };
        setOwnerInfo(updatedInfo);

        await setDoc(doc(db, 'users', user.id), { ownerInfo: updatedInfo }, { merge: true });
        showToast('Vault scan complete! Verified owner details were saved.', 'success');
      } else {
        showToast('No printed owner details could be extracted from your current files.', 'info');
      }
    } catch (e) {
      handleGeminiError(e);
      showToast('AI Vault scan failed. Please try again shortly.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveBusiness = async () => {
    if (!user) return;
    setIsSaving(true);

    try {
      const trimmedName = businessInfo.name.trim() || user.businessName || 'My Business';
      const updatedProfile = { ...businessInfo, name: trimmedName };

      await setDoc(
        doc(db, 'users', user.id),
        {
          businessName: trimmedName,
          profile: updatedProfile,
          ownerInfo,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      // Keep user_business_profiles in sync for matching & readiness
      await setDoc(
        doc(db, 'user_business_profiles', user.id),
        {
          user_id: user.id,
          businessName: trimmedName,
          industry: updatedProfile.industry || 'Other',
          entity_type: updatedProfile.type || 'Pty Ltd',
          staff_count: Number(updatedProfile.employees) || 1,
          revenue_band: updatedProfile.revenue || 'Pre-revenue',
          has_cipc_registration: Boolean(updatedProfile.registration?.trim()),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      showToast('Profile information saved successfully!', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.id}`, "We couldn't save your profile changes.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || !user) return;

    const docsRef = collection(db, 'users', user.id, 'documents');
    const MAX_BYTES = 5 * 1024 * 1024;
    setIsUploading(true);

    try {
      const uploadedDocs: AppDocument[] = [];
      for (const file of Array.from(files)) {
        if (file.size > MAX_BYTES) {
          showToast(`${file.name} exceeds the 5MB upload limit and was skipped.`, 'warning');
          continue;
        }
        const dataUrl = await readFileAsDataUrl(file);
        const newDocMeta = {
          userId: user.id,
          name: file.name,
          type: file.type || 'application/octet-stream',
          size: file.size,
          uploadDate: new Date().toLocaleDateString('en-ZA', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }),
          category: categorizeVaultDocument(file.name),
          hasChunks: true,
          createdAt: serverTimestamp(),
        };
        const ref = await addDoc(docsRef, newDocMeta);
        await saveDocumentContent(user.id, ref.id, dataUrl);
        uploadedDocs.push({ id: ref.id, ...newDocMeta } as AppDocument);
      }

      if (uploadedDocs.length > 0) {
        setDocuments((prev) => [...prev, ...uploadedDocs]);
        showToast(`${uploadedDocs.length} file(s) uploaded to your Documents Vault.`, 'success');
      }
    } catch (error) {
      console.error(error);
      handleFirestoreError(error, OperationType.CREATE, `users/${user.id}/documents`, "We couldn't upload your documents.");
    } finally {
      setIsUploading(false);
    }
  };

  const removeDocument = async (id: string) => {
    if (!user) return;
    const confirmed = await showConfirm({
      title: 'Delete Document',
      message: 'Remove this document from your vault permanently?',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!confirmed) return;

    try {
      await deleteDocumentContent(user.id, id).catch(() => undefined);
      await deleteDoc(doc(db, 'users', user.id, 'documents', id));
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      showToast('Document removed from vault.', 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${user.id}/documents/${id}`, "We couldn't remove that document.");
    }
  };

  const formatFileSize = (bytes: number) => {
    if (!bytes) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleDownloadPackZip = async () => {
    if (!user) return;
    setIsDownloadingZip(true);
    try {
      const zip = new JSZip();
      const checklistLines = [
        'STACFUND APPLICATION SUBMISSION PACK',
        '====================================',
        `${isNonProfit ? 'Organisation' : 'Business'} Name: ${businessInfo.name || user.businessName}`,
        `Entity Type: ${businessInfo.type || 'Not specified'}`,
        `Registration Number: ${businessInfo.registration || 'Not provided'}`,
        ...(businessInfo.npoNumber ? [`DSD NPO Number: ${businessInfo.npoNumber}`] : []),
        ...(businessInfo.pboNumber ? [`SARS PBO / Section 18A Ref: ${businessInfo.pboNumber}`] : []),
        `Sector / Industry: ${businessInfo.industry || 'Not provided'}`,
        `Generated: ${new Date().toLocaleString('en-ZA')}`,
        '',
        'INCLUDED ANNEXURES:',
        ...documents.map((d, i) => `  Annexure ${String.fromCharCode(65 + i)}: ${d.name} (${d.category})`),
      ];
      zip.file('00_Application_Cover_Sheet.txt', checklistLines.join('\n'));

      let attachedCount = 0;
      for (let i = 0; i < documents.length; i++) {
        const d = documents[i];
        let rawContent = d.content || '';
        if (!rawContent && d.hasChunks) {
          rawContent = (await getDocumentContent(user.id, d.id)) || '';
        }
        if (!rawContent) continue;

        const safeName = `${String(i + 1).padStart(2, '0')}_${d.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const parts = dataUrlToBase64Parts(rawContent);
        if (parts) {
          zip.file(safeName, parts.base64, { base64: true });
          attachedCount++;
        } else {
          zip.file(safeName.endsWith('.txt') ? safeName : `${safeName}.txt`, rawContent);
          attachedCount++;
        }
      }

      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const slug = (businessInfo.name || 'StacFund').replace(/[^a-zA-Z0-9_-]/g, '_');
      a.download = `${slug}_Submission_Pack.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      showToast(
        `Submission Pack ZIP downloaded (${attachedCount} vault file${attachedCount === 1 ? '' : 's'} + cover sheet).`,
        'success'
      );
    } catch (err) {
      console.error('Failed to build submission pack ZIP:', err);
      showToast('Could not generate the ZIP archive. Please try printing the cover sheet instead.', 'error');
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const isPaid = user?.subscriptionPlan !== 'free';
  const hasPitchDeckAccess = canUsePitchDeck(user?.subscriptionPlan);
  const tierName = getTierDisplayName(user?.subscriptionPlan);

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <button onClick={onBack} className="flex items-center gap-2 text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white mb-8 group font-bold transition-colors">
        <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" /> Back to Mission Control
      </button>

      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black mb-2 tracking-tight text-slate-950 dark:text-white">Profile &amp; Documents</h1>
          <p className="text-slate-600 dark:text-gray-400 text-lg">
            Complete your organisation profile to unlock accurate funding matches and one-click portal fill
          </p>
        </div>
      </div>

      {/* Appearance & Display Preference Card */}
      <div data-cosmic-scene="custom" className="glass-panel rounded-2xl p-4 sm:p-5 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-slate-200 dark:border-white/10">
        <CosmicCardBackdrop variant="lunar-arc" intensity="subtle" scrim="top-left" phase={0} />
        <div>
          <h2 className="text-sm font-black text-slate-950 dark:text-white">Appearance &amp; Daylight Mode</h2>
          <p className="text-xs text-slate-600 dark:text-gray-400 mt-0.5">
            Switch between high-contrast Light, Dark, or your device&apos;s System theme for outdoor readability.
          </p>
        </div>
        <div className="w-full sm:w-auto sm:min-w-[240px]">
          <ThemeToggle variant="segmented" />
        </div>
      </div>

      <div className="flex gap-4 mb-8 overflow-x-auto pb-2 custom-scrollbar" role="tablist" aria-label="Profile sections">
        {[
          { id: 'business', label: isNonProfit ? 'Organisation Info' : 'Business Info' },
          { id: 'owner', label: isNonProfit ? 'Director / Leader Info' : 'Owner / Director Info' },
          { id: 'documents', label: 'Documents Vault' },
          { id: 'subscription', label: 'Subscription' },
        ].map((tab) => (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-current={activeTab === tab.id ? 'page' : undefined}
            key={tab.id}
            onClick={() => setActiveTab(tab.id as TabType)}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold border transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
              activeTab === tab.id
                ? 'bg-violet-50 dark:bg-purple-600/10 border-violet-500 dark:border-purple-500 text-violet-800 dark:text-purple-400 shadow-sm'
                : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/5 text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-gray-200 hover:bg-slate-50 dark:hover:bg-white/10'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div data-cosmic-scene="custom" className="glass-panel rounded-3xl p-8">
        <CosmicCardBackdrop
          variant={
            activeTab === 'business'
              ? 'orbital-horizon'
              : activeTab === 'owner'
                ? 'twin-moons'
                : activeTab === 'documents'
                  ? 'stardust-tide'
                  : 'titan-mist'
          }
          intensity="subtle"
          scrim="top"
          phase={activeTab === 'business' ? 1 : activeTab === 'owner' ? 2 : activeTab === 'documents' ? 3 : 4}
        />
        {viewingDocument ? (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-2">
                <FileText size={20} className="text-violet-700 dark:text-purple-400" />
                <h3 className="text-lg font-black text-slate-950 dark:text-white">{viewingDocument.name}</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (viewingDocument.content) {
                      navigator.clipboard.writeText(viewingDocument.content);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }
                  }}
                  title="Copy to clipboard"
                  aria-label="Copy document content to clipboard"
                  className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white transition-all border border-slate-200 dark:border-white/5"
                >
                  {copied ? <Check size={18} className="text-emerald-600 dark:text-emerald-400" /> : <Copy size={18} />}
                </button>
                <button
                  type="button"
                  onClick={() => setViewingDocument(null)}
                  aria-label="Close document preview"
                  className="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            <div className="max-h-[600px] overflow-y-auto custom-scrollbar bg-slate-50 dark:bg-black/40 p-8 rounded-2xl border border-slate-200 dark:border-white/5 mb-6 shadow-inner">
              <div className="text-slate-800 dark:text-gray-300 text-sm whitespace-pre-wrap leading-relaxed font-serif prose dark:prose-invert max-w-none">
                {viewingDocument.content}
              </div>
            </div>
          </div>
        ) : activeTab === 'business' ? (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/20 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
              <div>
                <h4 className="font-black text-cyan-800 dark:text-cyan-400 flex items-center gap-2 mb-1">
                  <Sparkles size={18} /> Auto-Fill with AI
                </h4>
                <p className="text-sm text-slate-700 dark:text-gray-400">
                  Extract verified CIPC, NPO certificate, PBO letter, or compliance details from your Vault documents.
                </p>
              </div>
              <button
                onClick={handleAutoFillFromVault}
                disabled={isSaving}
                className="px-6 py-3 bg-cyan-600 hover:bg-cyan-700 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-black font-black rounded-xl whitespace-nowrap transition-all shadow-md dark:shadow-[0_0_20px_rgba(6,182,212,0.3)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                {isSaving ? 'Extracting...' : 'Scan My Vault'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2 md:col-span-2">
                <label htmlFor="profile-entity-type" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest block">
                  Legal Entity / Organisation Type
                </label>
                <select
                  id="profile-entity-type"
                  value={businessInfo.type}
                  onChange={(e) => setBusinessInfo({ ...businessInfo, type: e.target.value })}
                  className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                >
                  <optgroup label="Businesses & SMMEs" className="bg-white dark:bg-gray-900 text-slate-950 dark:text-white">
                    {ENTITY_TYPE_OPTIONS.filter((opt) => opt.category !== 'nonprofit').map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-white dark:bg-gray-900 text-slate-950 dark:text-white">
                        {opt.label}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="NGOs, NPOs & Community Organisations" className="bg-white dark:bg-gray-900 text-slate-950 dark:text-white">
                    {ENTITY_TYPE_OPTIONS.filter((opt) => opt.category === 'nonprofit').map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-white dark:bg-gray-900 text-slate-950 dark:text-white">
                        {opt.label}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="profile-business-name" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest block">
                  {isNonProfit ? 'Organisation Name' : 'Business Name'}
                </label>
                <div className="relative">
                  <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 dark:text-gray-400" size={18} />
                  <input
                    id="profile-business-name"
                    type="text"
                    value={businessInfo.name}
                    onChange={(e) => setBusinessInfo({ ...businessInfo, name: e.target.value })}
                    className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl pl-12 pr-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label htmlFor="profile-registration" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest block">
                  {isNonProfit ? 'CIPC / NPC Reg. Number (If Applicable)' : 'CIPC Registration Number'}
                </label>
                <div className="relative">
                  <FileText className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 dark:text-gray-400" size={18} />
                  <input
                    id="profile-registration"
                    type="text"
                    value={businessInfo.registration}
                    onChange={(e) => setBusinessInfo({ ...businessInfo, registration: e.target.value })}
                    className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl pl-12 pr-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    placeholder={getRegPlaceholderForEntity(businessInfo.type)}
                  />
                </div>
              </div>

              {isNonProfit && (
                <>
                  <div className="space-y-2">
                    <label htmlFor="profile-npo-number" className="text-xs font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-widest block">
                      DSD NPO Registration Number
                    </label>
                    <input
                      id="profile-npo-number"
                      type="text"
                      value={businessInfo.npoNumber}
                      onChange={(e) => setBusinessInfo({ ...businessInfo, npoNumber: e.target.value })}
                      className="w-full bg-white dark:bg-white/5 border border-emerald-400 dark:border-emerald-500/20 rounded-xl px-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                      placeholder="e.g. 123-456 NPO"
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="profile-pbo-number" className="text-xs font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-widest block">
                      SARS PBO / Section 18A Ref (Optional)
                    </label>
                    <input
                      id="profile-pbo-number"
                      type="text"
                      value={businessInfo.pboNumber}
                      onChange={(e) => setBusinessInfo({ ...businessInfo, pboNumber: e.target.value })}
                      className="w-full bg-white dark:bg-white/5 border border-emerald-400 dark:border-emerald-500/20 rounded-xl px-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                      placeholder="e.g. PBO 930012345"
                    />
                  </div>
                </>
              )}

              <div className="space-y-2">
                <label htmlFor="profile-industry" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest block">
                  {isNonProfit ? 'Impact Sector / Focus Area' : 'Industry'}
                </label>
                <input
                  id="profile-industry"
                  type="text"
                  value={businessInfo.industry}
                  onChange={(e) => setBusinessInfo({ ...businessInfo, industry: e.target.value })}
                  className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  placeholder={isNonProfit ? 'e.g. Youth Development, Education, Healthcare' : 'e.g. Technology, Agriculture'}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="profile-whatsapp" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest flex items-center gap-2">
                  WhatsApp Number <MessageCircle size={14} className="text-emerald-700 dark:text-emerald-400" />
                </label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 dark:text-gray-400" size={18} />
                  <input
                    id="profile-whatsapp"
                    type="tel"
                    value={businessInfo.whatsapp}
                    onChange={(e) => setBusinessInfo({ ...businessInfo, whatsapp: e.target.value })}
                    className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl pl-12 pr-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                    placeholder="+27 71 234 5678"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label htmlFor="profile-employees" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest block">
                  {isNonProfit ? 'Staff & Active Volunteers' : 'Employee Count'}
                </label>
                <input
                  id="profile-employees"
                  type="number"
                  value={businessInfo.employees}
                  onChange={(e) => setBusinessInfo({ ...businessInfo, employees: e.target.value })}
                  className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  placeholder="e.g. 5"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="profile-years" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest block">Years of Operation</label>
                <input
                  id="profile-years"
                  type="number"
                  value={businessInfo.years}
                  onChange={(e) => setBusinessInfo({ ...businessInfo, years: e.target.value })}
                  className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  placeholder="e.g. 2"
                />
              </div>
            </div>

            {isNonProfit && (
              <div className="space-y-2">
                <label htmlFor="profile-impact-focus" className="text-xs font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-widest block">
                  Beneficiaries &amp; Community Impact Focus
                </label>
                <textarea
                  id="profile-impact-focus"
                  rows={3}
                  value={businessInfo.impactFocus}
                  onChange={(e) => setBusinessInfo({ ...businessInfo, impactFocus: e.target.value })}
                  className="w-full bg-white dark:bg-white/5 border border-emerald-400 dark:border-emerald-500/20 rounded-xl px-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 resize-none"
                  placeholder="Who are your primary beneficiaries, how many people do you reach each year, and what measurable community change are you driving?"
                />
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="profile-products-services" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest flex items-center gap-2">
                <ShoppingBag size={14} className="text-violet-700 dark:text-purple-400" />{' '}
                {isNonProfit ? 'Programmes & Community Services' : 'Products & Services'}
              </label>
              <textarea
                id="profile-products-services"
                rows={3}
                value={businessInfo.productsServices}
                onChange={(e) => setBusinessInfo({ ...businessInfo, productsServices: e.target.value })}
                className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 resize-none"
                placeholder={
                  isNonProfit
                    ? 'List the core community programmes, workshops, or interventions your organisation delivers...'
                    : 'List what you sell or the services you provide...'
                }
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="profile-description" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest block">
                {isNonProfit ? 'Mission, Vision & Governance Summary' : 'Business Vision & Description'}
              </label>
              <textarea
                id="profile-description"
                rows={4}
                value={businessInfo.description}
                onChange={(e) => setBusinessInfo({ ...businessInfo, description: e.target.value })}
                className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 resize-none"
                placeholder={
                  isNonProfit
                    ? 'Describe your mission, governance structure, and current community programmes...'
                    : 'Briefly describe your business goals and current operations...'
                }
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="profile-financial-data" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest block">
                {isNonProfit ? 'Funding Sources & Annual Operating Budget' : 'What Are Your Prices & Monthly Income?'}
              </label>
              <textarea
                id="profile-financial-data"
                rows={3}
                value={businessInfo.financialData}
                onChange={(e) => setBusinessInfo({ ...businessInfo, financialData: e.target.value })}
                className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 resize-none"
                placeholder={
                  isNonProfit
                    ? 'Share your annual operating budget, current donors or earned income streams, and primary programme costs...'
                    : 'What do you charge? Roughly how much does the business make per month, and what are your main costs?'
                }
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="profile-b2b-connection" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest block">
                {isNonProfit ? 'Communities Served & Track Record' : 'Who Are Your Clients & Why Choose You?'}
              </label>
              <textarea
                id="profile-b2b-connection"
                rows={3}
                value={businessInfo.b2bConnection}
                onChange={(e) => setBusinessInfo({ ...businessInfo, b2bConnection: e.target.value })}
                className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 resize-none"
                placeholder={
                  isNonProfit
                    ? 'Which districts or communities do you serve? Share key partnerships, past grants, or measurable milestones...'
                    : 'Who buys from you? Are they individuals or other businesses? Why do they choose you?'
                }
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="profile-logo-url" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest block">
                {isNonProfit ? 'Organisation Logo URL (Optional)' : 'Company Logo URL (Optional)'}
              </label>
              <input
                id="profile-logo-url"
                type="url"
                value={businessInfo.logoUrl}
                onChange={(e) => setBusinessInfo({ ...businessInfo, logoUrl: e.target.value })}
                className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                placeholder="https://example.com/logo.png"
              />
            </div>
            <button
              onClick={handleSaveBusiness}
              disabled={isSaving}
              className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black py-4 rounded-2xl flex items-center justify-center gap-2 transition-all disabled:opacity-50 shadow-xl shadow-purple-500/20"
            >
              {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />} Save Information
            </button>
          </div>
        ) : activeTab === 'owner' ? (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/20 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
              <div>
                <h4 className="font-black text-cyan-800 dark:text-cyan-400 flex items-center gap-2 mb-1">
                  <Sparkles size={18} /> Auto-Fill with AI
                </h4>
                <p className="text-sm text-slate-700 dark:text-gray-400">
                  Extract verified founder, director, or trustee details from your uploaded Vault documents.
                </p>
              </div>
              <button
                onClick={handleAutoFillOwnerFromVault}
                disabled={isSaving}
                className="px-6 py-3 bg-cyan-600 hover:bg-cyan-700 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white dark:text-black font-black rounded-xl whitespace-nowrap transition-all shadow-md dark:shadow-[0_0_20px_rgba(6,182,212,0.3)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                {isSaving ? 'Extracting...' : 'Scan My Vault'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label htmlFor="profile-owner-name" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest block">Full Name</label>
                <input
                  id="profile-owner-name"
                  type="text"
                  value={ownerInfo.name}
                  onChange={(e) => setOwnerInfo({ ...ownerInfo, name: e.target.value })}
                  className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  placeholder="e.g. Thabo Mokoena"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="profile-owner-id" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest block">ID Number</label>
                <input
                  id="profile-owner-id"
                  type="text"
                  value={ownerInfo.idNumber}
                  onChange={(e) => setOwnerInfo({ ...ownerInfo, idNumber: e.target.value })}
                  className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  placeholder="13-digit SA ID number"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="profile-owner-race" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest block">Race / B-BBEE Demographic</label>
                <select
                  id="profile-owner-race"
                  value={ownerInfo.race}
                  onChange={(e) => setOwnerInfo({ ...ownerInfo, race: e.target.value })}
                  className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 appearance-none"
                >
                  <option value="" className="bg-white dark:bg-gray-900 text-slate-950 dark:text-white">Select Demographic</option>
                  <option value="African" className="bg-white dark:bg-gray-900 text-slate-950 dark:text-white">African</option>
                  <option value="Coloured" className="bg-white dark:bg-gray-900 text-slate-950 dark:text-white">Coloured</option>
                  <option value="Indian" className="bg-white dark:bg-gray-900 text-slate-950 dark:text-white">Indian</option>
                  <option value="White" className="bg-white dark:bg-gray-900 text-slate-950 dark:text-white">White</option>
                  <option value="Other" className="bg-white dark:bg-gray-900 text-slate-950 dark:text-white">Other</option>
                </select>
              </div>
              <div className="space-y-2">
                <label htmlFor="profile-owner-gender" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest block">Gender</label>
                <select
                  id="profile-owner-gender"
                  value={ownerInfo.gender}
                  onChange={(e) => setOwnerInfo({ ...ownerInfo, gender: e.target.value })}
                  className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 appearance-none"
                >
                  <option value="" className="bg-white dark:bg-gray-900 text-slate-950 dark:text-white">Select Gender</option>
                  <option value="Male" className="bg-white dark:bg-gray-900 text-slate-950 dark:text-white">Male</option>
                  <option value="Female" className="bg-white dark:bg-gray-900 text-slate-950 dark:text-white">Female</option>
                  <option value="Other" className="bg-white dark:bg-gray-900 text-slate-950 dark:text-white">Other</option>
                </select>
              </div>
              <div className="space-y-2">
                <label htmlFor="profile-owner-age" className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest block">Age</label>
                <input
                  id="profile-owner-age"
                  type="number"
                  value={ownerInfo.age}
                  onChange={(e) => setOwnerInfo({ ...ownerInfo, age: e.target.value })}
                  className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  placeholder="e.g. 30"
                />
              </div>
            </div>
            <button
              onClick={handleSaveBusiness}
              disabled={isSaving}
              className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black py-4 rounded-2xl flex items-center justify-center gap-2 transition-all disabled:opacity-50 shadow-xl shadow-purple-500/20"
            >
              {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />} Save Information
            </button>
          </div>
        ) : activeTab === 'documents' ? (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {showSubmissionPack ? (
              <div className="animate-in zoom-in-95">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-2xl font-black flex items-center gap-2 text-slate-950 dark:text-white">
                    <Package size={24} className="text-cyan-700 dark:text-cyan-400" /> Submission Pack
                  </h3>
                  <button onClick={() => setShowSubmissionPack(false)} className="text-sm font-bold text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white">
                    Close Pack
                  </button>
                </div>
                <div className="bg-white text-black p-8 rounded-2xl shadow-xl border border-slate-200 dark:border-transparent mb-6 font-serif">
                  <div className="text-center border-b-2 border-black pb-4 mb-6">
                    <h2 className="text-3xl font-bold uppercase tracking-widest mb-2">Application Cover Sheet</h2>
                    <p className="text-sm font-bold">
                      {businessInfo.name || user?.businessName} | Reg: {businessInfo.registration || 'N/A'}
                    </p>
                  </div>

                  <p className="mb-4 text-sm">Please find attached the following documents for the funding application:</p>

                  <div className="space-y-2 mb-8">
                    {documents.map((docItem, i) => (
                      <div key={docItem.id} className="flex items-center gap-2 border-b border-gray-200 pb-2">
                        <div className="w-4 h-4 border border-black flex items-center justify-center text-xs">✓</div>
                        <span className="font-bold text-sm">Annexure {String.fromCharCode(65 + i)}:</span>
                        <span className="text-sm">{docItem.name}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-12 pt-8 border-t border-black flex justify-between items-end">
                    <div>
                      <div className="h-0.5 w-48 bg-black mb-2"></div>
                      <p className="text-xs font-bold uppercase">Applicant Signature</p>
                    </div>
                    <p className="text-xs font-bold">{new Date().toLocaleDateString('en-ZA')}</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={handleDownloadPackZip}
                    disabled={isDownloadingZip}
                    className="w-full py-4 bg-cyan-600 hover:bg-cyan-700 dark:bg-cyan-500 dark:hover:bg-cyan-400 disabled:opacity-60 text-white dark:text-black font-black rounded-xl flex items-center justify-center gap-2 transition-all"
                  >
                    {isDownloadingZip ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                    {isDownloadingZip ? 'Packaging ZIP...' : 'Download Full ZIP Pack'}
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="w-full py-4 bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-950 dark:text-white font-black rounded-xl flex items-center justify-center gap-2 transition-all border border-slate-300 dark:border-white/15"
                  >
                    <Printer size={18} /> Print Cover Sheet
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      handleFileUpload(e.dataTransfer.files);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-3xl p-12 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-4 ${
                      isDragging ? 'border-purple-500 bg-purple-500/10' : 'border-slate-300 dark:border-white/10 hover:border-violet-400 dark:hover:border-white/20 hover:bg-slate-50 dark:hover:bg-white/5'
                    }`}
                  >
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.txt"
                      className="hidden"
                      ref={fileInputRef}
                      onChange={(e) => handleFileUpload(e.target.files)}
                    />
                    <div className="w-16 h-16 rounded-2xl bg-violet-100 dark:bg-purple-500/10 text-violet-700 dark:text-purple-400 flex items-center justify-center mb-2 shadow-sm dark:shadow-lg">
                      {isUploading ? <Loader2 size={32} className="animate-spin" /> : <Upload size={32} />}
                    </div>
                    <div>
                      <h4 className="text-lg font-bold text-slate-950 dark:text-white">{isUploading ? 'Uploading...' : 'Upload Documents'}</h4>
                      <p className="text-xs text-slate-600 dark:text-gray-400 mt-1 font-medium">
                        CIPC, NPO Certificate, PBO Letter, Constitution, Tax Clearance, Bank Statements, or ID (Max 5MB)
                      </p>
                    </div>
                  </div>

                  <div data-cosmic-scene="custom" className="glass-panel p-8 rounded-3xl border border-cyan-200 dark:border-cyan-500/20 relative overflow-hidden group bg-gradient-to-br from-cyan-50/70 dark:from-cyan-500/5 to-transparent">
                    <CosmicCardBackdrop variant="nebula-dawn" intensity="balanced" scrim="top-left" phase={2} />
                    <div className="hidden dark:block absolute top-[-20%] right-[-20%] w-32 h-32 bg-cyan-500/10 rounded-full blur-3xl"></div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-2 rounded-xl bg-cyan-100 dark:bg-cyan-500/10 text-cyan-800 dark:text-cyan-400">
                        <Sparkles size={20} />
                      </div>
                      <h4 className="font-black text-sm uppercase tracking-widest text-slate-950 dark:text-white">AI Document Studios</h4>
                      {!isPaid && (
                        <div className="ml-auto bg-slate-900 dark:bg-black/50 text-white px-2 py-1 rounded text-xs font-bold uppercase border border-slate-700 dark:border-white/20 flex items-center gap-1">
                          <Lock size={10} /> Orbital
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-gray-400 mb-6 font-medium">
                      Launch StacFund&apos;s unified studios for bankable South African funding documents.
                    </p>

                    <div className="space-y-3">
                      <button
                        onClick={() => {
                          if (!isPaid) onUpgrade();
                          else setActiveStudio('proposal');
                        }}
                        className="w-full flex items-center justify-between p-4 rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:bg-cyan-50 dark:hover:bg-cyan-500/10 hover:border-cyan-400 dark:hover:border-cyan-500/30 transition-all group relative overflow-hidden"
                      >
                        {!isPaid && (
                          <div className="absolute inset-0 bg-slate-950/65 dark:bg-black/60 z-10 flex items-center justify-center backdrop-blur-[1px]">
                            <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-white">
                              <Lock size={12} /> Orbital+
                            </span>
                          </div>
                        )}
                        <div className="flex items-center gap-3">
                          <PenTool size={18} className="text-cyan-700 dark:text-cyan-400" />
                          <div className="text-left">
                            <span className="text-xs font-bold block text-slate-950 dark:text-white">Proposal Studio</span>
                            <span className="text-xs text-cyan-700 dark:text-cyan-400 font-semibold">Tailored grant bids &amp; budgets</span>
                          </div>
                        </div>
                        <ChevronRight size={16} className="text-slate-500 dark:text-gray-400 group-hover:text-cyan-700 dark:group-hover:text-cyan-400" />
                      </button>

                      <button
                        onClick={() => {
                          if (!isPaid) onUpgrade();
                          else setActiveStudio('businessplan');
                        }}
                        className="w-full flex items-center justify-between p-4 rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 hover:border-indigo-400 dark:hover:border-indigo-500/30 transition-all group relative overflow-hidden"
                      >
                        {!isPaid && (
                          <div className="absolute inset-0 bg-slate-950/65 dark:bg-black/60 z-10 flex items-center justify-center backdrop-blur-[1px]">
                            <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-white">
                              <Lock size={12} /> Orbital+
                            </span>
                          </div>
                        )}
                        <div className="flex items-center gap-3">
                          <BarChart3 size={18} className="text-indigo-700 dark:text-indigo-400" />
                          <div className="text-left">
                            <span className="text-xs font-bold block text-slate-950 dark:text-white">Business Plan Studio</span>
                            <span className="text-xs text-indigo-700 dark:text-indigo-400 font-semibold">Full SA business plan &amp; financials</span>
                          </div>
                        </div>
                        <ChevronRight size={16} className="text-slate-500 dark:text-gray-400 group-hover:text-indigo-700 dark:group-hover:text-indigo-400" />
                      </button>

                      <button
                        onClick={() => {
                          if (!hasPitchDeckAccess) onUpgrade();
                          else setActiveStudio('pitchdeck');
                        }}
                        className="w-full flex items-center justify-between p-4 rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 hover:border-emerald-400 dark:hover:border-emerald-500/30 transition-all group relative overflow-hidden"
                      >
                        {!hasPitchDeckAccess && (
                          <div className="absolute inset-0 bg-slate-950/65 dark:bg-black/60 z-10 flex items-center justify-center backdrop-blur-[1px]">
                            <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-300">
                              <Crown size={12} /> Constellation Only
                            </span>
                          </div>
                        )}
                        <div className="flex items-center gap-3">
                          <Presentation size={18} className="text-emerald-700 dark:text-emerald-400" />
                          <div className="text-left">
                            <span className="text-xs font-bold block text-slate-950 dark:text-white">AI Pitch Deck Designer</span>
                            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">Editable PPTX &amp; visual slides</span>
                          </div>
                        </div>
                        <ChevronRight size={16} className="text-slate-500 dark:text-gray-400 group-hover:text-emerald-700 dark:group-hover:text-emerald-400" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="font-bold text-slate-900 dark:text-gray-300">Your Documents ({documents.length})</h4>
                    <div className="flex gap-2">
                      {documents.length > 0 && (
                        <button
                          onClick={() => setShowSubmissionPack(true)}
                          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-black uppercase tracking-widest hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition-all border border-emerald-200 dark:border-emerald-500/20"
                        >
                          <Package size={12} /> Prepare Submission Pack
                        </button>
                      )}
                    </div>
                  </div>
                  {documents.length > 0 ? (
                    documents.map((docItem) => (
                      <div
                        key={docItem.id}
                        className="glass-panel p-4 rounded-2xl flex items-center justify-between group overflow-hidden relative gap-3"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-white/5 flex items-center justify-center text-slate-600 dark:text-gray-400 shrink-0">
                            <File size={20} />
                          </div>
                          <div className="min-w-0">
                            <h5 className="font-bold text-sm text-slate-950 dark:text-white truncate max-w-[220px]">{docItem.name}</h5>
                            <p className="text-xs text-slate-600 dark:text-gray-400">
                              {formatFileSize(docItem.size)} • {docItem.uploadDate}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {docItem.content && (
                            <button
                              onClick={() => setViewingDocument(docItem)}
                              title="View Document"
                              className="px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all shadow-sm bg-slate-100 dark:bg-white/5 text-violet-700 dark:text-purple-400 hover:bg-violet-50 dark:hover:bg-purple-500/10 hover:border-violet-300 dark:hover:border-purple-500/30 border border-slate-200 dark:border-transparent"
                            >
                              <BookOpen size={12} /> View
                            </button>
                          )}
                          <button
                            onClick={() => handleAIAnalyze(docItem)}
                            disabled={isScanning !== null}
                            title="Extract data from this document"
                            className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all shadow-sm ${
                              isScanning === docItem.id
                                ? 'bg-cyan-600 dark:bg-cyan-500 text-white'
                                : 'bg-slate-100 dark:bg-white/5 text-cyan-800 dark:text-cyan-400 hover:bg-cyan-50 dark:hover:bg-cyan-500/10 hover:border-cyan-300 dark:hover:border-cyan-500/30 border border-slate-200 dark:border-transparent'
                            }`}
                          >
                            {isScanning === docItem.id ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                            {isScanning === docItem.id ? 'Extracting...' : 'Auto-Fill Profile'}
                          </button>
                          <button
                            onClick={() => removeDocument(docItem.id)}
                            aria-label={`Remove ${docItem.name}`}
                            className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-slate-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                          >
                            <X size={16} />
                          </button>
                        </div>
                        {isScanning === docItem.id && <div className="absolute inset-x-0 bottom-0 h-1 animate-shimmer"></div>}
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-10 text-slate-500 dark:text-gray-400">
                      <FileText size={32} className="mx-auto mb-2" />
                      <p className="text-xs font-bold uppercase tracking-widest">No documents uploaded yet</p>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold mb-1 text-slate-950 dark:text-white">Subscription Management</h3>
                <p className="text-slate-600 dark:text-gray-400 text-sm">View and manage your current StacFund membership</p>
              </div>
              <div className="px-4 py-2 rounded-xl bg-violet-50 dark:bg-purple-500/10 border border-violet-200 dark:border-purple-500/20 text-violet-800 dark:text-purple-300 font-bold flex items-center gap-2">
                <Crown size={18} className={isPaid ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-gray-400'} />
                <span>{tierName} Plan</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div data-cosmic-scene="custom" className="glass-panel p-6 rounded-2xl border-violet-200 dark:border-purple-500/30">
                <CosmicCardBackdrop variant="saturn-rings" intensity="balanced" scrim="top-left" phase={1} />
                <h4 className="font-bold text-lg mb-4 text-violet-700 dark:text-purple-400 flex items-center gap-2">
                  <CreditCard size={20} /> Current Membership
                </h4>
                <div className="space-y-4">
                  <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-white/5">
                    <span className="text-slate-600 dark:text-gray-400">Status</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 size={14} /> Active
                    </span>
                  </div>
                  <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-white/5">
                    <span className="text-slate-600 dark:text-gray-400">Tier</span>
                    <span className="font-bold text-slate-950 dark:text-white">{tierName}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 dark:text-gray-400">Billing Cycle</span>
                    <span className="font-bold capitalize text-slate-950 dark:text-white">{user?.billingCycle || (isPaid ? 'Monthly' : 'Free')}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <button
                  onClick={onUpgrade}
                  className="w-full relative group overflow-hidden bg-slate-50 dark:bg-white/5 hover:bg-violet-50 dark:hover:bg-white/10 text-slate-950 dark:text-white font-black py-6 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all border border-violet-200 dark:border-purple-500/20 hover:border-violet-400 dark:hover:border-purple-500/50"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-indigo-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  <Crown size={24} className="text-amber-600 dark:text-amber-400 mb-1" />
                  <span className="text-lg">{isPaid ? 'Change or Upgrade Plan' : 'Upgrade Plan'}</span>
                  <span className="text-xs font-normal text-slate-600 dark:text-gray-400 px-4 text-center">
                    Compare Cadet, Orbital &amp; Constellation features or switch billing cycle
                  </span>
                </button>

                {isPaid && onCancelSubscription && (
                  <button
                    onClick={async () => {
                      const confirmed = await showConfirm({
                        title: 'Cancel Subscription?',
                        message:
                          'Are you sure you want to downgrade back to the Cadet (Free) plan? Paid studio exports and higher AI limits will be paused.',
                        confirmLabel: 'Cancel Plan',
                        destructive: true,
                      });
                      if (confirmed) {
                        onCancelSubscription();
                      }
                    }}
                    className="w-full bg-slate-50 dark:bg-white/5 hover:bg-red-50 dark:hover:bg-red-500/10 text-red-700 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 font-bold py-4 rounded-2xl flex items-center justify-center transition-all border border-slate-200 dark:border-white/5 hover:border-red-300 dark:hover:border-red-500/20"
                  >
                    Cancel Subscription
                  </button>
                )}
              </div>
            </div>

            {/* Clean Customer-Facing Monthly AI Usage Card */}
            <div data-cosmic-scene="custom" className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] space-y-3">
              <CosmicCardBackdrop variant="zenith-constellation" intensity="subtle" scrim="top-left" phase={3} />
              <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
                <span className="text-slate-800 dark:text-gray-300 font-bold flex items-center gap-1.5">
                  <BarChart3 size={15} className="text-violet-700 dark:text-purple-400" />
                  Monthly AI Workspace Allowance ({tierName})
                </span>
                <span className="text-slate-950 dark:text-white font-mono font-bold">
                  {quotaInfo.used.toLocaleString()} / {quotaInfo.limit.toLocaleString()}{' '}
                  <span className="text-slate-600 dark:text-gray-400 text-xs">Tokens</span>
                </span>
              </div>

              <div className="h-2.5 w-full bg-slate-200 dark:bg-black/60 rounded-full overflow-hidden relative border border-slate-300 dark:border-white/5">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    quotaInfo.percentage > 85
                      ? 'bg-gradient-to-r from-red-500 to-rose-600'
                      : quotaInfo.percentage > 60
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                        : 'bg-gradient-to-r from-purple-500 to-indigo-500'
                  }`}
                  style={{ width: `${Math.min(100, quotaInfo.percentage)}%` }}
                />
              </div>

              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600 dark:text-gray-400 font-medium">{quotaInfo.percentage.toFixed(1)}% used this month</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                  {quotaInfo.remaining.toLocaleString()} tokens remaining
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {activeStudio === 'businessplan' && user && (
        <BusinessPlanStudio
          user={user}
          onClose={() => setActiveStudio(null)}
          onUpgrade={() => {
            setActiveStudio(null);
            onUpgrade();
          }}
        />
      )}

      {activeStudio === 'proposal' && user && (
        <ProposalStudio
          user={user}
          onClose={() => setActiveStudio(null)}
          onUpgrade={() => {
            setActiveStudio(null);
            onUpgrade();
          }}
        />
      )}

      {activeStudio === 'pitchdeck' && user && (
        <PresentationDesigner user={user} onClose={() => setActiveStudio(null)} />
      )}
    </div>
  );
};

export default ProfileForm;
