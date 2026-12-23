
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, X, Send, Sparkles, Loader2, Bot, Minimize2, ArrowUpRight, Mic, MicOff, RotateCcw, Zap, Command, CreditCard, Shield, Paperclip, FileText, Image as ImageIcon } from 'lucide-react';
import { Type, FunctionDeclaration } from '@google/genai';
import { createGeminiClient } from '../services/geminiClient';
import { collection, getDoc, getDocs, updateDoc, doc, deleteDoc, setDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { User } from '../types';
import { handleGeminiError } from '../services/geminiError';
import { showConfirm, showToast } from './FeedbackProvider';

export interface FileAttachment {
  name: string;
  type: string;
  size: number;
  base64: string;
  previewUrl: string;
  isImage: boolean;
}

interface Message {
  role: 'user' | 'model';
  text: string;
  attachment?: {
    name: string;
    type: string;
    previewUrl?: string;
    isImage: boolean;
    size: number;
  };
}

interface AIAssistantProps {
  user: User | null;
  onNavigate?: (page: string) => void;
  onProfileUpdate?: () => void;
}

const AIAssistant: React.FC<AIAssistantProps> = ({ user, onNavigate, onProfileUpdate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [isActing, setIsActing] = useState(false); // New state for tool execution
  const [isListening, setIsListening] = useState(false);
  const [attachment, setAttachment] = useState<FileAttachment | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatRef = useRef<any>(null);
  const recognitionRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Tools Configuration
  const tools: { functionDeclarations: FunctionDeclaration[] } = {
    functionDeclarations: [
      {
        name: 'update_business_profile',
        description: 'Update specific fields in the user business profile such as whatsapp, registration number, industry, or products/services.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            whatsapp: { type: Type.STRING, description: 'The user WhatsApp number in international format.' },
            registration: { type: Type.STRING, description: 'The South African CIPC registration number.' },
            industry: { type: Type.STRING, description: 'The business industry (e.g. Tech, Retail).' },
            productsServices: { type: Type.STRING, description: 'A description of the products or services offered.' },
            description: { type: Type.STRING, description: 'The general business description or vision.' }
          }
        }
      },
      {
        name: 'navigate_to_page',
        description: 'Change the current screen or tab for the user.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            page: { 
              type: Type.STRING, 
              enum: ['dashboard', 'funding', 'profile', 'tools', 'needs', 'applications', 'pricing', 'documents'],
              description: 'The target page to navigate to.' 
            }
          },
          required: ['page']
        }
      },
      {
        name: 'filter_marketplace',
        description: 'Apply search and category filters to the funding marketplace, and navigate the user there.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            search: { type: Type.STRING, description: 'The search query or keyword to filter by (e.g., "preschool", "tech", "under R50k"). Leave empty if not applicable.' },
            category: { type: Type.STRING, enum: ['All', 'GRANT', 'LOAN', 'EQUITY', 'COMPETITION'], description: 'The category to filter by. Defaults to "All".' }
          }
        }
      },
      {
        name: 'generate_logo',
        description: 'Open the AI Logo Generator tool to create a logo for the business.',
        parameters: {
          type: Type.OBJECT,
          properties: {}
        }
      },
      {
        name: 'create_ad_visual',
        description: 'Open the AI Marketing & Ad Visual Studio to generate a 16:9 product poster or marketing visual.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            prompt: { type: Type.STRING, description: 'The visual campaign brief to use for creating the ad visual.' }
          },
          required: ['prompt']
        }
      },
      {
        name: 'read_document',
        description: 'Read a user\'s document by its title keyword from their library.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            titleKeyword: { type: Type.STRING, description: 'A keyword from the title of the document to search for.' }
          },
          required: ['titleKeyword']
        }
      },
      {
        name: 'edit_document',
        description: 'Edit or append to an existing document by its ID.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            docId: { type: Type.STRING, description: 'The ID of the document to edit.' },
            newContent: { type: Type.STRING, description: 'The modified or new content to append or replace.' },
            action: { type: Type.STRING, enum: ['append', 'replace'], description: 'Whether to append to the existing content or replace it entirely.'}
          },
          required: ['docId', 'newContent', 'action']
        }
      },
      {
        name: 'open_form_digitizer',
        description: 'Open the Offline Form Digitizer tool to scan and auto-fill physical municipality forms.',
        parameters: { type: Type.OBJECT, properties: {} }
      },
      {
        name: 'open_business_plan_studio',
        description: "Open the Business Plan Studio to generate a full funder-ready business plan (70-120 pages, professional and sober). Use when the user says things like 'open my business plan', 'write my business plan', 'build a business plan for SEFA', or 'generate a business plan'. Works with voice commands.",
        parameters: {
          type: Type.OBJECT,
          properties: {
            amount: { type: Type.STRING, description: 'The funding amount requested, e.g. "R500 000" or "500000" — only if the user mentioned one.' },
            purpose: { type: Type.STRING, description: 'What the funding is for, if the user said (e.g. "delivery vans and working capital").' }
          }
        }
      },
      {
        name: 'open_proposal_studio',
        description: "Open the Proposal Studio to create a designed funding proposal document from premium templates (Canva-style). Use when the user says things like 'create a proposal', 'build my funding proposal', or 'open the proposal studio'. Works with voice commands.",
        parameters: { type: Type.OBJECT, properties: {} }
      },
      {
        name: 'open_presentation_designer',
        description: 'Open the AI Pitch Deck Designer tool to create a funding presentation.',
        parameters: { type: Type.OBJECT, properties: {} }
      },
      {
        name: 'get_applications',
        description: 'Get the list of the user\'s funding applications and their statuses.',
        parameters: { type: Type.OBJECT, properties: {} }
      },
      {
        name: 'clear_applications',
        description: 'Clear all of the user\'s current applications.',
        parameters: { type: Type.OBJECT, properties: {} }
      },
      {
        name: 'list_documents',
        description: 'List all of the user\'s uploaded documents.',
        parameters: { type: Type.OBJECT, properties: {} }
      },
      {
        name: 'open_dashboard_tab',
        description: 'Change the active tab on the Dashboard screen.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            tab: { type: Type.STRING, enum: ['overview', 'applications', 'needs', 'tools', 'documents'], description: 'The dashboard tab to open.'}
          },
          required: ['tab']
        }
      }
    ]
  };

  // Load Chat History
  useEffect(() => {
    if (user) {
      const savedHistory = localStorage.getItem(`stacfund_chat_history_${user.id}`);
      if (savedHistory) {
        setMessages(JSON.parse(savedHistory));
      } else {
        setMessages([
          { role: 'model', text: `Hi ${user.businessName || 'there'}! I'm your StacFund AI Assistant. I'm agentic now—I can update your profile or navigate the app for you! Try saying "Save my WhatsApp number" or "Show me the marketplace".` }
        ]);
      }
    }
  }, [user]);

  // Persist Chat History
  useEffect(() => {
    if (user && messages.length > 0) {
      localStorage.setItem(`stacfund_chat_history_${user.id}`, JSON.stringify(messages));
    }
  }, [messages, user]);

  // Support external trigger & Escape key close
  useEffect(() => {
    const handleOpenAssistant = () => setIsOpen(true);
    window.addEventListener('open_ai_assistant', handleOpenAssistant);
    return () => window.removeEventListener('open_ai_assistant', handleOpenAssistant);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, isActing]);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(prev => (prev ? `${prev} ${transcript}` : transcript));
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setInput('');
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  const clearChat = () => {
    if (!user) return;
    const initialMessage: Message = { role: 'model', text: `Chat cleared. How else can I help you, ${user.businessName}?` };
    setMessages([initialMessage]);
    localStorage.removeItem(`stacfund_chat_history_${user.id}`);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      showToast('File size exceeds 10MB limit. Please attach a smaller file.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64Clean = result.split(',')[1] || '';
      const isImg = file.type.startsWith('image/');

      setAttachment({
        name: file.name,
        type: file.type || (isImg ? 'image/jpeg' : 'application/pdf'),
        size: file.size,
        base64: base64Clean,
        previewUrl: isImg ? result : '',
        isImage: isImg
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSendMessage = async (e?: React.FormEvent, presetMessage?: string) => {
    e?.preventDefault();
    const rawText = (presetMessage || input).trim();
    if ((!rawText && !attachment) || isTyping || isActing) return;

    const fileToSend = attachment;
    const messageText = rawText || (fileToSend ? `Please review my attached document "${fileToSend.name}" for funding readiness and pitch feedback.` : '');

    const userMessage: Message = { 
      role: 'user', 
      text: messageText,
      attachment: fileToSend ? {
        name: fileToSend.name,
        type: fileToSend.type,
        previewUrl: fileToSend.previewUrl,
        isImage: fileToSend.isImage,
        size: fileToSend.size
      } : undefined
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setAttachment(null);
    setIsTyping(true);

    if (!user) {
      setTimeout(() => {
        setMessages(prev => [...prev, { role: 'model', text: 'You need to be logged in to chat with StacFund AI. Please log in or create an account to continue.' }]);
        setIsTyping(false);
      }, 500);
      return;
    }

    try {
      const ai = await createGeminiClient();
      let parsedProfile: Record<string, unknown> = {};
      try {
        const userSnap = await getDoc(doc(db, 'users', user.id));
        if (userSnap.exists()) {
          const data = userSnap.data();
          parsedProfile = {
            businessName: data.businessName || user.businessName,
            ...(data.profile || {}),
          };
        }
      } catch {
        // fallback to basic user metadata
      }
      
      const sessionChat = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
          tools: [tools],
          systemInstruction: `You are the StacFund AI Assistant. You are AGENTIC. 
          
          CAPABILITIES:
          - Update user profile fields using 'update_business_profile'.
          - Navigate the app using 'navigate_to_page'.
          - Search and filter funding using 'filter_marketplace'.
          - Read/edit user documents using 'read_document' and 'edit_document'.
          - Open Logo generator using 'generate_logo'.
          - Generate Marketing & Ad Visuals using 'create_ad_visual'.
          - Access user applications via 'get_applications' and 'clear_applications'.
          - Open the offline form digitizer with 'open_form_digitizer'.
          - Open the Business Plan Studio with 'open_business_plan_studio' — a full funder-ready business plan with built-in ZAR financials. Pass amount/purpose when the user gave them.
          - Open the Proposal Studio with 'open_proposal_studio' — a funder-aligned funding proposal.
          - Open the AI pitch deck designer with 'open_presentation_designer'.
          - List all uploaded documents with 'list_documents'.
          - Switch Dashboard tabs using 'open_dashboard_tab' (e.g. overview, applications, needs, tools, documents) or open Funding Explorer via 'navigate_to_page' ('funding').
          
          CONTEXT:
          - Business Name: ${user?.businessName || 'N/A'}
          - Full Profile Data: ${JSON.stringify(parsedProfile)}
          
          MULTIMODAL DOCUMENT & IMAGE ANALYSIS:
          - When the user attaches an image or PDF document, analyze it in detail for funding readiness, compliance, and pitch clarity.
          - State what the document is (e.g. Pitch deck slide, Financial projection, Quotation, B-BBEE affidavit, CIPC certificate, Prototype photo).
          - Provide structured feedback:
            1. Key Strengths (what institutional funders will look for)
            2. Missing Items / Red Flags (common rejection reasons)
            3. Actionable Next Steps (concrete fixes to make it fundable)
          
          BEHAVIOR:
          1. Actively use 'read_document' if the user asks about their business plan, pitch deck, or what documents they have. Read the document to answer their question!
          2. Use 'edit_document' if they ask you to modify, add to, or rewrite a section of a document.
          3. For marketing visuals or adverts, call 'create_ad_visual' with a vivid campaign brief.
          4. For logos, call 'generate_logo' and direct the user to the popup.
          5. ALWAYS ACT on the user's behalf if a tool exists for it. DO NOT just give instructions.
          6. Keep conversational responses brief. Let the tools do the work!`,
        },
      });

      let messagePayload: any = messageText;
      if (fileToSend && fileToSend.base64) {
        messagePayload = [
          { text: messageText },
          {
            inlineData: {
              mimeType: fileToSend.type,
              data: fileToSend.base64
            }
          }
        ];
      }

      const AI_TIMEOUT_MS = 35_000;
      const withDeadline = <T,>(promise: Promise<T>, label: string): Promise<T> =>
        new Promise<T>((resolve, reject) => {
          const timer = window.setTimeout(() => {
            reject(new Error(`AI_REQUEST_TIMEOUT:${label}`));
          }, AI_TIMEOUT_MS);
          promise.then(
            (val) => {
              window.clearTimeout(timer);
              resolve(val);
            },
            (err) => {
              window.clearTimeout(timer);
              reject(err);
            }
          );
        });

      const response = await withDeadline(
        sessionChat.sendMessage({ message: messagePayload }),
        'initial_reply'
      );
      
      // Handle Function Calls
      if (response.functionCalls && response.functionCalls.length > 0) {
        setIsActing(true);
        const functionResponses = [];
        
        for (const fc of response.functionCalls) {
          let result: any = { success: true };
          
          if (fc.name === 'update_business_profile') {
            if (user) {
              try {
                await setDoc(doc(db, 'users', user.id), { profile: fc.args }, { merge: true });
                if (onProfileUpdate) onProfileUpdate();
                result = { success: true, detail: `Profile updated with: ${Object.keys(fc.args).join(', ')}` };
              } catch (e) {
                result = { success: false, detail: `Failed to update profile: ${e}` };
              }
            } else {
              result = { success: false, detail: 'User not logged in.' };
            }
          } 
          else if (fc.name === 'navigate_to_page') {
            if (onNavigate) onNavigate(fc.args.page as string);
            result = { success: true, detail: `Navigated user to ${fc.args.page}` };
          }
          else if (fc.name === 'filter_marketplace') {
            if (onNavigate) onNavigate('funding');
            setTimeout(() => {
              window.dispatchEvent(new CustomEvent('update_marketplace_filter', {
                detail: { search: fc.args.search || '', category: fc.args.category || 'All' }
              }));
            }, 60);
            result = { success: true, detail: `Filtered Funding Explorer for: ${fc.args.search || 'all opportunities'} ${fc.args.category ? `in category ${fc.args.category}` : ''}` };
          }
          else if (fc.name === 'generate_logo') {
            try { sessionStorage.setItem('stacfund_pending_tool', 'logo'); } catch { /* ignore */ }
            if (onNavigate) onNavigate('dashboard');
            window.dispatchEvent(new CustomEvent('open_ai_tool', { detail: { tool: 'logo' } }));
            result = { success: true, detail: `Navigated to dashboard and opened Logo Generator.` };
          }
          else if (fc.name === 'create_ad_visual' || fc.name === 'create_video_advert') {
            try { sessionStorage.setItem('stacfund_pending_tool', 'advert'); } catch { /* ignore */ }
            if (onNavigate) onNavigate('dashboard');
            window.dispatchEvent(new CustomEvent('open_ai_tool', { detail: { tool: 'advert', prompt: fc.args.prompt } }));
            result = { success: true, detail: `Opened AI Marketing & Ad Visual Studio with prompt: ${fc.args.prompt}` };
          }
          else if (fc.name === 'read_document') {
             if (user) {
               try {
                 const docsRef = collection(db, 'users', user.id, 'documents');
                 const docSnap = await getDocs(docsRef);
                 const foundDoc = docSnap.docs.map(docItem => ({id: docItem.id, ...docItem.data()})).find((d: any) => d.name?.toLowerCase().includes(String(fc.args.titleKeyword).toLowerCase()));
                 if (foundDoc) {
                   result = { success: true, detail: `Found document "${(foundDoc as any).name}" (ID: ${(foundDoc as any).id}). Content: ${(foundDoc as any).content || 'No text content available'}` };
                 } else {
                   result = { success: true, detail: `No document found containing keyword "${fc.args.titleKeyword}". Available documents: ${docSnap.docs.map(d=>d.data().name).join(', ')}` };
                 }
               } catch (e) {
                 result = { success: false, detail: `Failed to read documents from database: ${e}` };
               }
             } else {
               result = { success: false, detail: `User not logged in.` };
             }
          }
          else if (fc.name === 'edit_document') {
             if (user) {
               try {
                 const dRef = doc(db, 'users', user.id, 'documents', String(fc.args.docId));
                 const allDocs = await getDocs(collection(db, 'users', user.id, 'documents'));
                 const existingDoc = allDocs.docs.find(d => d.id === fc.args.docId);
                 if (existingDoc) {
                   const oldContent = existingDoc.data().content || '';
                   const updatedContent = fc.args.action === 'append' ? oldContent + '\n\n' + fc.args.newContent : fc.args.newContent;
                   await updateDoc(dRef, { content: updatedContent, updatedAt: new Date().toISOString() });
                   result = { success: true, detail: `Successfully updated document ${fc.args.docId} (${fc.args.action}ed).` };
                 } else {
                   result = { success: false, detail: `Document with ID ${fc.args.docId} not found.` };
                 }
               } catch(e) {
                 result = { success: false, detail: `Failed to update document: ${e}` };
               }
             } else {
               result = { success: false, detail: `User not logged in.` };
             }
          }
          else if (fc.name === 'open_form_digitizer') {
            try { sessionStorage.setItem('stacfund_pending_tool', 'digitizer'); } catch { /* ignore */ }
            if (onNavigate) onNavigate('dashboard');
            window.dispatchEvent(new CustomEvent('open_ai_tool', { detail: { tool: 'digitizer' } }));
            result = { success: true, detail: `Navigated to dashboard and opened Offline Form Digitizer.` };
          }
          else if (fc.name === 'open_business_plan_studio') {
            try { sessionStorage.setItem('stacfund_pending_tool', 'business_plan'); } catch { /* ignore */ }
            if (onNavigate) onNavigate('dashboard');
            window.dispatchEvent(new CustomEvent('open_ai_tool', { detail: { tool: 'business_plan', prefill: { amount: fc.args?.amount || undefined, purpose: fc.args?.purpose || undefined } } }));
            result = { success: true, detail: `Opened the Business Plan Studio${fc.args?.amount ? ` prefilled with ${fc.args.amount}` : ''}.` };
          }
          else if (fc.name === 'open_proposal_studio' || fc.name === 'open_funding_proposal') {
            try { sessionStorage.setItem('stacfund_pending_tool', 'proposal'); } catch { /* ignore */ }
            if (onNavigate) onNavigate('dashboard');
            window.dispatchEvent(new CustomEvent('open_ai_tool', { detail: { tool: 'proposal' } }));
            result = { success: true, detail: `Opened the Proposal Studio.` };
          }
          else if (fc.name === 'open_presentation_designer') {
            try { sessionStorage.setItem('stacfund_pending_tool', 'presentation'); } catch { /* ignore */ }
            if (onNavigate) onNavigate('dashboard');
            window.dispatchEvent(new CustomEvent('open_ai_tool', { detail: { tool: 'presentation' } }));
            result = { success: true, detail: `Navigated to dashboard and opened AI Pitch Deck Designer.` };
          }
          else if (fc.name === 'get_applications') {
            if (user) {
              try {
                const appsRef = collection(db, 'users', user.id, 'applications');
                const appSnap = await getDocs(appsRef);
                const apps = appSnap.docs.map(docItem => ({ id: docItem.id, ...docItem.data() }));
                result = { success: true, detail: `User has ${apps.length} applications: ${JSON.stringify(apps)}` };
              } catch (e) {
                result = { success: false, detail: `Failed to fetch applications: ${e}` };
              }
            } else {
              result = { success: false, detail: 'User not logged in.' };
            }
          }
          else if (fc.name === 'clear_applications') {
            if (user) {
              const confirmed = await showConfirm({
                title: 'Clear all funding applications?',
                message: 'StacFund AI requested to delete all applications in your tracker. Confirm to proceed.',
                confirmLabel: 'Clear All',
                destructive: true,
              });
              if (!confirmed) {
                result = { success: false, detail: 'User cancelled clearing applications.' };
              } else {
                try {
                  const appsRef = collection(db, 'users', user.id, 'applications');
                  const appSnap = await getDocs(appsRef);
                  const deletePromises = appSnap.docs.map(document => deleteDoc(doc(db, 'users', user.id, 'applications', document.id)));
                  await Promise.all(deletePromises);
                  result = { success: true, detail: `Successfully cleared all ${appSnap.docs.length} applications.` };
                  if (onNavigate) onNavigate('dashboard');
                } catch (e) {
                  result = { success: false, detail: `Failed to clear applications: ${e}` };
                }
              }
            } else {
              result = { success: false, detail: 'User not logged in.' };
            }
          }
          else if (fc.name === 'list_documents') {
            if (user) {
              try {
                const docsRef = collection(db, 'users', user.id, 'documents');
                const docSnap = await getDocs(docsRef);
                const docs = docSnap.docs.map(doc => ({id: doc.id, name: doc.data().name}));
                result = { success: true, detail: `User has ${docs.length} documents: ${JSON.stringify(docs)}` };
              } catch (e) {
                result = { success: false, detail: `Failed to list documents: ${e}` };
              }
            } else {
              result = { success: false, detail: `User not logged in.` };
            }
          }
          else if (fc.name === 'open_dashboard_tab') {
            const requestedTab = String(fc.args.tab || 'overview').toLowerCase();
            if (requestedTab === 'opportunities' || requestedTab === 'funding' || requestedTab === 'explore') {
              if (onNavigate) onNavigate('funding');
              result = { success: true, detail: `Navigated to Funding Explorer.` };
            } else {
              const validTab = ['overview', 'applications', 'needs', 'tools', 'documents'].includes(requestedTab)
                ? requestedTab
                : 'overview';
              if (onNavigate) onNavigate('dashboard');
              window.dispatchEvent(new CustomEvent('update_dashboard_tab', { detail: { tab: validTab } }));
              result = { success: true, detail: `Navigated to Dashboard and opened the '${validTab}' tab.` };
            }
          }

          functionResponses.push({ functionResponse: { name: fc.name, response: result } });
        }

        // Send tool results back to get final conversational response
        const finalResponse = await withDeadline(
          sessionChat.sendMessage({ message: functionResponses as any }),
          'tool_followup'
        );
        
        setMessages(prev => [...prev, { role: 'model', text: finalResponse.text || "Done!" }]);
      } else {
        setMessages(prev => [...prev, { role: 'model', text: response.text || "How else can I help?" }]);
      }

    } catch (error) {
      const isTimeout = error instanceof Error && error.message.startsWith('AI_REQUEST_TIMEOUT');
      if (isTimeout) {
        setMessages(prev => [
          ...prev,
          {
            role: 'model',
            text: 'That request took too long to respond. Please check your connection and try sending your message again.',
          },
        ]);
      } else {
        handleGeminiError(error);
        setMessages(prev => [...prev, { role: 'model', text: "I'm sorry, I'm having trouble connecting right now. Please try again in a moment." }]);
      }
    } finally {
      setIsTyping(false);
      setIsActing(false);
    }
  };

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-[100] flex flex-col items-end pointer-events-none">
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            role="dialog"
            aria-label="StacFund AI Assistant"
            initial={{ opacity: 0, scale: 0.9, y: 20, rotateX: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20, rotateX: 10 }}
            transition={{ type: "spring", damping: 20, stiffness: 300 }}
            className="mb-6 w-[90vw] sm:w-[420px] h-[500px] sm:h-[580px] bg-white dark:bg-[#0c0d1c]/95 backdrop-blur-2xl rounded-[32px] border border-slate-200 dark:border-white/20 shadow-[0_24px_60px_-12px_rgba(15,23,42,0.22)] dark:shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden pointer-events-auto origin-bottom-right"
            style={{ 
              perspective: '1000px',
            }}
          >
            {/* Premium Header */}
            <div className="p-5 border-b border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-white/5 backdrop-blur-3xl flex justify-between items-center relative overflow-hidden">
              <div className="hidden dark:block absolute inset-0 bg-gradient-to-r from-purple-600/10 via-blue-600/10 to-transparent pointer-events-none" />
              <div className="flex items-center gap-4 relative z-10">
                <div className="relative">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-blue-600 flex items-center justify-center shadow-[0_8px_16px_rgba(139,92,246,0.3)]">
                    <Bot className="text-white" size={24} />
                  </div>
                  <motion.div 
                    animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white dark:border-[#050510] rounded-full" 
                  />
                </div>
                <div>
                  <h3 className="font-black text-base tracking-tight text-slate-950 dark:text-white flex items-center gap-2">
                    StacFund AI <span className="text-xs bg-purple-100 dark:bg-purple-500/20 text-purple-800 dark:text-purple-400 px-2 py-0.5 rounded-full font-bold uppercase tracking-widest border border-purple-200 dark:border-purple-500/30 font-mono">Agent v2.4</span>
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-slate-600 dark:text-gray-400 font-bold uppercase tracking-[0.15em]">
                      {isActing ? 'Synchronizing Data...' : isListening ? 'Processing Voice...' : 'Ready for Commands'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 relative z-10">
                <button
                  type="button"
                  onClick={clearChat}
                  title="Reset conversation"
                  aria-label="Reset conversation"
                  className="p-2.5 hover:bg-slate-200 dark:hover:bg-white/10 rounded-xl text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                >
                  <RotateCcw size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Minimize assistant"
                  aria-label="Minimize StacFund AI assistant"
                  className="p-2.5 hover:bg-slate-200 dark:hover:bg-white/10 rounded-xl text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                >
                  <Minimize2 size={20} />
                </button>
              </div>
            </div>

            {/* Chat Body */}
            <div
              role="log"
              aria-live="polite"
              aria-relevant="additions text"
              aria-label="StacFund AI conversation"
              className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar bg-[#f4f6fa] dark:bg-gradient-to-b dark:from-transparent dark:to-black/20"
            >
              {messages.map((msg, i) => (
                <motion.div 
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  key={i} 
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[88%] p-4 rounded-3xl text-[13px] leading-relaxed relative ${
                    msg.role === 'user' 
                      ? 'bg-gradient-to-br from-purple-600 to-indigo-700 text-white rounded-tr-none shadow-[0_10px_30px_-5px_rgba(139,92,246,0.3)]' 
                      : 'bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-gray-200 rounded-tl-none shadow-sm dark:shadow-none backdrop-blur-md'
                  }`}>
                    {msg.attachment && (
                      <div className={`mb-2.5 p-2 rounded-2xl border overflow-hidden ${msg.role === 'user' ? 'bg-black/25 border-white/20' : 'bg-slate-100 dark:bg-black/40 border-slate-200 dark:border-white/10'}`}>
                        {msg.attachment.isImage && msg.attachment.previewUrl ? (
                          <img 
                            src={msg.attachment.previewUrl} 
                            alt={msg.attachment.name} 
                            className="max-h-36 w-auto rounded-xl object-contain mx-auto mb-1.5"
                          />
                        ) : null}
                        <div className="flex items-center gap-2 text-xs">
                          {msg.attachment.isImage ? (
                            <ImageIcon size={14} className="text-cyan-400 shrink-0" />
                          ) : (
                            <FileText size={14} className="text-rose-400 shrink-0" />
                          )}
                          <span className="font-bold truncate text-xs max-w-[160px]">{msg.attachment.name}</span>
                          <span className={`text-xs font-mono ml-auto ${msg.role === 'user' ? 'text-white/80' : 'text-slate-600 dark:text-gray-400'}`}>
                            {(msg.attachment.size / 1024).toFixed(0)} KB
                          </span>
                        </div>
                      </div>
                    )}
                    {msg.text}
                    {msg.role === 'model' && (
                      <div className="absolute -left-2 top-0 w-2 h-2 text-slate-200 dark:text-white/10">
                        <svg width="8" height="8" viewBox="0 0 8 8"><path d="M8 0 C8 0 0 0 0 8 L0 0 Z" fill="currentColor"/></svg>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
              {(isTyping || isActing) && (
                <div className="flex justify-start" role="status" aria-live="polite">
                  <div className="bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 p-4 rounded-3xl rounded-tl-none flex items-center gap-3 shadow-sm dark:shadow-none backdrop-blur-md">
                    <div className="flex gap-1" aria-hidden="true">
                      <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ duration: 1, repeat: Infinity }} className="w-1.5 h-1.5 rounded-full bg-purple-600 dark:bg-purple-500" />
                      <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ duration: 1, repeat: Infinity, delay: 0.2 }} className="w-1.5 h-1.5 rounded-full bg-indigo-600 dark:bg-indigo-500" />
                      <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ duration: 1, repeat: Infinity, delay: 0.4 }} className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-500" />
                    </div>
                    {isActing ? (
                      <span className="text-xs font-black uppercase text-cyan-800 dark:text-cyan-400 tracking-[0.2em] animate-pulse">Neural Task In-Progress</span>
                    ) : (
                      <span className="sr-only">StacFund AI is typing a reply</span>
                    )}
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-5 border-t border-slate-200 dark:border-white/5 bg-white dark:bg-black/40 backdrop-blur-3xl">
              {/* Attachment Preview Card */}
              {attachment && (
                <div className="mb-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {attachment.isImage && attachment.previewUrl ? (
                      <img src={attachment.previewUrl} alt={attachment.name} className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-white/10 shrink-0" />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-400 flex items-center justify-center shrink-0">
                        <FileText size={18} />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-950 dark:text-white truncate max-w-[200px]">{attachment.name}</p>
                      <p className="text-xs text-slate-600 dark:text-gray-400 font-mono">{(attachment.size / 1024).toFixed(0)} KB • Ready for AI review</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAttachment(null)}
                    aria-label="Remove attachment"
                    className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                    title="Remove attachment"
                  >
                    <X size={15} />
                  </button>
                </div>
              )}

              <input 
                ref={fileInputRef} 
                type="file" 
                accept="image/*,application/pdf" 
                className="hidden" 
                onChange={handleFileSelect} 
              />
              
              <div className="flex items-center gap-2">
                <motion.button 
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Attach image or PDF document"
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all shadow-sm dark:shadow-xl shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
                    attachment 
                      ? 'bg-purple-600 text-white shadow-purple-600/30' 
                      : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-300 dark:border-white/10'
                  }`}
                  title="Attach image or PDF document"
                >
                  <Paperclip size={18} />
                </motion.button>
                <motion.button 
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                  type="button"
                  onClick={toggleListening}
                  aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                  aria-pressed={isListening}
                  title={isListening ? 'Stop voice input' : 'Voice input'}
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all shadow-sm dark:shadow-xl shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
                    isListening 
                      ? 'bg-red-600 dark:bg-red-500 text-white animate-pulse' 
                      : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-300 dark:border-white/10'
                  }`}
                >
                  {isListening ? <MicOff size={18} /> : <Mic size={18} />}
                </motion.button>
                <form onSubmit={handleSendMessage} className="relative flex-1 group min-w-0">
                  <input 
                    type="text"
                    aria-label="Message StacFund AI"
                    placeholder={attachment ? `Ask AI about ${attachment.name}...` : isActing ? "Performing task..." : isListening ? "Listening..." : "How can I assist your business today?"}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-white/[0.03] border border-slate-300 dark:border-white/10 rounded-2xl py-3 pl-4 pr-12 text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all placeholder:text-slate-500 dark:placeholder:text-gray-400"
                  />
                  <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center">
                    <motion.button 
                      whileHover={{ scale: 1.1, x: 2 }}
                      whileTap={{ scale: 0.9 }}
                      type="submit"
                      aria-label="Send message"
                      title="Send message"
                      disabled={(!input.trim() && !attachment) || isTyping || isActing}
                      className="p-2 bg-gradient-to-tr from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-30 disabled:grayscale text-white rounded-xl transition-all shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
                    >
                      <Send size={16} />
                    </motion.button>
                  </div>
                </form>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button 
        type="button"
        aria-label={isOpen ? 'Close StacFund AI Assistant' : 'Open StacFund AI Assistant'}
        aria-expanded={isOpen}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ 
          scale: 1, 
          opacity: 1,
          y: isOpen ? 0 : [0, -8, 0],
        }}
        transition={{ 
          y: { duration: 4, repeat: Infinity, ease: "easeInOut" },
          scale: { type: "spring", damping: 12, stiffness: 200 }
        }}
        whileHover={{ scale: 1.08, rotate: 3, y: -4 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-16 h-16 rounded-[24px] flex items-center justify-center transition-all duration-500 pointer-events-auto relative overflow-visible focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#f4f6fa] dark:focus-visible:ring-offset-[#050510] ${
          isOpen 
            ? 'bg-slate-950 text-white dark:bg-white dark:text-black border border-slate-700 dark:border-white/40' 
            : 'bg-gradient-to-b from-purple-500 via-indigo-600 to-indigo-800 text-white'
        }`}
        style={{
          boxShadow: isOpen 
            ? '0 10px 30px rgba(0,0,0,0.35)' 
            : '0 20px 40px -5px rgba(139,92,246,0.5), inset 0 2px 4px rgba(255,255,255,0.6), inset 0 -4px 8px rgba(0,0,0,0.35), 0 0 0 1px rgba(255,255,255,0.15)'
        }}
      >
        {/* Under-Glow */}
        {!isOpen && (
          <div className="absolute inset-0 rounded-[24px] bg-purple-500/40 blur-xl -z-10 animate-pulse" />
        )}
        
        {isOpen ? <X size={28} strokeWidth={2.5} /> : (
          <div className="relative">
            <Bot size={30} strokeWidth={2.2} style={{ filter: 'drop-shadow(0px 2px 4px rgba(0,0,0,0.2))' }} />
            <motion.div 
              animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-cyan-400 border-2 border-indigo-800 rounded-full shadow-[0_0_10px_#22d3ee]" 
            />
            <Sparkles size={16} className="absolute -bottom-3 -left-3 text-amber-300 animate-pulse drop-shadow-md" />
          </div>
        )}
        
        {/* Hover Shine Effect */}
        {!isOpen && (
          <div className="absolute inset-0 overflow-hidden rounded-[24px] pointer-events-none">
            <motion.div 
              animate={{ left: ['-100%', '200%'] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", repeatDelay: 1 }}
              className="absolute top-0 bottom-0 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-12"
            />
          </div>
        )}
      </motion.button>
    </div>
  );
};

export default AIAssistant;
