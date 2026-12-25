import React, { useState, useEffect, useRef } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { AppDocument, User } from '../types';
import { FolderOpen, FileText, Upload, Download, Trash2, Loader2, Image as ImageIcon, File, Info } from 'lucide-react';
import { saveDocumentContent, getDocumentContent, deleteDocumentContent } from '../services/documentStorage';
import { showToast, showConfirm } from './FeedbackProvider';
import { CosmicCardBackdrop, getCosmicSceneByIndex } from './ui/CosmicCardBackdrop';

interface DocumentsVaultProps {
  user: User | null;
}

const DocumentsVault: React.FC<DocumentsVaultProps> = ({ user }) => {
  const [documents, setDocuments] = useState<AppDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchDocs = async () => {
      if (!user) return;
      try {
        const docsRef = collection(db, 'users', user.id, 'documents');
        const docsSnap = await getDocs(docsRef);
        
        const fetchedDocs: AppDocument[] = [];
        docsSnap.forEach(snap => {
          fetchedDocs.push({ id: snap.id, ...snap.data() } as AppDocument);
        });
        
        fetchedDocs.sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime());
        setDocuments(fetchedDocs);
      } catch (e) {
        console.error("Failed to fetch documents", e);
        showToast("Could not load your Documents Vault right now.", "error");
      } finally {
        setIsLoading(false);
      }
    };
    fetchDocs();
  }, [user]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (file.size > 5 * 1024 * 1024) {
       showToast("File is too large. Maximum size is 5MB.", "warning");
       return;
    }

    setIsUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const base64 = event.target?.result as string;
          
          const newDoc: Omit<AppDocument, 'id'> = {
            userId: user.id,
            name: file.name,
            type: file.type || 'application/octet-stream',
            size: file.size,
            uploadDate: new Date().toISOString(),
            category: 'Uploaded',
            hasChunks: true
          };

          const docRef = await addDoc(collection(db, 'users', user.id, 'documents'), newDoc);
          
          try {
            await saveDocumentContent(user.id, docRef.id, base64);
          } catch (chunkErr) {
            console.error("Chunk save failed", chunkErr);
            await deleteDoc(docRef);
            throw new Error("Failed to save document content");
          }
          
          setDocuments((prev) => [{ id: docRef.id, ...newDoc }, ...prev]);
          showToast(`Uploaded ${file.name} to your vault.`, "success");
        } catch (err) {
          console.error("Document upload processing failed:", err);
          showToast("Failed to upload document content. Please try again.", "error");
        } finally {
          setIsUploading(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Upload error", error);
      showToast("Could not read that file. Please try again.", "error");
      setIsUploading(false);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) return;
    const confirmed = await showConfirm({
      title: "Delete Document",
      message: "Are you sure you want to delete this document from your vault?",
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteDocumentContent(user.id, id);
      await deleteDoc(doc(db, 'users', user.id, 'documents', id));
      setDocuments((prev) => prev.filter(d => d.id !== id));
      showToast("Document deleted.", "info");
    } catch (error) {
      console.error("Delete error", error);
      showToast("Failed to delete document. Please try again.", "error");
    }
  };

  const handleDownload = async (documentObj: AppDocument) => {
    if (!user) return;
    
    if (documentObj.content) {
      triggerDownload(documentObj.content, documentObj.name);
      return;
    }
    
    if (!documentObj.hasChunks && !documentObj.content) {
      showToast("This document's file content is not available for download.", "warning");
      return;
    }

    setDownloadingDocId(documentObj.id);
    try {
      const content = await getDocumentContent(user.id, documentObj.id);
      if (content) {
        triggerDownload(content, documentObj.name);
      } else {
        showToast("Failed to retrieve document content.", "error");
      }
    } catch (e) {
      console.error("Download error", e);
      showToast("An error occurred while preparing the download.", "error");
    } finally {
      setDownloadingDocId(null);
    }
  };

  const triggerDownload = (base64Url: string, filename: string) => {
    const a = document.createElement('a');
    a.href = base64Url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const getFileIcon = (type: string) => {
    if (type.includes('image')) return <ImageIcon size={24} className="text-blue-700 dark:text-blue-400" />;
    if (type.includes('pdf')) return <FileText size={24} className="text-red-700 dark:text-red-400" />;
    return <File size={24} className="text-slate-600 dark:text-gray-400" />;
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="flex justify-between items-center mb-8 gap-4 flex-wrap">
        <div>
          <h3 className="text-2xl font-black text-slate-950 dark:text-white mb-2 flex items-center gap-2">Documents Vault <FolderOpen size={24} className="text-violet-700 dark:text-purple-400" /></h3>
          <p className="text-slate-600 dark:text-gray-400 text-sm">All your uploaded and generated documents securely stored in one place.</p>
        </div>
        <button 
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="flex items-center gap-2 px-4 py-2 bg-slate-950 dark:bg-white/10 hover:bg-slate-800 dark:hover:bg-white/20 text-white rounded-xl font-bold text-sm transition-all shadow-md"
        >
          {isUploading ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
          {isUploading ? 'Uploading...' : 'Upload File'}
        </button>
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          onChange={handleFileChange}
          accept="image/*,.pdf,.doc,.docx"
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="w-8 h-8 text-violet-700 dark:text-purple-400 animate-spin" />
        </div>
      ) : documents.length === 0 ? (
        <div data-cosmic-scene="custom" className="glass-panel p-20 rounded-[2rem] text-center flex flex-col items-center gap-4 border border-slate-200 dark:border-white/5">
          <CosmicCardBackdrop variant="eclipse-calm" intensity="serene" scrim="center" phase={5} />
          <div className="w-16 h-16 rounded-2xl bg-slate-100/90 dark:bg-white/5 flex items-center justify-center text-slate-600 dark:text-gray-400">
             <FolderOpen size={32} />
          </div>
          <h4 className="text-xl font-bold text-slate-950 dark:text-white">Your vault is empty</h4>
          <p className="text-slate-600 dark:text-gray-400 text-sm max-w-sm mx-auto">Upload important business documents, ID copies, and certificates to keep them secure and ready for applications.</p>
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 text-violet-700 dark:text-purple-400 hover:text-violet-900 dark:hover:text-purple-300 font-bold text-sm uppercase tracking-wider"
          >
            Upload your first document
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {documents.map((doc, docIdx) => (
            <div 
              key={doc.id}
              data-cosmic-scene="custom"
              className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-white/5 hover:border-slate-300 dark:hover:border-white/20 transition-all group flex flex-col"
            >
              <CosmicCardBackdrop variant={getCosmicSceneByIndex(docIdx + 3)} intensity="subtle" scrim="top-left" phase={docIdx + 3} />
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-white/5 flex items-center justify-center">
                  {getFileIcon(doc.type)}
                </div>
                <div className="flex gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={() => handleDownload(doc)}
                    disabled={downloadingDocId === doc.id}
                    className="p-2 rounded-lg bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 text-slate-800 dark:text-white transition-colors disabled:opacity-50"
                    title="Download"
                  >
                    {downloadingDocId === doc.id ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                  </button>
                  <button 
                     onClick={(e) => handleDelete(doc.id, e)}
                     className="p-2 rounded-lg bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20 text-red-700 dark:text-red-400 transition-colors"
                     title="Delete"
                  >
                     <Trash2 size={16} />
                  </button>
                </div>
              </div>
              
              <div className="flex-1">
                 <h4 className="font-bold text-base text-slate-950 dark:text-white truncate mb-1" title={doc.name}>{doc.name}</h4>
                 <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-gray-400 font-medium">
                   <span>{formatSize(doc.size)}</span>
                   <span className="w-1 h-1 rounded-full bg-slate-400 dark:bg-gray-600"></span>
                   <span>{new Date(doc.uploadDate).toLocaleDateString()}</span>
                 </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200 dark:border-white/5 flex justify-between items-center text-xs">
                <span className="px-2 py-1 rounded bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-gray-400 font-bold uppercase tracking-wider text-xs">
                  {doc.category || 'Document'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DocumentsVault;
