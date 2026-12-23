// components/AILogoGenerator.tsx
import React, { useState } from 'react';
import { X, Wand2, Loader2, Download, Image as ImageIcon, Check, FolderPlus } from 'lucide-react';
import { addDoc, collection } from 'firebase/firestore';
import { User } from '../types';
import { createGeminiClient } from '../services/geminiClient';
import { handleGeminiError } from '../services/geminiError';
import { db, handleFirestoreError, OperationType } from '../services/firebase';
import { saveDocumentContent } from '../services/documentStorage';
import { showToast } from './FeedbackProvider';
import { useDialogAccessibility } from '../utils/useDialogAccessibility';

interface AILogoGeneratorProps {
  user: User | null;
  onClose: () => void;
}

const AILogoGenerator: React.FC<AILogoGeneratorProps> = ({ user, onClose }) => {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedToVault, setSavedToVault] = useState(false);
  const [generatedLogoUrl, setGeneratedLogoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useDialogAccessibility<HTMLDivElement>({
    isOpen: true,
    onClose,
    disableEscape: isGenerating || isSaving,
  });

  const handleGenerate = async () => {
    if (!prompt.trim()) return;

    setIsGenerating(true);
    setError(null);
    setSavedToVault(false);

    try {
      const ai = await createGeminiClient();
      const logoPrompt = `Create a clean, modern, minimalist vector-style brand logo for a South African business named "${user?.businessName || 'My Business'}". Style notes: ${prompt.trim()}. Clean white background, crisp edges, iconic mark, corporate identity quality.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: logoPrompt }] },
        config: {
          imageConfig: {
            aspectRatio: '1:1',
          },
        },
      });

      let imageUrl: string | null = null;
      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if ((part as { thought?: boolean }).thought) continue;
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType || 'image/png';
          imageUrl = `data:${mime};base64,${part.inlineData.data}`;
          break;
        }
      }

      if (!imageUrl) {
        throw new Error('No image was returned by the model.');
      }

      setGeneratedLogoUrl(imageUrl);
      showToast('Logo generated successfully!', 'success');
    } catch (err) {
      handleGeminiError(err);
      setError('Failed to generate logo. Please refine your prompt and try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveToVault = async () => {
    if (!user || !generatedLogoUrl || isSaving) return;
    setIsSaving(true);
    try {
      const safeName = (user.businessName || 'Business').replace(/[^\w\- ]/g, '').trim() || 'Business';
      const fileName = `${safeName}_Logo_${Date.now().toString().slice(-4)}.png`;
      const approxBytes = Math.round((generatedLogoUrl.length * 3) / 4);
      const sizeLabel = approxBytes > 1024 * 1024
        ? `${(approxBytes / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(approxBytes / 1024))} KB`;

      const docRef = await addDoc(collection(db, 'users', user.id, 'documents'), {
        name: fileName,
        category: 'Branding',
        size: sizeLabel,
        type: 'image/png',
        uploadDate: new Date().toLocaleDateString('en-ZA'),
        hasChunks: true,
      });

      await saveDocumentContent(user.id, docRef.id, generatedLogoUrl);
      setSavedToVault(true);
      showToast('Logo saved to your Documents Vault.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.id}/documents`, 'saving your generated logo');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-300">
      <div className="absolute inset-0 bg-slate-950/60 dark:bg-black/90 backdrop-blur-md" onClick={onClose} aria-hidden="true"></div>

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-logo-gen-title"
        tabIndex={-1}
        className="relative bg-white dark:bg-[#0a0a1a] border border-slate-200 dark:border-white/10 rounded-[2rem] w-full max-w-3xl max-h-[90vh] overflow-y-auto flex flex-col shadow-2xl focus:outline-none"
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-white/10 flex justify-between items-center bg-slate-50 dark:bg-white/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-pink-100 dark:bg-pink-500/20 text-pink-700 dark:text-pink-400 flex items-center justify-center">
              <Wand2 size={20} />
            </div>
            <div>
              <h2 id="ai-logo-gen-title" className="text-xl font-black text-slate-950 dark:text-white">AI Logo Generator</h2>
              <p className="text-sm text-slate-600 dark:text-gray-400">Create a professional brand identity</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close logo generator"
            className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 md:p-8 flex flex-col md:flex-row gap-8">
          {/* Controls */}
          <div className="flex-1 space-y-6">
            <div>
              <p className="block text-sm font-bold text-slate-600 dark:text-gray-400 uppercase tracking-widest mb-2">
                Business Name
              </p>
              <div className="px-4 py-3 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-slate-950 dark:text-white font-medium">
                {user?.businessName || 'Your Business'}
              </div>
            </div>

            <div>
              <label htmlFor="logo-brand-prompt" className="block text-sm font-bold text-slate-600 dark:text-gray-400 uppercase tracking-widest mb-2">
                Describe Your Brand
              </label>
              <textarea
                id="logo-brand-prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. A logistics company using emerald green and charcoal, sleek geometric arrow emblem..."
                className="w-full px-4 py-3 bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-500/60 focus:border-pink-500/50 transition-all h-32 resize-none"
              />
            </div>

            <button
              type="button"
              onClick={() => void handleGenerate()}
              disabled={isGenerating || !prompt.trim()}
              className="w-full py-4 bg-pink-600 hover:bg-pink-500 disabled:bg-slate-200 dark:disabled:bg-white/5 disabled:text-slate-500 dark:disabled:text-gray-400 text-white font-black rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-pink-500/20 disabled:shadow-none"
            >
              {isGenerating ? (
                <>
                  <Loader2 size={20} className="animate-spin" /> Designing Logo...
                </>
              ) : (
                <>
                  <Wand2 size={20} /> Generate Logo
                </>
              )}
            </button>

            {error && (
              <div role="alert" aria-live="assertive" className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-700 dark:text-red-400 text-sm rounded-xl text-center">
                {error}
              </div>
            )}
          </div>

          {/* Preview */}
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="w-full aspect-square max-w-[300px] bg-slate-50 dark:bg-white/5 border-2 border-dashed border-slate-300 dark:border-white/10 rounded-[2rem] flex items-center justify-center overflow-hidden relative">
              {isGenerating ? (
                <div className="flex flex-col items-center text-pink-700 dark:text-pink-400">
                  <Loader2 size={40} className="animate-spin mb-4" />
                  <p className="text-sm font-bold animate-pulse">Designing...</p>
                </div>
              ) : generatedLogoUrl ? (
                <img src={generatedLogoUrl} alt="Generated Logo" className="w-full h-full object-cover" />
              ) : (
                <div className="flex flex-col items-center text-slate-600 dark:text-gray-400">
                  <ImageIcon size={48} className="mb-4 opacity-50" />
                  <p className="text-sm font-bold">Your Logo Will Appear Here</p>
                </div>
              )}
            </div>

            {generatedLogoUrl && !isGenerating && (
              <div className="flex flex-wrap items-center justify-center gap-2.5 mt-4 w-full max-w-[300px]">
                <a
                  href={generatedLogoUrl}
                  download={`${(user?.businessName || 'business').replace(/\s+/g, '_')}_logo.png`}
                  className="flex-1 py-2.5 px-4 bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-gray-200 font-black text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Download size={15} /> Download
                </a>
                {user && (
                  <button
                    type="button"
                    onClick={() => void handleSaveToVault()}
                    disabled={isSaving || savedToVault}
                    className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 disabled:opacity-70 text-slate-900 dark:text-white font-bold text-xs rounded-xl border border-slate-300 dark:border-white/15 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {isSaving ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : savedToVault ? (
                      <>
                        <Check size={15} className="text-emerald-700 dark:text-emerald-400" /> Saved
                      </>
                    ) : (
                      <>
                        <FolderPlus size={15} /> Save to Vault
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AILogoGenerator;
