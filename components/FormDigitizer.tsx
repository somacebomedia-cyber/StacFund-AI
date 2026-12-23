// components/FormDigitizer.tsx
import React, { useState, useRef } from 'react';
import { Camera, Upload, X, Loader2, CheckCircle2, AlertTriangle, FileText, Sparkles, Copy, Check, ScanLine } from 'lucide-react';
import { Type } from '@google/genai';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { createGeminiClient } from '../services/geminiClient';
import { handleGeminiError } from '../services/geminiError';
import { db, handleFirestoreError, OperationType } from '../services/firebase';
import { User } from '../types';
import { buildAutofillContext } from '../services/autofillContext';
import { getOpportunityById } from '../services/opportunitiesStore';
import { showToast } from './FeedbackProvider';
import { useDialogAccessibility } from '../utils/useDialogAccessibility';

interface FormDigitizerProps {
  user: User | null;
  opportunityId?: string | null;
  onClose: () => void;
}

interface FormField {
  section: string;
  label: string;
  value: string;
  status: 'filled' | 'missing' | 'uncertain';
  confidence?: number;
}

const FormDigitizer: React.FC<FormDigitizerProps> = ({ user, opportunityId, onClose }) => {
  const [step, setStep] = useState<'upload' | 'analyzing' | 'results'>('upload');
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [fileMimeType, setFileMimeType] = useState<string>('image/jpeg');
  const [formFields, setFormFields] = useState<FormField[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useDialogAccessibility<HTMLDivElement>({
    isOpen: true,
    onClose,
    disableEscape: step === 'analyzing',
  });

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      showToast('File size exceeds 10MB. Please upload a smaller image or PDF.', 'error');
      return;
    }

    const mimeType = file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');
    setFileName(file.name);
    setFileMimeType(mimeType);

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64Data = String(event.target?.result || '');
      setFilePreview(base64Data);
      setStep('analyzing');
      await analyzeForm(base64Data, mimeType);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const loadFirestoreContext = async (uid: string): Promise<string> => {
    try {
      const [userSnap, docsSnap] = await Promise.all([
        getDoc(doc(db, 'users', uid)),
        getDocs(collection(db, 'users', uid, 'documents')),
      ]);

      const userData = userSnap.exists() ? userSnap.data() : {};
      const profile = userData.profile || {};
      const ownerInfo = userData.ownerInfo || {};
      const businessName = userData.businessName || profile.name || user?.businessName || '';
      const docNames = docsSnap.docs
        .map((d) => {
          const data = d.data();
          return `${data.name || 'Untitled'} (${data.category || 'Document'})`;
        })
        .slice(0, 30);

      return [
        `BUSINESS NAME: ${businessName}`,
        `ACCOUNT EMAIL: ${user?.email || ''}`,
        `BUSINESS PROFILE: ${JSON.stringify(profile)}`,
        `OWNER / DIRECTOR DETAILS: ${JSON.stringify(ownerInfo)}`,
        `VAULT DOCUMENTS ON FILE: ${docNames.length > 0 ? docNames.join(', ') : 'None uploaded yet'}`,
      ].join('\n');
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${uid}`, 'loading your profile for form digitizing');
      return `BUSINESS NAME: ${user?.businessName || 'Unknown'}\nACCOUNT EMAIL: ${user?.email || ''}`;
    }
  };

  const analyzeForm = async (base64DataUrl: string, mimeType: string) => {
    try {
      const ai = await createGeminiClient();

      let ctxBlock = '';
      if (user && opportunityId) {
        const opportunity = await getOpportunityById(opportunityId);
        if (opportunity) {
          try {
            const ctx = await buildAutofillContext(user.id, opportunity);
            ctxBlock = ctx.promptBlock;
          } catch (e) {
            console.warn('[FormDigitizer] Could not build autofill context', e);
          }
        }
      }

      if (!ctxBlock && user) {
        ctxBlock = await loadFirestoreContext(user.id);
      }

      const cleanBase64 = base64DataUrl.split(',')[1] || '';
      if (!cleanBase64) {
        throw new Error('Could not read file contents.');
      }

      const prompt = `
        You are an expert administrative assistant for South African business funding.
        
        CONTEXT:
        ${ctxBlock || 'No profile data provided.'}
        
        TASK:
        1. Analyze the uploaded application form (image or PDF).
        2. Identify every visible field or question on this form.
        3. Match each field with the Business Profile & Owner/Director data to provide the exact answer.
        4. If a value can be safely inferred (e.g. Today's Date: ${new Date().toISOString().split('T')[0]}), fill it.
        5. Never fabricate ID numbers, CIPC registration numbers, bank accounts, or SARS tax PINs — if missing, mark status as "missing".
        6. If required supporting documents are asked for and not listed in Vault Documents, mark status as "missing".
        
        OUTPUT FORMAT:
        Return a strict JSON array of objects:
        [
          {
            "section": "Header / Part A / Part B",
            "label": "Field Name on Form",
            "value": "The value to write",
            "status": "filled" | "missing" | "uncertain"
          }
        ]
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          parts: [
            { inlineData: { mimeType, data: cleanBase64 } },
            { text: prompt },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                section: { type: Type.STRING },
                label: { type: Type.STRING },
                value: { type: Type.STRING },
                status: { type: Type.STRING, enum: ['filled', 'missing', 'uncertain'] },
              },
              required: ['section', 'label', 'value', 'status'],
            },
          },
        },
      });

      const cleanedText = (response.text || '[]').replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const fields = JSON.parse(cleanedText) as FormField[];
      setFormFields(Array.isArray(fields) ? fields : []);
      setStep('results');
    } catch (error) {
      handleGeminiError(error);
      showToast('Could not analyze the form. Please ensure the image or PDF is clear and try again.', 'error');
      setStep('upload');
    }
  };

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showToast('Copied value to clipboard.', 'success');
      setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1800);
    } catch {
      showToast('Could not copy to clipboard.', 'error');
    }
  };

  const isPdf = fileMimeType === 'application/pdf';

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/60 dark:bg-black/90 backdrop-blur-md animate-in fade-in duration-300">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="form-digitizer-title"
        tabIndex={-1}
        className="relative w-full max-w-5xl h-[90vh] bg-white dark:bg-[#0a0a1a] rounded-[2rem] border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col md:flex-row focus:outline-none"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close form digitizer"
          className="absolute top-4 right-4 z-50 p-2 rounded-full bg-slate-100 dark:bg-black/50 hover:bg-slate-200 dark:hover:bg-white/20 text-slate-700 dark:text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 dark:focus-visible:ring-cyan-400"
        >
          <X size={24} />
        </button>

        {/* Left Side: Preview / Upload */}
        <div className="flex-1 bg-[#f4f6fa] dark:bg-black/50 relative flex flex-col items-center justify-center p-6 border-b md:border-b-0 md:border-r border-slate-200 dark:border-white/10">
          {step === 'upload' ? (
            <div className="text-center w-full max-w-md space-y-8 animate-in zoom-in-95">
              <div className="w-24 h-24 bg-cyan-50 dark:bg-cyan-500/10 rounded-3xl flex items-center justify-center mx-auto mb-6 relative">
                <ScanLine size={48} className="text-cyan-700 dark:text-cyan-400" />
                <div className="absolute inset-0 border-2 border-cyan-300 dark:border-cyan-500/30 rounded-3xl animate-pulse"></div>
              </div>
              <div>
                <h2 id="form-digitizer-title" className="text-3xl font-black text-slate-950 dark:text-white mb-2">Digitize Offline Forms</h2>
                <p className="text-slate-600 dark:text-gray-400 text-sm leading-relaxed">
                  Scan physical municipality or funder forms with your camera or upload a PDF. AI will map answers directly from your live business profile.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-6 rounded-2xl bg-white dark:bg-white/5 hover:bg-slate-50 dark:hover:bg-white/10 border border-slate-300 dark:border-white/10 hover:border-cyan-600 dark:hover:border-cyan-500/50 text-slate-950 dark:text-white transition-all group shadow-sm dark:shadow-none"
                >
                  <Upload size={32} className="mx-auto mb-3 text-slate-600 dark:text-gray-400 group-hover:text-cyan-700 dark:group-hover:text-white" />
                  <span className="font-bold text-sm">Upload Image / PDF</span>
                </button>
                <label className="p-6 rounded-2xl bg-cyan-600 dark:bg-cyan-500 hover:bg-cyan-700 dark:hover:bg-cyan-400 border border-cyan-600 dark:border-cyan-500 text-white dark:text-black transition-all group cursor-pointer flex flex-col items-center justify-center shadow-sm">
                  <Camera size={32} className="mx-auto mb-3" />
                  <span className="font-bold text-sm">Scan with Camera</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => void handleFileSelect(e)}
                  />
                </label>
              </div>
              <input
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                ref={fileInputRef}
                onChange={(e) => void handleFileSelect(e)}
              />
            </div>
          ) : (
            <div className="relative w-full h-full flex items-center justify-center">
              {isPdf ? (
                <div className="flex flex-col items-center justify-center p-8 rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-center max-w-xs shadow-sm dark:shadow-none">
                  <FileText size={56} className="text-cyan-700 dark:text-cyan-400 mb-4" />
                  <p className="font-bold text-slate-950 dark:text-white text-sm break-all">{fileName || 'Uploaded PDF Form'}</p>
                  <p className="text-xs text-slate-600 dark:text-gray-400 mt-1">PDF Document Ready</p>
                </div>
              ) : filePreview ? (
                <img
                  src={filePreview}
                  alt="Scanned Form"
                  className="max-w-full max-h-full object-contain rounded-xl shadow-2xl"
                />
              ) : null}

              {step === 'analyzing' && (
                <div className="absolute inset-0 bg-white/85 dark:bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center rounded-xl">
                  <Loader2 size={48} className="text-cyan-700 dark:text-cyan-400 animate-spin mb-4" />
                  <h3 className="text-xl font-bold text-slate-950 dark:text-white animate-pulse">AI is reading the form...</h3>
                  <p className="text-sm text-slate-600 dark:text-gray-400">Matching fields to your saved profile</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Side: Results */}
        {step === 'results' && (
          <div className="flex-1 flex flex-col h-full bg-[#f4f6fa] dark:bg-[#050510] animate-in slide-in-from-right duration-500 min-h-0">
            <div className="p-6 border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#0a0a1a] shrink-0">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <div className="px-2 py-1 rounded-md bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-transparent text-cyan-800 dark:text-cyan-400 text-xs font-black uppercase tracking-widest">
                  <Sparkles size={10} className="inline mr-1" /> Auto-Fill Ready
                </div>
                <div className="px-2 py-1 rounded-md bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-gray-400 text-xs font-black uppercase tracking-widest">
                  {formFields.filter((f) => f.status === 'filled').length} / {formFields.length} Fields Matched
                </div>
              </div>
              <h3 className="text-2xl font-black text-slate-950 dark:text-white">Form Assistant</h3>
              <p className="text-slate-600 dark:text-gray-400 text-xs">Copy or transcribe these values onto your application form.</p>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6">
              {formFields.length === 0 ? (
                <div className="text-center py-12 text-slate-600 dark:text-gray-400 text-sm">
                  No fillable fields were detected in this file. Try a clearer photo or another page.
                </div>
              ) : (
                (
                  Object.entries(
                    formFields.reduce((acc, field) => {
                      const key = field.section || 'General Details';
                      (acc[key] = acc[key] || []).push(field);
                      return acc;
                    }, {} as Record<string, FormField[]>)
                  ) as [string, FormField[]][]
                ).map(([section, fields]) => (
                  <div key={section} className="animate-in fade-in slide-in-from-bottom-2">
                    <h4 className="text-xs font-black uppercase tracking-widest text-slate-600 dark:text-gray-400 mb-3 border-b border-slate-200 dark:border-white/5 pb-2">
                      {section}
                    </h4>
                    <div className="space-y-3">
                      {fields.map((field, idx) => {
                        const fieldKey = `${section}-${idx}`;
                        const isCopied = copiedKey === fieldKey;
                        return (
                          <div
                            key={fieldKey}
                            className="flex items-start gap-4 p-3 rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-transparent hover:bg-slate-50 dark:hover:bg-white/10 transition-colors group shadow-sm dark:shadow-none"
                          >
                            <div
                              className={`mt-1 w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                                field.status === 'filled'
                                  ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                                  : field.status === 'missing'
                                    ? 'bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400'
                                    : 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-400'
                              }`}
                            >
                              {field.status === 'filled' ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-slate-600 dark:text-gray-400 font-bold uppercase mb-0.5">{field.label}</p>
                              <p
                                className={`font-medium text-sm break-words ${
                                  field.status === 'missing' ? 'text-red-700 dark:text-red-400 italic' : 'text-slate-950 dark:text-white'
                                }`}
                              >
                                {field.status === 'missing' ? 'Data missing in profile' : field.value}
                              </p>
                            </div>
                            {field.status !== 'missing' && field.value && (
                              <button
                                type="button"
                                onClick={() => void handleCopy(field.value, fieldKey)}
                                aria-label={isCopied ? `Copied ${field.label}` : `Copy ${field.label}`}
                                className="p-2 rounded-lg text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 sm:opacity-75 sm:group-hover:opacity-100 transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 dark:focus-visible:ring-cyan-400"
                                title={isCopied ? 'Copied!' : 'Copy Value'}
                              >
                                {isCopied ? <Check size={16} className="text-emerald-700 dark:text-emerald-400" /> : <Copy size={16} />}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-6 border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#0a0a1a] shrink-0">
              <button
                type="button"
                onClick={() => setStep('upload')}
                className="w-full py-4 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-900 dark:text-white font-bold border border-slate-300 dark:border-white/10 transition-all"
              >
                Scan Another Page
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FormDigitizer;
