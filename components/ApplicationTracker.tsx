import React, { useState, useEffect, useMemo } from 'react';
import { X, CheckCircle2, Clock, CalendarDays, Rocket, Info, Activity } from 'lucide-react';
import { ApplicationStatus, Application } from '../types';
import { useDialogAccessibility } from '../utils/useDialogAccessibility';

const TrackerLogo = ({ app }: { app: Application }) => {
  const [fallbackStage, setFallbackStage] = useState(0);

  const domain = useMemo(() => {
    try {
      if (app.logoUrl && app.logoUrl.includes('google.com/s2/favicons?domain=')) {
        return app.logoUrl.split('domain=')[1].split('&')[0];
      }
      if (app.logoUrl && app.logoUrl.includes('clearbit.com/')) {
        return app.logoUrl.split('clearbit.com/')[1].split('?')[0];
      }
      return null;
    } catch {
      return null;
    }
  }, [app.logoUrl]);

  const currentUrl = useMemo(() => {
    if (fallbackStage === 0 && app.logoUrl) {
      return app.logoUrl;
    }
    if (fallbackStage <= 1 && domain) {
      return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
    }
    return null;
  }, [app.logoUrl, domain, fallbackStage]);

  if (currentUrl) {
    return (
      <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-[#111] overflow-hidden flex items-center justify-center text-xl border border-slate-200 dark:border-white/10 shrink-0">
        <img 
          src={currentUrl} 
          alt={app.provider} 
          className="w-full h-full object-contain p-1.5 bg-white" 
          onError={() => setFallbackStage(prev => prev + 1)}
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  return (
    <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-[#111] overflow-hidden flex items-center justify-center text-xl border border-slate-200 dark:border-white/10 shrink-0">
      {app.type === 'GRANT' ? '💰' : 
       app.type === 'EQUITY' ? '📈' : 
       app.type === 'LOAN' ? '🏦' : '🏆'}
    </div>
  );
};

interface ApplicationTrackerProps {
  application: Application;
  onClose: () => void;
}

export const ApplicationTracker: React.FC<ApplicationTrackerProps> = ({ application, onClose }) => {
  const [animatedProgress, setAnimatedProgress] = useState(0);
  const dialogRef = useDialogAccessibility<HTMLDivElement>({ isOpen: true, onClose });

  // Determine stage based on status
  let currentStageIndex = 0;
  
  if (application.status === ApplicationStatus.DRAFT) {
    currentStageIndex = 0; // Not submitted
  } else if (application.status === ApplicationStatus.SUBMITTED) {
    currentStageIndex = 1;
  } else if (application.status === ApplicationStatus.UNDER_REVIEW) {
    currentStageIndex = 2;
  } else if (application.status === ApplicationStatus.APPROVED) {
    currentStageIndex = 4;
  } else if (application.status === ApplicationStatus.REJECTED) {
    currentStageIndex = -1; // Special case
  }

  // Calculate dates based on submission date
  const submitDateStr = application.date;
  const submitDate = new Date(submitDateStr);
  const isValidDate = !isNaN(submitDate.getTime());
  
  // Use today if date parsing fails (fallback)
  const baseDate = isValidDate ? submitDate : new Date();

  const isDirect = application.submissionMethod === 'DIRECT_API';
  
  // Timelines (Direct vs Manual)
  // Direct: Response 1-2 weeks, Funding 2-3 weeks post-approval
  // Manual: Response 3-4 weeks, Funding 4-6 weeks post-approval
  
  const initialReviewDate = new Date(baseDate);
  initialReviewDate.setDate(baseDate.getDate() + (isDirect ? 7 : 14));
  
  const decisionDate = new Date(baseDate);
  decisionDate.setDate(baseDate.getDate() + (isDirect ? 21 : 35));
  
  const payoutDate = new Date(decisionDate);
  payoutDate.setDate(decisionDate.getDate() + (isDirect ? 14 : 30));

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const steps = [
    {
      title: "Application Received",
      description: "Logged as submitted to the funding institution.",
      date: `Submitted ${formatDate(baseDate)}`,
      icon: CheckCircle2,
      active: currentStageIndex >= 1,
      current: currentStageIndex === 1
    },
    {
      title: "Initial Processing",
      description: "Typical window for document verification and compliance checks.",
      date: `Typical est. ${formatDate(initialReviewDate)}`,
      icon: Activity,
      active: currentStageIndex >= 2,
      current: currentStageIndex === 2
    },
    {
      title: "Board Decision",
      description: "Typical window for committee review and outcome notification.",
      date: `Typical est. ${formatDate(decisionDate)}`,
      icon: Clock,
      active: currentStageIndex >= 3,
      current: currentStageIndex === 3
    },
    {
      title: "Funding Disbursement",
      description: "Typical window if approved — actual timing depends on the funder.",
      date: `Typical est. ${formatDate(payoutDate)}`,
      icon: Rocket,
      active: currentStageIndex >= 4,
      current: currentStageIndex === 4
    }
  ];

  if (application.status === ApplicationStatus.REJECTED) {
    // Modify timeline for rejected state
    steps[2].title = "Decision Rendered";
    steps[2].description = "Application was not successful at this time.";
    steps[2].active = true;
    steps[2].current = true;
    steps[3].active = false;
    currentStageIndex = 2; // stop at decision
  }

  useEffect(() => {
    // Animate progress bar fill
    const targetProgress = (Math.max(0, currentStageIndex) / (steps.length - 1)) * 100;
    setTimeout(() => {
      setAnimatedProgress(targetProgress);
    }, 100);
  }, [currentStageIndex]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-black/80 backdrop-blur-xl animate-in fade-in duration-300"
      onClick={onClose}
    >
      <div 
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="application-tracker-title"
        tabIndex={-1}
        className="bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-white/10 w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300 flex flex-col max-h-[90vh] focus:outline-none"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-white/[0.02]">
          <div className="flex items-center gap-4">
            <TrackerLogo app={application} />
            <div>
              <h2 id="application-tracker-title" className="text-xl font-bold text-slate-950 dark:text-white">{application.opportunityTitle}</h2>
              <p className="text-sm text-slate-600 dark:text-gray-400 font-medium">{application.provider}</p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose}
            aria-label="Close application tracker"
            className="p-3 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-white rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-8 overflow-y-auto custom-scrollbar">
          
          <div className="mb-10 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/25 text-amber-800 dark:text-amber-300 text-xs font-bold uppercase tracking-wider mb-3">
              <Info size={12} /> Typical estimate — not a funder commitment
            </div>
            <h3 className="text-3xl font-black text-slate-950 dark:text-white mb-3">Application Tracker</h3>
            <p className="text-slate-600 dark:text-gray-400 text-sm max-w-md mx-auto leading-relaxed">
              Indicative milestones based on typical South African processing times, not confirmed dates from {application.provider}.
            </p>
          </div>

          {/* Timeline visualization */}
          <div className="relative mb-12">
            {/* The line */}
            <div className="absolute top-0 bottom-0 left-[23px] w-0.5 bg-slate-200 dark:bg-white/10 z-0"></div>
            {/* Animated filled line */}
            <div 
              className="absolute top-0 left-[23px] w-0.5 bg-purple-600 dark:bg-purple-500 z-0 transition-all duration-1000 ease-in-out"
              style={{ height: `${animatedProgress}%` }}
            ></div>

            <div className="space-y-12 relative z-10">
              {steps.map((step, index) => {
                const Icon = step.icon;
                
                return (
                  <div key={index} className={`flex gap-6 ${!step.active && !step.current ? 'opacity-50 dark:opacity-40' : ''}`}>
                    <div className="flex flex-col items-center">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center border-4 border-white dark:border-[#0a0a0a] transition-all duration-500 ${
                        step.current 
                          ? 'bg-purple-600 dark:bg-purple-500 text-white shadow-[0_0_20px_rgba(168,85,247,0.4)] scale-110' 
                          : step.active 
                            ? 'bg-slate-950 dark:bg-white text-white dark:text-black' 
                            : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-gray-400'
                      }`}>
                        <Icon size={20} strokeWidth={step.current || step.active ? 3 : 2} />
                      </div>
                    </div>
                    
                    <div className="pt-2 flex-1">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                        <h4 className={`text-lg font-bold ${step.current ? 'text-violet-700 dark:text-purple-400' : step.active ? 'text-slate-950 dark:text-white' : 'text-slate-600 dark:text-gray-400'}`}>
                          {step.title}
                        </h4>
                        <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-slate-700 dark:text-gray-400 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-transparent px-2.5 py-1 rounded-md w-fit">
                          <CalendarDays size={12} />
                          {step.date}
                        </div>
                      </div>
                      <p className={`text-sm leading-relaxed ${step.current ? 'text-slate-800 dark:text-gray-300' : 'text-slate-600 dark:text-gray-400'}`}>
                        {step.description}
                      </p>
                      
                      {step.current && index === 1 && (
                        <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 animate-in fade-in slide-in-from-top-2">
                          <div className="flex items-center gap-2 mb-1">
                            <div className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400 animate-pulse"></div>
                            <span className="text-xs font-bold text-slate-800 dark:text-gray-300 uppercase tracking-widest">Awaiting Update</span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-gray-400 line-clamp-2">
                            The institution&apos;s compliance team is reviewing the digital pack. We will notify you via email standardly when status transitions.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-500/5 border border-amber-300 dark:border-amber-500/20 flex items-start gap-4">
            <Info className="text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" size={20} />
            <p className="text-xs text-slate-700 dark:text-gray-300 leading-relaxed">
              <strong className="text-amber-900 dark:text-amber-300">Typical estimate — not a funder commitment.</strong> Dates shown above are rough averages calculated from your submission date. Actual review and payout timelines are set solely by {application.provider}; always rely on official correspondence from the funder.
            </p>
          </div>

        </div>
        
        <div className="p-6 border-t border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-white/[0.02]">
          <button 
            onClick={onClose}
            className="w-full relative inline-flex items-center justify-center overflow-hidden rounded-xl bg-slate-950 dark:bg-white px-8 py-4 font-black text-white dark:text-black transition-all hover:scale-[1.02] active:scale-[0.98] shadow-md dark:shadow-[0_0_30px_rgba(255,255,255,0.1)]"
          >
            Close Tracker
          </button>
        </div>
      </div>
    </div>
  );
};
