import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Search, Globe, Clock, CheckCircle2, Sparkles, X, Calendar, Info, Database, Lock, Target, FileCheck, ShieldCheck, Server, Mic, AlertCircle, Heart } from 'lucide-react';
import { collection, addDoc, getDocs, query, where, doc, getDoc, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../services/firebase';
import { loadOpportunities, getBuiltinOpportunities, getCachedOpportunities } from '../services/opportunitiesStore';
import { FundingType, User, ApplicationStatus, FundingOpportunityDb, UserBusinessProfile } from '../types';
import FundingCard from '../components/FundingCard';
import ApplicationWorkflow from '../components/ApplicationWorkflow';
import { getMatchMeOpportunities, getApplyReadyOpportunities } from '../services/matchingEngine';
import { evaluateEligibility } from '../services/eligibilityEngine';
import { useSpeechRecognition } from '../utils/useSpeechRecognition';
import { useDialogAccessibility } from '../utils/useDialogAccessibility';
import { showToast as emitToast } from '../components/FeedbackProvider';
import { CosmicCardBackdrop } from '../components/ui/CosmicCardBackdrop';

interface FundingExplorerProps {
  user: User | null;
  initialSearchQuery?: string;
  activeOpportunityId?: string | null;
  resumeOpportunityId?: string | null;
  fallbackOpportunity?: FundingOpportunityDb | null;
  onGoToDashboard: () => void;
  onSetActiveOpportunity: (id: string | null) => void;
  onClearResumeOpportunity: () => void;
  onUpgrade: () => void;
  onLogin: () => void;
}

const FundingExplorer: React.FC<FundingExplorerProps> = ({
  user,
  initialSearchQuery = '',
  activeOpportunityId,
  resumeOpportunityId,
  fallbackOpportunity,
  onGoToDashboard,
  onSetActiveOpportunity,
  onClearResumeOpportunity,
  onUpgrade,
  onLogin,
}) => {
  const [mode, setMode] = useState<'DISCOVER' | 'TIMELINE' | 'MATCH_ME' | 'APPLY_READY' | 'SAVED'>('DISCOVER');
  const [searchQueryInput, setSearchQueryInput] = useState(initialSearchQuery);
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [savedOpportunityIds, setSavedOpportunityIds] = useState<string[]>([]);
  const [selectedOpp, setSelectedOpp] = useState<FundingOpportunityDb | null>(null);
  const [workflowOpp, setWorkflowOpp] = useState<FundingOpportunityDb | null>(null);
  const detailDialogRef = useDialogAccessibility<HTMLDivElement>({
    isOpen: Boolean(selectedOpp),
    onClose: () => setSelectedOpp(null),
  });
  
  const [opportunities, setOpportunities] = useState<FundingOpportunityDb[]>(
    () => getCachedOpportunities() ?? getBuiltinOpportunities()
  );
  const [userProfile, setUserProfile] = useState<UserBusinessProfile | null>(null);

  useEffect(() => {
    if (initialSearchQuery !== undefined) {
      setSearchQueryInput(initialSearchQuery);
      setSearchQuery(initialSearchQuery);
    }
  }, [initialSearchQuery]);

  const triggerToast = useCallback((message: string, type: 'success' | 'info' | 'error' = 'info') => {
    emitToast(message, type);
  }, []);

  const {
    isListening,
    isSupported,
    interimText,
    stopListening,
    toggleListening,
  } = useSpeechRecognition({
    onResult: (transcript, isFinal) => {
      setSearchQueryInput(transcript);
      setSearchQuery(transcript);
      if (isFinal) {
        triggerToast(`Voice search: "${transcript}"`, 'info');
      }
    },
    onError: (errorMessage) => {
      triggerToast(errorMessage, 'error');
    },
  });

  const handleClearSearch = useCallback(() => {
    if (isListening) stopListening();
    setSearchQueryInput('');
    setSearchQuery('');
  }, [isListening, stopListening]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchQueryInput);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQueryInput]);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) {
        setSavedOpportunityIds([]);
        setUserProfile(null);
        return;
      }
      try {
        const userDocRef = doc(db, 'users', user.id);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          const data = userDoc.data();
          if (Array.isArray(data.savedOpportunities)) {
            setSavedOpportunityIds(data.savedOpportunities as string[]);
          }
          if (data.profile) {
            const p = data.profile;
            const owner = data.ownerInfo || {};
            const province = (p.province || p.location || '').toString().trim();
            const ageNum = Number(owner.age);
            const age = Number.isFinite(ageNum) && ageNum > 0 ? ageNum : 0;
            const hasCipc =
              p.registered === 'Yes' ||
              Boolean(p.hasCipcRegistration || p.has_cipc_registration || p.registration || p.hasNpoCert || p.npoNumber);
            const hasBank = Boolean(p.hasBankAccount ?? p.has_bank_account ?? true);
            const hasTax = Boolean(p.hasSarsTax ?? p.has_sars_tax ?? p.hasPboStatus ?? Boolean(p.pboNumber));
            const docsReady: string[] = [];
            if (hasCipc) docsReady.push('CIPC');
            if (p.hasNpoCert || p.npoNumber) docsReady.push('NPO_CERTIFICATE');
            if (p.hasConstitution) docsReady.push('CONSTITUTION');
            if (hasTax) docsReady.push('TAX_CLEARANCE');
            if (p.hasIdDocs || p.hasBoardIds) docsReady.push('ID');
            if (hasBank) docsReady.push('BANK_STATEMENT');

            setUserProfile({
              user_id: user.id,
              business_status: hasCipc ? 'REGISTERED' : (p.stage || 'CONCEPT').toString().toUpperCase(),
              entity_type: p.type || p.entity_type || 'PTY_LTD',
              industry: p.sector || p.industry || 'Technology',
              location: province || 'National',
              revenue_band: (p.revenue_band || p.revenue || 'PRE_REVENUE').toString().toUpperCase().replace(/\s+/g, '_'),
              staff_count: Number(p.employees || p.staff_count || 1) || 1,
              has_bank_account: hasBank,
              has_sars_tax: hasTax,
              has_cipc_registration: hasCipc,
              age,
              documents_ready: Array.isArray(p.documents_ready) && p.documents_ready.length
                ? p.documents_ready
                : docsReady.length > 0
                  ? docsReady
                  : ['CIPC', 'TAX_CLEARANCE', 'ID', 'BANK_STATEMENT']
            });
          }
        }
      } catch (e) {
        console.error('Error fetching profile data', e);
      }
    };
    fetchProfile();
  }, [user?.id]);

  const handleToggleSave = useCallback(async (opportunityId: string) => {
    if (!user) {
      triggerToast('Sign in to save funding opportunities to your shortlist.', 'info');
      onLogin();
      return;
    }
    const previousIds = savedOpportunityIds;
    const alreadySaved = previousIds.includes(opportunityId);
    const updated = alreadySaved
      ? previousIds.filter((id) => id !== opportunityId)
      : [...previousIds, opportunityId];

    setSavedOpportunityIds(updated);
    try {
      await setDoc(doc(db, 'users', user.id), { savedOpportunities: updated }, { merge: true });
      if (alreadySaved) {
        emitToast('Removed from saved opportunities.', 'info', {
          action: {
            label: 'Undo',
            onClick: () => {
              setSavedOpportunityIds(previousIds);
              void setDoc(doc(db, 'users', user.id), { savedOpportunities: previousIds }, { merge: true }).catch(() => {
                emitToast('Could not restore saved opportunity.', 'error');
              });
            },
          },
        });
      } else {
        emitToast('Saved to your funding shortlist!', 'success');
      }
    } catch (err) {
      console.error('Failed to save opportunity:', err);
      setSavedOpportunityIds(previousIds);
      triggerToast('Could not update saved shortlist. Please try again.', 'error');
    }
  }, [user, savedOpportunityIds, onLogin, triggerToast]);

  // Initialize Data from Firestore + built-in fallback (admin-published records replace the built-in entries).
  useEffect(() => {
    let cancelled = false;
    const fetchOpportunities = async () => {
      try {
        const ops = await loadOpportunities();
        if (cancelled) return;
        setOpportunities(ops);

        // Also sync active & resume IDs based on the fetched global list
        if (activeOpportunityId) {
          const opp = ops.find(o => o.opportunity_id === activeOpportunityId);
          if (opp) setSelectedOpp(opp);
        }

        if (resumeOpportunityId) {
          let opp = ops.find(o => o.opportunity_id === resumeOpportunityId);
          if (!opp && fallbackOpportunity) {
            opp = {
              opportunity_id: resumeOpportunityId,
              programme_name: fallbackOpportunity.programme_name || 'Unknown Opportunity',
              issuer_name: fallbackOpportunity.issuer_name || 'Unknown Provider',
              issuer_type: 'PRIVATE',
              official_status: false,
              status: 'OPEN',
              funding_type: fallbackOpportunity.funding_type || FundingType.GRANT,
              target_stage: 'Any',
              legal_form_required: [],
              sector_tags: [],
              geo_scope: 'National',
              amount_min: 0,
              amount_max: 0,
              non_cash_support: 'No',
              eligibility_summary: 'Opportunity details are currently unavailable. You can still continue your application.',
              required_documents: [],
              application_url: '',
              source_url: '',
              closing_date: 'Unknown',
              frequency: 'Once-off',
              contact_email: '',
              contact_phone: '',
              last_verified_at: new Date().toISOString(),
              verification_notes: '',
              confidence_score: 50
            } as FundingOpportunityDb;
          }
          if (opp) setWorkflowOpp(opp);
        }
      } catch (error) {
        console.error('Error fetching global opportunities', error);
        // Hard fallback: read the cache (which contains only the built-in list when Firestore is unreachable).
        const fallback = await loadOpportunities().catch(() => []);
        if (!cancelled) setOpportunities(fallback);
      }
    };

    fetchOpportunities();

    // Live-refresh when an admin publishes/rejects from the intake screen.
    const handleInvalidate = () => fetchOpportunities();
    window.addEventListener('stacfund_opportunities_invalidated', handleInvalidate);

    return () => {
      cancelled = true;
      window.removeEventListener('stacfund_opportunities_invalidated', handleInvalidate);
    };
  }, [activeOpportunityId, resumeOpportunityId, fallbackOpportunity]);

  // Compute what to display based on mode
  const displayOpportunities = useMemo((): Array<{
    item: FundingOpportunityDb;
    score?: number;
    hardRules?: ReturnType<typeof evaluateEligibility>;
    reason?: string;
  }> => {
     const q = searchQuery.trim().toLowerCase();
     const filtered = opportunities.filter(item => {
        if (!q) return true;
        const progName = (item.programme_name || '').toLowerCase();
        const eligSumm = (item.eligibility_summary || '').toLowerCase();
        const issuerName = (item.issuer_name || '').toLowerCase();
        const fundingType = (item.funding_type || '').toLowerCase();
        const sectorMatch = (item.sector_tags || []).some(t => t.toLowerCase().includes(q));
        
        return progName.includes(q) || 
               eligSumm.includes(q) || 
               issuerName.includes(q) || 
               fundingType.includes(q) || 
               sectorMatch;
     });

     if (mode === 'SAVED') {
        const savedFiltered = filtered.filter((item) => savedOpportunityIds.includes(item.opportunity_id));
        if (!userProfile) return savedFiltered.map(item => ({ item }));
        return savedFiltered.map(item => {
          const hardRules = evaluateEligibility(userProfile, item);
          return { item, hardRules, reason: undefined as string | undefined };
        });
     } else if (mode === 'DISCOVER' || mode === 'TIMELINE') {
        if (!userProfile) return filtered.map(item => ({ item }));
        return filtered.map(item => {
          const hardRules = evaluateEligibility(userProfile, item);
          return { item, hardRules, reason: undefined as string | undefined };
        });
     } else if (mode === 'MATCH_ME') {
        if (userProfile) {
           return getMatchMeOpportunities(userProfile, filtered);
        } else {
           return filtered.map(item => ({ item }));
        }
     } else if (mode === 'APPLY_READY') {
        if (userProfile) {
           return getApplyReadyOpportunities(userProfile, filtered);
        } else {
           return [];
        }
     }
     return [];
  }, [opportunities, searchQuery, mode, userProfile, savedOpportunityIds]);

  const handleStartApplication = React.useCallback(async (opportunityId: string) => {
    if (!user) {
      emitToast('Sign in or create a free account to start and track your funding application.', 'info');
      onLogin();
      return;
    }
    const opportunity = opportunities.find(o => o.opportunity_id === opportunityId);
    if (!opportunity) return;
    
    // Save draft application
    const appsRef = collection(db, 'users', user.id, 'applications');
    const q = query(appsRef, where("opportunityId", "==", opportunityId));
    
    let querySnapshot;
    try {
      querySnapshot = await getDocs(q);
    } catch (error) {
       handleFirestoreError(error, OperationType.GET, `users/${user.id}/applications`, "We couldn't check your existing applications.");
       return;
    }
    if (!querySnapshot.empty) {
      setWorkflowOpp(opportunity);
      return;
    }

    let logoUrl = opportunity.logo_url || null;
    if (!logoUrl || logoUrl.endsWith('.gif')) {
      try {
        let domain = null;
        if (opportunity.source_url) domain = new URL(opportunity.source_url).hostname;
        else if (opportunity.application_url) domain = new URL(opportunity.application_url).hostname;
        if (domain) logoUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
      } catch (e) {
        // ignore
      }
    }

    try {
      await addDoc(appsRef, {
        opportunityId: opportunity.opportunity_id,
        opportunityTitle: opportunity.programme_name,
        provider: opportunity.issuer_name,
        logoUrl: logoUrl,
        status: ApplicationStatus.DRAFT,
        date: new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }),
        type: opportunity.funding_type
      });
      setWorkflowOpp(opportunity);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${user.id}/applications`, "We couldn't start your application draft.");
    }
  }, [user, opportunities, onLogin]);

  const handleViewDetails = React.useCallback((id: string) => {
    const opp = opportunities.find(o => o.opportunity_id === id);
    if (opp) {
      setSelectedOpp(opp);
      onSetActiveOpportunity(id);
    }
  }, [opportunities, onSetActiveOpportunity]);

  const handleDownloadForm = React.useCallback((_id: string) => {}, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 relative">

      {/* Mode Switcher */}
      <div className="mb-12 glass-panel p-2 rounded-3xl inline-flex flex-wrap gap-2 items-center mx-auto shadow-md dark:shadow-2xl backdrop-blur-md border border-slate-200 dark:border-white/5 relative z-20">
         <button onClick={() => setMode('DISCOVER')} className={`px-6 py-3 rounded-2xl font-black text-sm uppercase tracking-wider flex items-center gap-2 transition-all ${mode === 'DISCOVER' ? 'bg-cyan-600 dark:bg-cyan-500 text-white shadow-lg' : 'text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'}`}>
           <Globe size={18} /> Discover
         </button>
         <button onClick={() => setMode('TIMELINE')} className={`px-6 py-3 rounded-2xl font-black text-sm uppercase tracking-wider flex items-center gap-2 transition-all ${mode === 'TIMELINE' ? 'bg-indigo-600 dark:bg-indigo-500 text-white shadow-lg' : 'text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'}`}>
           <Calendar size={18} /> Timeline
         </button>
         <button onClick={() => { if(!user) onLogin(); else setMode('MATCH_ME'); }} className={`px-6 py-3 rounded-2xl font-black text-sm uppercase tracking-wider flex items-center gap-2 transition-all ${mode === 'MATCH_ME' ? 'bg-purple-600 dark:bg-purple-500 text-white shadow-lg' : 'text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'}`}>
           <Target size={18} /> Match Me
           {!user && <Lock size={12} className="ml-1" />}
         </button>
         <button onClick={() => { if(!user) onLogin(); else setMode('APPLY_READY'); }} className={`px-6 py-3 rounded-2xl font-black text-sm uppercase tracking-wider flex items-center gap-2 transition-all ${mode === 'APPLY_READY' ? 'bg-emerald-600 dark:bg-emerald-500 text-white shadow-lg' : 'text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'}`}>
           <FileCheck size={18} /> Apply Ready
           {!user && <Lock size={12} className="ml-1" />}
         </button>
         <button onClick={() => { if(!user) onLogin(); else setMode('SAVED'); }} className={`px-6 py-3 rounded-2xl font-black text-sm uppercase tracking-wider flex items-center gap-2 transition-all ${mode === 'SAVED' ? 'bg-rose-600 dark:bg-rose-500 text-white shadow-lg' : 'text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'}`}>
           <Heart size={18} fill={mode === 'SAVED' ? 'currentColor' : 'none'} /> Saved
           {user && savedOpportunityIds.length > 0 && (
             <span className={`text-xs px-2 py-0.5 rounded-full ${mode === 'SAVED' ? 'bg-black/25 text-white' : 'bg-slate-200 dark:bg-black/30 text-slate-800 dark:text-gray-200'}`}>{savedOpportunityIds.length}</span>
           )}
           {!user && <Lock size={12} className="ml-1" />}
         </button>
      </div>

      {mode === 'TIMELINE' && (
        <div className="mb-8 p-6 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 rounded-3xl animate-in slide-in-from-top-4 fade-in">
           <h3 className="text-xl font-black text-indigo-700 dark:text-indigo-400 flex items-center gap-2 mb-2">
             <Clock className="animate-pulse" /> Funding Timeline
           </h3>
           <p className="text-sm text-slate-700 dark:text-gray-400">See what's over, what's open right now, and what you should be preparing for in the future. Eliminate deadline stress.</p>
        </div>
      )}

      {mode === 'MATCH_ME' && (
        <div className="mb-8 p-6 bg-violet-50 dark:bg-purple-500/10 border border-violet-200 dark:border-purple-500/20 rounded-3xl animate-in slide-in-from-top-4 fade-in">
           <h3 className="text-xl font-black text-violet-700 dark:text-purple-400 flex items-center gap-2 mb-2">
             <Sparkles className="animate-pulse" /> Precision Matching Engine
           </h3>
           <p className="text-sm text-slate-700 dark:text-gray-400">
             Scoring logic weighs eligibility requirements against your organisation&apos;s registration, documents, stage, and sector (for both SMMEs and NGOs/NPOs). A score above 70% indicates a strong fit.
           </p>
        </div>
      )}

      {mode === 'APPLY_READY' && (
        <div className="mb-8 p-6 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-3xl animate-in slide-in-from-top-4 fade-in">
           <h3 className="text-xl font-black text-emerald-700 dark:text-emerald-400 flex items-center gap-2 mb-2">
             <ShieldCheck /> Application Readiness
           </h3>
           <p className="text-sm text-slate-700 dark:text-gray-400">
             These opportunities are ready for rapid submission via StacFund&apos;s Guided Portal Launchpad once your Vault has your registration (CIPC or NPO) and tax or governance documents.
           </p>
        </div>
      )}

      {/* Hero: Scanner for Discover mode */}
      {mode === 'DISCOVER' && (
      <div className="mb-12">
        <div className="glass-panel p-1 rounded-[2.5rem] relative overflow-hidden group" data-cosmic="off">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 via-purple-500 to-cyan-500"></div>
          <div data-cosmic-scene="custom" className="sf-cosmic-card bg-white dark:bg-[#050510]/80 backdrop-blur-xl rounded-[2.3rem] p-8 md:p-12 relative overflow-hidden">
             <CosmicCardBackdrop variant="saturn-rings" intensity="balanced" scrim="top-left" phase={0} />
             
             <div className="flex flex-col md:flex-row items-center justify-between gap-8 relative z-10">
               <div className="max-w-2xl">
                 <h2 className="text-4xl md:text-5xl font-black mb-4 tracking-tight leading-none text-slate-950 dark:text-white">
                   South Africa's Central <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-700 to-cyan-700 dark:from-purple-400 dark:to-cyan-400">Funding</span> Database
                 </h2>
                 <p className="text-slate-700 dark:text-gray-400 text-lg leading-relaxed mb-6">
                   Instead of scattered searches, we maintain a single, verified database of active South African grants, CSI funds, donor calls, and loans for SMMEs, NGOs, and NPOs.
                 </p>
                 <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-700 dark:text-gray-400">
                   <span className="flex items-center gap-2 bg-slate-100 dark:bg-white/5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/5">
                     <Database size={14} className="text-violet-700 dark:text-purple-400" /> {opportunities.length} Listed
                   </span>
                   <span className="flex items-center gap-2 bg-slate-100 dark:bg-white/5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/5">
                     <Server size={14} className="text-emerald-700 dark:text-emerald-400" /> Centrally Maintained
                   </span>
                 </div>
               </div>
             </div>
          </div>
        </div>
      </div>
      )}

      {/* Search and Filters */}
      <div className="md:sticky md:top-24 z-30 glass-panel p-3 rounded-2xl flex flex-col md:flex-row gap-3 md:gap-4 items-center justify-between shadow-md dark:shadow-xl dark:shadow-black/30 backdrop-blur-md mb-8 border border-slate-200 dark:border-white/10">
        <div className="relative w-full md:w-[28rem] group">
          <Search className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-200 ${isListening ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-gray-400 group-focus-within:text-cyan-700 dark:group-focus-within:text-cyan-400'}`} size={18} />
          
          <input 
            type="text" 
            placeholder={isListening ? "Listening... Speak your grant query..." : "Search grants, CSI funds, NPOs, loans, or click mic..."} 
            value={searchQueryInput}
            onChange={(e) => setSearchQueryInput(e.target.value)}
            className={`w-full bg-white dark:bg-black/40 border rounded-xl py-3 pl-11 pr-24 text-slate-950 dark:text-white placeholder:text-slate-500 dark:placeholder:text-gray-400 focus:outline-none transition-all duration-200 font-medium text-sm ${
              isListening 
                ? 'border-rose-500/70 ring-2 ring-rose-500/30 shadow-lg shadow-rose-500/10' 
                : 'border-slate-300 dark:border-white/10 focus:border-cyan-600 dark:focus:border-cyan-500/60 focus:ring-2 focus:ring-cyan-500/20'
            }`}
          />

          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            {searchQueryInput && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search input"
                title="Clear search"
                className="p-1.5 rounded-lg text-slate-500 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              >
                <X size={15} />
              </button>
            )}

            <button
              type="button"
              id="funding-voice-search-mic-btn"
              onClick={toggleListening}
              aria-label={isListening ? "Stop listening" : "Search grants by speaking"}
              aria-pressed={isListening}
              title={
                !isSupported 
                  ? "Voice search is not supported in this browser" 
                  : isListening 
                  ? "Listening... Click to finish voice search" 
                  : "Search grants by speaking (Voice search)"
              }
              className={`relative p-2 rounded-xl transition-all duration-200 flex items-center justify-center ${
                isListening 
                  ? 'bg-rose-100 dark:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-500/60 shadow-lg shadow-rose-500/30 scale-105' 
                  : isSupported
                  ? 'text-slate-600 dark:text-gray-400 hover:text-cyan-700 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-white/10 active:scale-95'
                  : 'text-slate-400 dark:text-gray-400 cursor-not-allowed opacity-50'
              }`}
            >
              {isListening ? (
                <>
                  <Mic size={18} className="animate-pulse text-rose-600 dark:text-rose-400" />
                  <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500"></span>
                  </span>
                </>
              ) : (
                <Mic size={18} />
              )}
            </button>
          </div>
        </div>

        {/* Live Audio / Search Status and Results Count */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end text-xs">
          {isListening ? (
            <div className="flex items-center gap-2.5 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-300 px-3.5 py-1.5 rounded-xl animate-pulse">
              <span className="flex gap-0.5 items-end h-3">
                <span className="w-1 bg-rose-500 dark:bg-rose-400 rounded-full animate-bounce h-2"></span>
                <span className="w-1 bg-rose-500 dark:bg-rose-400 rounded-full animate-bounce [animation-delay:0.15s] h-3"></span>
                <span className="w-1 bg-rose-500 dark:bg-rose-400 rounded-full animate-bounce [animation-delay:0.3s] h-2"></span>
              </span>
              <span className="font-semibold">
                Listening... {interimText ? `"${interimText}"` : "Say e.g. 'NPO grant' or 'technology grant'"}
              </span>
              <button 
                type="button" 
                onClick={stopListening} 
                className="ml-1 text-rose-800 dark:text-rose-300 hover:text-rose-950 dark:hover:text-white underline font-bold"
              >
                Done
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 text-slate-600 dark:text-gray-400 font-medium">
              {searchQuery ? (
                <span className="flex items-center gap-1.5 text-cyan-800 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/20 px-2.5 py-1 rounded-lg">
                  Filtering for: <strong className="text-slate-950 dark:text-white font-bold max-w-[140px] truncate">"{searchQuery}"</strong>
                  <button 
                    type="button"
                    onClick={handleClearSearch} 
                    aria-label="Clear search filter"
                    className="ml-1 text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white" 
                    title="Clear filter"
                  >
                    <X size={13} />
                  </button>
                </span>
              ) : (
                <span className="hidden sm:inline-flex items-center gap-1.5 text-slate-600 dark:text-gray-400">
                  <Mic size={13} className="text-slate-500 dark:text-gray-400" />
                  Try: <button type="button" onClick={() => { setSearchQueryInput('NPO'); setSearchQuery('NPO'); }} className="text-slate-700 dark:text-gray-400 hover:text-cyan-700 dark:hover:text-cyan-400 underline transition-colors">&quot;NPO&quot;</button>, <button type="button" onClick={() => { setSearchQueryInput('Technology'); setSearchQuery('Technology'); }} className="text-slate-700 dark:text-gray-400 hover:text-cyan-700 dark:hover:text-cyan-400 underline transition-colors">&quot;Technology&quot;</button> or <button type="button" onClick={() => { setSearchQueryInput('Agriculture'); setSearchQuery('Agriculture'); }} className="text-slate-700 dark:text-gray-400 hover:text-cyan-700 dark:hover:text-cyan-400 underline transition-colors">&quot;Agriculture&quot;</button>
                </span>
              )}
              <span className="text-slate-600 dark:text-gray-400 bg-slate-100 dark:bg-white/5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/5 whitespace-nowrap">
                <strong className="text-slate-950 dark:text-white">{displayOpportunities.length}</strong> {displayOpportunities.length === 1 ? 'grant' : 'grants'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {mode === 'TIMELINE' ? (
        <div className="space-y-14">
          {/* UPCOMING */}
          <div>
            <h3 className="text-xl sm:text-2xl font-black mb-5 text-cyan-800 dark:text-cyan-400 flex items-center gap-2"><Clock /> Upcoming / Prepare Now</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8 items-start justify-items-center">
              {displayOpportunities.filter(o => o.item.status === 'UPCOMING').map((res, i) => (
                <FundingCard 
                  key={res.item.opportunity_id}
                  opportunity={res.item} 
                  matchScore={res.score}
                  eligibilityReport={res.hardRules}
                  matchReason={res.reason}
                  isSaved={savedOpportunityIds.includes(res.item.opportunity_id)}
                  onToggleSave={handleToggleSave}
                  onViewDetails={handleViewDetails}
                  onStartApplication={handleStartApplication}
                  onDownloadForm={handleDownloadForm}
                  index={i}
                />
              ))}
              {displayOpportunities.filter(o => o.item.status === 'UPCOMING').length === 0 && (
                <p className="sm:col-span-2 lg:col-span-3 w-full text-slate-600 dark:text-gray-400 italic p-4 bg-white dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/5">No upcoming opportunities scheduled right now.</p>
              )}
            </div>
          </div>
          {/* OPEN */}
          <div>
            <h3 className="text-xl sm:text-2xl font-black mb-5 text-emerald-700 dark:text-emerald-400 flex items-center gap-2"><Calendar /> Currently Open</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8 items-start justify-items-center">
              {displayOpportunities.filter(o => o.item.status === 'OPEN').map((res, i) => (
                <FundingCard 
                  key={res.item.opportunity_id}
                  opportunity={res.item} 
                  matchScore={res.score}
                  eligibilityReport={res.hardRules}
                  matchReason={res.reason}
                  isSaved={savedOpportunityIds.includes(res.item.opportunity_id)}
                  onToggleSave={handleToggleSave}
                  onViewDetails={handleViewDetails}
                  onStartApplication={handleStartApplication}
                  onDownloadForm={handleDownloadForm}
                  index={i}
                />
              ))}
              {displayOpportunities.filter(o => o.item.status === 'OPEN').length === 0 && (
                <p className="sm:col-span-2 lg:col-span-3 w-full text-slate-600 dark:text-gray-400 italic p-4 bg-white dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/5">No open opportunities at this moment.</p>
              )}
            </div>
          </div>
          {/* CLOSED */}
          <div>
            <h3 className="text-xl sm:text-2xl font-black mb-5 text-slate-600 dark:text-gray-400 flex items-center gap-2"><Lock /> Past Opportunities</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8 items-start justify-items-center opacity-75">
              {displayOpportunities.filter(o => o.item.status === 'CLOSED').map((res, i) => (
                <FundingCard 
                  key={res.item.opportunity_id}
                  opportunity={res.item} 
                  matchScore={res.score}
                  eligibilityReport={res.hardRules}
                  matchReason={res.reason}
                  isSaved={savedOpportunityIds.includes(res.item.opportunity_id)}
                  onToggleSave={handleToggleSave}
                  onViewDetails={handleViewDetails}
                  onStartApplication={handleStartApplication}
                  onDownloadForm={handleDownloadForm}
                  index={i}
                />
              ))}
              {displayOpportunities.filter(o => o.item.status === 'CLOSED').length === 0 && (
                <p className="sm:col-span-2 lg:col-span-3 w-full text-slate-600 dark:text-gray-400 italic p-4 bg-white dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/5">No past opportunities visible.</p>
              )}
            </div>
          </div>
        </div>
      ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8 items-start justify-items-center">
        {displayOpportunities.length > 0 ? (
          displayOpportunities.map((res, i) => (
            <FundingCard 
              key={res.item.opportunity_id}
              opportunity={res.item} 
              matchScore={res.score}
              eligibilityReport={res.hardRules}
              matchReason={res.reason}
              isSaved={savedOpportunityIds.includes(res.item.opportunity_id)}
              onToggleSave={handleToggleSave}
              onViewDetails={handleViewDetails}
              onStartApplication={handleStartApplication}
              onDownloadForm={handleDownloadForm}
              index={i}
            />
          ))
        ) : mode === 'SAVED' ? (
          <div data-cosmic-scene="custom" className="sm:col-span-2 lg:col-span-3 w-full glass-panel p-14 sm:p-20 text-center rounded-3xl flex flex-col items-center gap-3">
             <CosmicCardBackdrop variant="eclipse-calm" intensity="serene" scrim="center" phase={1} />
             <Heart size={36} className="text-rose-500 dark:text-rose-400/70" />
             <h4 className="text-xl font-bold text-slate-950 dark:text-white">
               {searchQuery ? 'No saved opportunities match your search' : 'No saved opportunities yet'}
             </h4>
             <p className="text-slate-600 dark:text-gray-400 max-w-md text-sm">
               {searchQuery
                 ? `None of your shortlisted opportunities match "${searchQuery}". Try clearing your filter.`
                 : 'Tap the heart icon on any funding card to shortlist opportunities you want to track and apply for later.'}
             </p>
             <button
               type="button"
               onClick={() => (searchQuery ? handleClearSearch() : setMode('DISCOVER'))}
               className="mt-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black uppercase tracking-wider transition-colors"
             >
               {searchQuery ? 'Clear Search' : 'Explore Funding Directory'}
             </button>
          </div>
        ) : mode === 'APPLY_READY' && !userProfile ? (
          <div data-cosmic-scene="custom" className="sm:col-span-2 lg:col-span-3 w-full glass-panel p-14 sm:p-20 text-center rounded-3xl flex flex-col items-center gap-3">
             <CosmicCardBackdrop variant="aurora-veil" intensity="serene" scrim="center" phase={2} />
             <ShieldCheck size={36} className="text-emerald-600 dark:text-emerald-400/70" />
             <h4 className="text-xl font-bold text-slate-950 dark:text-white">Complete your profile for Apply Ready matches</h4>
             <p className="text-slate-600 dark:text-gray-400 max-w-md text-sm">
               Add your entity type, registration, and sector in your organisation profile so we can highlight opportunities you are ready to submit today.
             </p>
          </div>
        ) : (
          <div data-cosmic-scene="custom" className="sm:col-span-2 lg:col-span-3 w-full glass-panel p-14 sm:p-20 text-center rounded-3xl">
             <CosmicCardBackdrop variant="comet-hush" intensity="serene" scrim="center" phase={3} />
             <h4 className="text-xl font-bold mb-2 text-slate-950 dark:text-white">No results found</h4>
             <p className="text-slate-600 dark:text-gray-400">We couldn&apos;t find matches for this query or profile setup.</p>
          </div>
        )}
      </div>
      )}

      {/* Detail Modal */}
      {selectedOpp && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/60 dark:bg-black/80 backdrop-blur-md" onClick={() => setSelectedOpp(null)}></div>
          <div
            ref={detailDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="opp-detail-modal-title"
            tabIndex={-1}
            data-cosmic-scene="custom"
            className="sf-cosmic-card relative w-full max-w-2xl bg-white dark:bg-[#0a0a1a] border border-slate-200 dark:border-white/10 rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto focus:outline-none"
          >
            <CosmicCardBackdrop variant="orbital-horizon" intensity="subtle" scrim="top" phase={2} />
            <button 
              type="button"
              onClick={() => setSelectedOpp(null)}
              aria-label="Close opportunity details"
              className="absolute top-6 right-6 p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 text-slate-600 dark:text-gray-400 hover:text-slate-950 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
            >
              <X size={24} />
            </button>

            <div className="relative z-10 mb-8 pt-4">
               <h2 id="opp-detail-modal-title" className="text-3xl font-black mb-2 text-slate-950 dark:text-white">{selectedOpp.programme_name}</h2>
               <p className="text-slate-600 dark:text-gray-400 text-lg">{selectedOpp.issuer_name}</p>
            </div>

            <div className="space-y-6">
               <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/5 p-6 rounded-2xl">
                 <h4 className="text-sm font-bold text-slate-600 dark:text-gray-400 mb-2 uppercase">Eligibility</h4>
                 <p className="text-slate-800 dark:text-gray-300">{selectedOpp.eligibility_summary}</p>
               </div>
               
               {selectedOpp.amount_min != null && selectedOpp.amount_max != null && (
                 <div className="bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/5 p-6 rounded-2xl">
                   <h4 className="text-sm font-bold text-slate-600 dark:text-gray-400 mb-2 uppercase">Amount</h4>
                   <p className="text-2xl font-black text-slate-950 dark:text-white">R{selectedOpp.amount_min.toLocaleString()} - R{selectedOpp.amount_max.toLocaleString()}</p>
                 </div>
               )}
            </div>

            <div className="mt-8 flex gap-4">
              <button 
                onClick={() => {
                  handleStartApplication(selectedOpp.opportunity_id);
                  setSelectedOpp(null);
                }}
                className="flex-1 bg-cyan-600 hover:bg-cyan-700 dark:bg-cyan-500 dark:hover:bg-cyan-400 text-white font-black py-4 rounded-xl flex justify-center transition-colors"
              >
                Start Application Process
              </button>
            </div>
          </div>
        </div>
      )}

      {workflowOpp && user && (
        <ApplicationWorkflow
          opportunity={workflowOpp}
          user={user}
          onUpgrade={onUpgrade}
          onClose={() => {
             setWorkflowOpp(null);
             onClearResumeOpportunity();
          }}
          onComplete={() => {
             setWorkflowOpp(null);
             onClearResumeOpportunity();
             triggerToast("Application submitted!", "success");
             onGoToDashboard();
          }}
        />
      )}
    </div>
  );
};

export default FundingExplorer;
