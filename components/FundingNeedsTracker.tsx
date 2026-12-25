// components/FundingNeedsTracker.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  Camera,
  Upload,
  X,
  Loader2,
  PenTool,
  BarChart3,
  ChevronRight,
  Plus,
  Trash2,
  Search,
  Link as LinkIcon,
  FileText,
  Check,
  Presentation,
  Crown,
} from 'lucide-react';
import { Type } from '@google/genai';
import { createGeminiClient } from '../services/geminiClient';
import { doc, collection, getDocs, addDoc, deleteDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../services/firebase';
import { handleGeminiError } from '../services/geminiError';
import { saveDocumentContent } from '../services/documentStorage';
import { User } from '../types';
import ProposalStudio from './proposal/ProposalStudio';
import BusinessPlanStudio from './businessPlan/BusinessPlanStudio';
import PresentationDesigner from './PresentationDesigner';
import { canUsePaidDraftingTools, canUsePitchDeck } from '../utils/pricing';
import { showToast, showConfirm } from './FeedbackProvider';
import { CosmicCardBackdrop, getCosmicSceneByIndex } from './ui/CosmicCardBackdrop';

interface FundingNeedsTrackerProps {
  user: User | null;
  onUpgrade: () => void;
  businessInfo: Record<string, unknown> | null;
  ownerInfo: Record<string, unknown> | null;
}

export interface FundingNeed {
  id: string;
  itemName: string;
  estimatedCost: number;
  reason: string;
  status: 'pending' | 'applied' | 'received';
  appliedTo?: string;
  productLink?: string;
  quotationDocId?: string;
  quotationDocName?: string;
}

const FundingNeedsTracker: React.FC<FundingNeedsTrackerProps> = ({ user, onUpgrade, businessInfo }) => {
  const [needs, setNeeds] = useState<FundingNeed[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [newItem, setNewItem] = useState({ itemName: '', estimatedCost: '', reason: '', appliedTo: '' });

  const [activeProposalNeed, setActiveProposalNeed] = useState<FundingNeed | null>(null);
  const [activePlanNeed, setActivePlanNeed] = useState<FundingNeed | null>(null);
  const [showPitchDeckStudio, setShowPitchDeckStudio] = useState(false);

  const [editingLinkFor, setEditingLinkFor] = useState<string | null>(null);
  const [tempLink, setTempLink] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingQuotationFor, setUploadingQuotationFor] = useState<string | null>(null);

  useEffect(() => {
    const fetchNeeds = async () => {
      if (!user) return;
      try {
        const needsRef = collection(db, 'users', user.id, 'funding_needs');
        const snap = await getDocs(needsRef);
        const fetched = snap.docs.map((d) => ({ id: d.id, ...d.data() } as FundingNeed));
        setNeeds(fetched);
      } catch (error) {
        console.error(error);
        showToast('Could not load your funding needs.', 'error');
      } finally {
        setIsLoading(false);
      }
    };
    fetchNeeds();
  }, [user]);

  const handleAddNeed = async () => {
    if (!user) return;
    if (!newItem.itemName.trim() || !newItem.estimatedCost) return;

    try {
      const needsRef = collection(db, 'users', user.id, 'funding_needs');
      const docData: Omit<FundingNeed, 'id'> = {
        itemName: newItem.itemName.trim(),
        estimatedCost: Number(newItem.estimatedCost),
        reason: newItem.reason.trim(),
        status: 'pending',
        appliedTo: newItem.appliedTo.trim(),
      };
      const docRef = await addDoc(needsRef, docData);
      setNeeds((prev) => [...prev, { id: docRef.id, ...docData }]);
      setNewItem({ itemName: '', estimatedCost: '', reason: '', appliedTo: '' });
      setIsAdding(false);
      showToast('Funding need added.', 'success');
    } catch (e) {
      console.error(e);
      showToast('Failed to add funding need. Please try again.', 'error');
    }
  };

  const handleRemoveNeed = async (id: string) => {
    if (!user) return;
    const confirmed = await showConfirm({
      title: 'Delete Funding Need',
      message: 'Remove this funding need from your tracker?',
      confirmLabel: 'Remove',
      destructive: true,
    });
    if (!confirmed) return;

    try {
      await deleteDoc(doc(db, 'users', user.id, 'funding_needs', id));
      setNeeds((prev) => prev.filter((n) => n.id !== id));
      showToast('Funding need removed.', 'info');
    } catch (e) {
      console.error(e);
      showToast('Could not delete funding need.', 'error');
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: FundingNeed['status']) => {
    if (!user) return;
    const nextStatus: FundingNeed['status'] =
      currentStatus === 'pending' ? 'applied' : currentStatus === 'applied' ? 'received' : 'pending';
    try {
      await updateDoc(doc(db, 'users', user.id, 'funding_needs', id), { status: nextStatus });
      setNeeds((prev) => prev.map((n) => (n.id === id ? { ...n, status: nextStatus } : n)));
    } catch (e) {
      console.error(e);
      showToast('Could not update status.', 'error');
    }
  };

  const handleSaveLink = async (id: string) => {
    if (!user) return;
    const trimmed = tempLink.trim();
    if (trimmed && !/^https?:\/\//i.test(trimmed)) {
      showToast('Please enter a valid URL starting with https:// or http://', 'warning');
      return;
    }
    try {
      await updateDoc(doc(db, 'users', user.id, 'funding_needs', id), { productLink: trimmed });
      setNeeds((prev) => prev.map((n) => (n.id === id ? { ...n, productLink: trimmed } : n)));
      setEditingLinkFor(null);
      showToast('Supplier link saved.', 'success');
    } catch (e) {
      console.error('Failed to save link', e);
      showToast('Could not save supplier link.', 'error');
    }
  };

  const handleUploadQuotation = async (e: React.ChangeEvent<HTMLInputElement>, needId: string) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !user) return;
    const file = files[0];

    if (file.size > 5 * 1024 * 1024) {
      showToast('Quotation file is too large (max 5MB).', 'warning');
      setUploadingQuotationFor(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setUploadingQuotationFor(needId);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const dataUrl = String(reader.result || '');
        const base64Data = dataUrl.split(',')[1] || '';

        const docsRef = collection(db, 'users', user.id, 'documents');
        const newDoc = {
          userId: user.id,
          name: `Quotation: ${file.name}`,
          type: file.type || 'application/pdf',
          size: file.size,
          uploadDate: new Date().toISOString(),
          category: 'Quotation',
          hasChunks: true,
          createdAt: serverTimestamp(),
        };

        const docRef = await addDoc(docsRef, newDoc);
        // Save real chunked content so it is downloadable from Documents Vault & Application Pack
        await saveDocumentContent(user.id, docRef.id, dataUrl);

        const updateData: Partial<FundingNeed> = {
          quotationDocId: docRef.id,
          quotationDocName: newDoc.name,
        };

        // Attempt Gemini extraction (gracefully keep upload even if AI extraction fails)
        try {
          const ai = await createGeminiClient();
          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [
              {
                role: 'user',
                parts: [
                  { inlineData: { data: base64Data, mimeType: file.type || 'application/pdf' } },
                  {
                    text: 'Extract the primary quoted item name and total cost in ZAR from this quotation. Return ONLY JSON like {"itemName": "Product Name", "estimatedCost": 25000}. If not clearly readable, return {}.',
                  },
                ],
              },
            ],
            config: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  itemName: { type: Type.STRING },
                  estimatedCost: { type: Type.NUMBER },
                },
              },
            },
          });

          const extracted = JSON.parse(response.text || '{}') as { itemName?: string; estimatedCost?: number };
          if (extracted.itemName && extracted.estimatedCost) {
            updateData.itemName = extracted.itemName;
            updateData.estimatedCost = extracted.estimatedCost;
            showToast(
              `Quotation saved to vault! Extracted ${extracted.itemName} (R${extracted.estimatedCost.toLocaleString()}).`,
              'success'
            );
          } else {
            showToast('Quotation saved to your Documents Vault.', 'success');
          }
        } catch (aiErr) {
          handleGeminiError(aiErr);
          showToast('Quotation saved to your Documents Vault (you can edit item cost manually).', 'info');
        }

        await updateDoc(doc(db, 'users', user.id, 'funding_needs', needId), updateData);
        setNeeds((prev) => prev.map((n) => (n.id === needId ? { ...n, ...updateData } : n)));
      } catch (error) {
        console.error('Failed to upload quotation:', error);
        showToast('Failed to upload quotation. Please try again.', 'error');
      } finally {
        setUploadingQuotationFor(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.onerror = () => {
      showToast('Failed to read the selected file.', 'error');
      setUploadingQuotationFor(null);
    };
    reader.readAsDataURL(file);
  };

  const hasPitchDeck = canUsePitchDeck(user?.subscriptionPlan);
  const businessNameStr = (typeof businessInfo?.name === 'string' && businessInfo.name) || user?.businessName || '';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-2xl font-black text-slate-950 dark:text-white flex items-center gap-2">Funding Needs Tracker</h3>
          <p className="text-slate-600 dark:text-gray-400 text-sm">List specific assets or capital needs, attach quotations, and generate tailored documents.</p>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="flex items-center gap-2 bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-500 dark:hover:bg-indigo-400 text-white px-4 py-2 rounded-xl text-sm font-bold transition-all"
        >
          {isAdding ? <X size={16} /> : <Plus size={16} />} {isAdding ? 'Cancel' : 'Add New Need'}
        </button>
      </div>

      {isAdding && (
        <div data-cosmic-scene="custom" className="glass-panel p-6 rounded-3xl border border-indigo-300 dark:border-indigo-500/30 animate-in fade-in slide-in-from-top-4">
          <CosmicCardBackdrop variant="lunar-arc" intensity="subtle" scrim="top-left" phase={3} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest">Item Name</label>
              <input
                type="text"
                autoFocus
                placeholder="e.g. Industrial Printer, Cold Room, Delivery Van"
                className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                value={newItem.itemName}
                onChange={(e) => setNewItem({ ...newItem, itemName: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest">Estimated Cost (ZAR)</label>
              <input
                type="number"
                placeholder="e.g. 50000"
                className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                value={newItem.estimatedCost}
                onChange={(e) => setNewItem({ ...newItem, estimatedCost: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest">Applying To (Optional)</label>
              <input
                type="text"
                placeholder="e.g. NYDA, NEF, SEDFA"
                className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                value={newItem.appliedTo}
                onChange={(e) => setNewItem({ ...newItem, appliedTo: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-1 mb-6">
            <label className="text-xs font-bold text-slate-700 dark:text-gray-400 uppercase tracking-widest">Reason / Business Impact</label>
            <textarea
              placeholder="Briefly explain why this asset is needed and how it grows revenue or creates jobs"
              className="w-full bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl px-4 py-3 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none h-20"
              value={newItem.reason}
              onChange={(e) => setNewItem({ ...newItem, reason: e.target.value })}
            />
          </div>
          <button
            onClick={handleAddNeed}
            disabled={!newItem.itemName.trim() || !newItem.estimatedCost}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl transition-all disabled:opacity-50"
          >
            Save Funding Need
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="animate-spin text-indigo-600 dark:text-indigo-400" size={32} />
        </div>
      ) : needs.length === 0 && !isAdding ? (
        <div data-cosmic-scene="custom" className="glass-panel p-16 rounded-3xl text-center border-dashed border-2 border-slate-300 dark:border-white/10">
          <CosmicCardBackdrop variant="titan-mist" intensity="serene" scrim="center" phase={11} />
          <Camera size={48} className="mx-auto text-slate-500 dark:text-gray-400 mb-4" />
          <p className="text-slate-600 dark:text-gray-400 font-bold">No funding needs added yet. Add your equipment or capital requirements to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 mt-6">
          {needs.map((need, needIdx) => (
            <div key={need.id} data-cosmic-scene="custom" className="glass-panel p-6 rounded-3xl relative overflow-hidden group border border-slate-200 dark:border-white/5">
              <CosmicCardBackdrop variant={getCosmicSceneByIndex(needIdx + 4)} intensity="subtle" scrim="top-left" phase={needIdx + 4} />
              <div className="absolute top-0 right-0 p-3 rounded-bl-3xl bg-slate-100 dark:bg-white/5 flex gap-2">
                <button
                  onClick={() => handleRemoveNeed(need.id)}
                  aria-label={`Remove ${need.itemName}`}
                  className="text-slate-600 dark:text-gray-400 hover:text-red-700 dark:hover:text-red-400 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="flex flex-col lg:flex-row gap-6">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h4 className="text-xl font-black text-slate-950 dark:text-white">{need.itemName}</h4>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(need.id, need.status)}
                      title="Click to cycle status"
                      className={`text-xs font-black uppercase tracking-widest px-2.5 py-0.5 rounded cursor-pointer ${
                        need.status === 'received'
                          ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/30'
                          : need.status === 'applied'
                            ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-400 border border-amber-300 dark:border-amber-500/30'
                            : 'bg-slate-100 dark:bg-gray-500/20 text-slate-700 dark:text-gray-400 border border-slate-300 dark:border-gray-500/30'
                      }`}
                    >
                      {need.status === 'received' ? 'Received ✓' : need.status === 'applied' ? 'Applied' : 'Pending'}
                    </button>
                  </div>

                  <div className="text-cyan-800 dark:text-cyan-400 font-black text-2xl mb-4">R{need.estimatedCost.toLocaleString()}</div>

                  {need.reason && (
                    <div className="bg-slate-50 dark:bg-white/5 p-4 rounded-xl border border-slate-200 dark:border-white/5 mb-4">
                      <p className="text-sm font-medium text-slate-700 dark:text-gray-300 italic">&ldquo;{need.reason}&rdquo;</p>
                    </div>
                  )}

                  {need.appliedTo && (
                    <p className="text-xs font-bold text-slate-600 dark:text-gray-400 uppercase tracking-widest mb-4">
                      Applying to: <span className="text-slate-950 dark:text-white">{need.appliedTo}</span>
                    </p>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 border-t border-slate-200 dark:border-white/5 pt-4">
                    <div>
                      <p className="text-xs font-bold text-slate-600 dark:text-gray-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                        <LinkIcon size={12} /> Product Link
                      </p>
                      {editingLinkFor === need.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="url"
                            autoFocus
                            className="flex-1 bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded px-2 py-1 text-sm text-slate-950 dark:text-white focus:outline-none"
                            value={tempLink}
                            onChange={(e) => setTempLink(e.target.value)}
                            placeholder="https://"
                          />
                          <button onClick={() => handleSaveLink(need.id)} className="bg-emerald-600 dark:bg-emerald-500 hover:bg-emerald-500 dark:hover:bg-emerald-400 text-white rounded p-1">
                            <Check size={16} />
                          </button>
                          <button onClick={() => setEditingLinkFor(null)} className="bg-slate-200 dark:bg-gray-700 hover:bg-slate-300 dark:hover:bg-gray-600 text-slate-800 dark:text-white rounded p-1">
                            <X size={16} />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          {need.productLink ? (
                            <a
                              href={need.productLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-cyan-800 dark:text-cyan-400 hover:underline truncate max-w-[200px]"
                            >
                              {need.productLink}
                            </a>
                          ) : (
                            <span className="text-sm text-slate-600 dark:text-gray-400 italic">No link added</span>
                          )}
                          <button
                            onClick={() => {
                              setTempLink(need.productLink || '');
                              setEditingLinkFor(need.id);
                            }}
                            className="text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white text-xs ml-2 underline"
                          >
                            Edit
                          </button>
                        </div>
                      )}
                    </div>

                    <div>
                      <p className="text-xs font-bold text-slate-600 dark:text-gray-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                        <FileText size={12} /> Quotation PDF
                      </p>
                      {need.quotationDocName ? (
                        <div className="flex items-center gap-2 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded px-3 py-1.5 w-fit">
                          <FileText size={14} className="text-emerald-700 dark:text-emerald-400" />
                          <span className="text-sm font-bold text-slate-950 dark:text-white truncate max-w-[150px]">{need.quotationDocName}</span>
                          <span className="text-xs bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-400 px-1.5 py-0.5 rounded ml-1">Vault</span>
                        </div>
                      ) : (
                        <div>
                          {uploadingQuotationFor === need.id ? (
                            <div className="flex items-center gap-2">
                              <Loader2 size={16} className="animate-spin text-slate-600 dark:text-gray-400" />
                              <span className="text-xs text-slate-600 dark:text-gray-400">Uploading &amp; scanning...</span>
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                setUploadingQuotationFor(need.id);
                                fileInputRef.current?.click();
                              }}
                              className="text-xs flex items-center gap-2 bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 px-3 py-1.5 rounded transition-colors text-slate-800 dark:text-gray-300 border border-slate-200 dark:border-transparent"
                            >
                              <Upload size={14} /> Upload PDF to Vault
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="w-full lg:w-72 space-y-3">
                  <p className="text-xs font-bold text-slate-600 dark:text-gray-400 uppercase tracking-widest text-center">Generate Document</p>
                  <button
                    onClick={() => {
                      if (!canUsePaidDraftingTools(user?.subscriptionPlan)) {
                        onUpgrade();
                        return;
                      }
                      setActiveProposalNeed(need);
                    }}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:bg-cyan-50 dark:hover:bg-cyan-500/10 hover:border-cyan-400 dark:hover:border-cyan-500/30 transition-all text-left text-slate-900 dark:text-white"
                  >
                    <div className="flex items-center gap-3">
                      <PenTool size={16} className="text-cyan-700 dark:text-cyan-400" />
                      <span className="text-xs font-bold">Funding Proposal</span>
                    </div>
                    <ChevronRight size={14} className="text-slate-500 dark:text-gray-400" />
                  </button>

                  <button
                    onClick={() => {
                      if (!canUsePaidDraftingTools(user?.subscriptionPlan)) {
                        onUpgrade();
                        return;
                      }
                      setActivePlanNeed(need);
                    }}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 hover:border-indigo-400 dark:hover:border-indigo-500/30 transition-all text-left text-slate-900 dark:text-white"
                  >
                    <div className="flex items-center gap-3">
                      <BarChart3 size={16} className="text-indigo-700 dark:text-indigo-400" />
                      <span className="text-xs font-bold">Business Plan</span>
                    </div>
                    <ChevronRight size={14} className="text-slate-500 dark:text-gray-400" />
                  </button>

                  <button
                    onClick={() => {
                      if (!hasPitchDeck) {
                        onUpgrade();
                        return;
                      }
                      setShowPitchDeckStudio(true);
                    }}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:bg-violet-50 dark:hover:bg-purple-500/10 hover:border-violet-400 dark:hover:border-purple-500/30 transition-all text-left text-slate-900 dark:text-white"
                  >
                    <div className="flex items-center gap-3">
                      <Presentation size={16} className="text-violet-700 dark:text-purple-400" />
                      <span className="text-xs font-bold">AI Pitch Deck</span>
                    </div>
                    {!hasPitchDeck ? (
                      <Crown size={14} className="text-amber-600 dark:text-amber-400" />
                    ) : (
                      <ChevronRight size={14} className="text-slate-500 dark:text-gray-400" />
                    )}
                  </button>

                  <a
                    href={`https://www.google.com/search?q=${encodeURIComponent(need.itemName + ' price South Africa')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 hover:border-emerald-400 dark:hover:border-emerald-500/30 transition-all text-left mt-2 text-slate-900 dark:text-white"
                  >
                    <div className="flex items-center gap-3">
                      <Search size={16} className="text-emerald-700 dark:text-emerald-400" />
                      <span className="text-xs font-bold">Find SA Quotations</span>
                    </div>
                    <ChevronRight size={14} className="text-slate-500 dark:text-gray-400" />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeProposalNeed && user && (
        <ProposalStudio
          user={user}
          onClose={() => setActiveProposalNeed(null)}
          onUpgrade={onUpgrade}
          prefill={{
            businessName: businessNameStr,
            amount: activeProposalNeed.estimatedCost ? String(activeProposalNeed.estimatedCost) : '',
            purpose:
              activeProposalNeed.reason || `Acquiring ${activeProposalNeed.itemName} for business operations and growth.`,
            preparedFor: activeProposalNeed.appliedTo || '',
          }}
        />
      )}

      {activePlanNeed && user && (
        <BusinessPlanStudio
          user={user}
          onClose={() => setActivePlanNeed(null)}
          onUpgrade={onUpgrade}
          prefill={{
            businessName: businessNameStr,
            amount: activePlanNeed.estimatedCost ? String(activePlanNeed.estimatedCost) : '',
            purpose: activePlanNeed.reason || `Acquiring ${activePlanNeed.itemName} for business operations and growth.`,
            preparedFor: activePlanNeed.appliedTo || '',
          }}
        />
      )}

      {showPitchDeckStudio && user && (
        <PresentationDesigner user={user} onClose={() => setShowPitchDeckStudio(false)} />
      )}

      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept=".pdf,image/*"
        onChange={(e) => uploadingQuotationFor && handleUploadQuotation(e, uploadingQuotationFor)}
      />
    </div>
  );
};

export default FundingNeedsTracker;
