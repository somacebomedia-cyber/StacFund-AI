// components/AdvertGenerator.tsx
import React, { useState } from 'react';
import { X, Megaphone, Loader2, Download, Sparkles, FolderPlus, Check } from 'lucide-react';
import { addDoc, collection } from 'firebase/firestore';
import { createGeminiClient } from '../services/geminiClient';
import { handleGeminiError } from '../services/geminiError';
import { db, handleFirestoreError, OperationType } from '../services/firebase';
import { saveDocumentContent } from '../services/documentStorage';
import { User } from '../types';
import { showToast } from './FeedbackProvider';
import { useDialogAccessibility } from '../utils/useDialogAccessibility';

interface AdvertGeneratorProps {
  user: User | null;
  onClose: () => void;
  initialPrompt?: string;
}

const AdvertGenerator: React.FC<AdvertGeneratorProps> = ({ user, onClose, initialPrompt = '' }) => {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedToVault, setSavedToVault] = useState(false);
  const [generatedVisualUrl, setGeneratedVisualUrl] = useState<string | null>(null);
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
      const advertPrompt = `Create a crisp, high-impact 16:9 marketing poster and product visual for a South African business named "${user?.businessName || 'Business'}". Campaign brief: ${prompt.trim()}. Commercial studio photography aesthetic, dramatic lighting, clean composition, high resolution.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: advertPrompt }] },
        config: {
          imageConfig: {
            aspectRatio: '16:9',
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
        throw new Error('No visual was returned by the model.');
      }

      setGeneratedVisualUrl(imageUrl);
      showToast('Ad visual generated!', 'success');
    } catch (err) {
      handleGeminiError(err);
      setError('Failed to generate ad visual. Please adjust your brief and try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveToVault = async () => {
    if (!user || !generatedVisualUrl || isSaving) return;
    setIsSaving(true);
    try {
      const safeName = (user.businessName || 'Business').replace(/[^\w\- ]/g, '').trim() || 'Business';
      const fileName = `${safeName}_Ad_Visual_${Date.now().toString().slice(-4)}.png`;
      const approxBytes = Math.round((generatedVisualUrl.length * 3) / 4);
      const sizeLabel = approxBytes > 1024 * 1024
        ? `${(approxBytes / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(approxBytes / 1024))} KB`;

      const docRef = await addDoc(collection(db, 'users', user.id, 'documents'), {
        name: fileName,
        category: 'Marketing',
        size: sizeLabel,
        type: 'image/png',
        uploadDate: new Date().toLocaleDateString('en-ZA'),
        hasChunks: true,
      });

      await saveDocumentContent(user.id, docRef.id, generatedVisualUrl);
      setSavedToVault(true);
      showToast('Ad visual saved to your Documents Vault.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.id}/documents`, 'saving your ad visual');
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
        aria-labelledby="advert-gen-title"
        tabIndex={-1}
        className="relative bg-white dark:bg-[#0a0a1a] border border-slate-200 dark:border-white/10 rounded-[2rem] w-full max-w-4xl max-h-[90vh] overflow-y-auto flex flex-col shadow-2xl focus:outline-none"
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-white/10 flex justify-between items-center bg-slate-50 dark:bg-white/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-400 flex items-center justify-center">
              <Megaphone size={20} />
            </div>
            <div>
              <h2 id="advert-gen-title" className="text-xl font-black text-slate-950 dark:text-white">AI Marketing &amp; Ad Visual Studio</h2>
              <p className="text-sm text-slate-600 dark:text-gray-400">Generate 16:9 campaign posters &amp; promotional visuals</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ad visual studio"
            className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 md:p-8 flex flex-col md:flex-row gap-8">
          {/* Controls */}
          <div className="flex-1 space-y-6">
            <div>
              <label htmlFor="advert-campaign-brief" className="block text-sm font-bold text-slate-600 dark:text-gray-400 uppercase tracking-widest mb-2">
                Campaign Brief
              </label>
              <textarea
                id="advert-campaign-brief"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. Solar backup power kit installed on a modern Johannesburg home at sunset, warm architectural lighting..."
                className="w-full px-4 py-3 bg-white dark:bg-white/5 border border-slate-300 dark:border-white/10 rounded-xl text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/60 focus:border-purple-500/50 transition-all h-32 resize-none"
              />
            </div>

            <button
              type="button"
              onClick={() => void handleGenerate()}
              disabled={isGenerating || !prompt.trim()}
              className="w-full py-4 bg-purple-600 hover:bg-purple-500 disabled:bg-slate-200 dark:disabled:bg-white/5 disabled:text-slate-500 dark:disabled:text-gray-400 text-white font-black rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-purple-500/20 disabled:shadow-none"
            >
              {isGenerating ? (
                <>
                  <Loader2 size={20} className="animate-spin" /> Generating Visual...
                </>
              ) : (
                <>
                  <Sparkles size={20} /> Generate Ad Visual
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
            <div className="w-full aspect-video bg-slate-100 dark:bg-black border-2 border-dashed border-slate-300 dark:border-white/10 rounded-[1.5rem] flex items-center justify-center overflow-hidden relative">
              {isGenerating ? (
                <div className="flex flex-col items-center text-purple-700 dark:text-purple-400">
                  <Loader2 size={40} className="animate-spin mb-4" />
                  <p className="text-sm font-bold animate-pulse">Creating campaign visual...</p>
                </div>
              ) : generatedVisualUrl ? (
                <img src={generatedVisualUrl} alt="Generated Ad Visual" className="w-full h-full object-cover" />
              ) : (
                <div className="flex flex-col items-center text-slate-600 dark:text-gray-400">
                  <Megaphone size={44} className="mb-3 opacity-50" />
                  <p className="text-sm font-bold">Your Ad Visual Will Appear Here</p>
                </div>
              )}
            </div>

            {generatedVisualUrl && !isGenerating && (
              <div className="flex flex-wrap items-center justify-center gap-2.5 mt-4 w-full">
                <a
                  href={generatedVisualUrl}
                  download={`${(user?.businessName || 'business').replace(/\s+/g, '_')}_ad_visual.png`}
                  className="flex-1 py-2.5 px-4 bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-gray-200 font-black text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Download size={15} /> Download PNG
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
                        <Check size={15} className="text-emerald-700 dark:text-emerald-400" /> Saved to Vault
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

export default AdvertGenerator;
