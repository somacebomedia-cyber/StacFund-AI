import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useInView, useReducedMotion } from 'motion/react';
import { ArrowRight, Search, Banknote, Clock, Zap, FolderUp, Radar, Rocket, ShieldCheck, FileText, Target, MessageSquare, Presentation, Brush, Megaphone, CheckCircle2, Lock, Plus, Image as ImageIcon, ThumbsUp, Send } from 'lucide-react';
import astronautBackground from '../src/assets/images/astronaut_background_png_1779097044670.png';

import { Check, Crown } from 'lucide-react';
import { PRICING_PLANS } from '../utils/pricing';

interface LandingProps {
  onGetStarted: () => void;
  onLogin: () => void;
  onSearchFunding: (initialQuery?: string) => void;
}

// ─── Custom Logo ──────────────────────────────────────────────────────
// PERF FIX: added loading="lazy" + decoding="async". The logo is mounted 2× (nav + footer)
// and was being fetched eagerly on initial paint. Also added a fetchpriority="high" hint
// for the first mount (nav) so it doesn't compete with the marquee images.
const StacFundLogo = ({ size = 40, priority = false }: { size?: number, priority?: boolean }) => (
  <img 
    src="https://plain-apac-prod-public.komododecks.com/202605/18/MVQzOoGi4sCDyhKzfhaM/image.png" 
    alt="StacFund Logo" 
    referrerPolicy="no-referrer"
    loading={priority ? "eager" : "lazy"}
    decoding="async"
    fetchPriority={priority ? "high" : "low"}
    style={{ width: size, height: size, objectFit: 'contain' }}
  />
);

// ─── Background ───────────────────────────────────────────────────────────────
const CleanBackground = () => {
  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      <div 
        className="absolute inset-0 bg-center bg-cover bg-no-repeat"
        style={{ backgroundImage: `linear-gradient(rgba(5, 5, 10, 0.75), rgba(5, 5, 10, 0.75)), url(${astronautBackground})` }}
      />
    </div>
  );
};

// ─── Custom 3D CSS iPhone Mockup ──────────────────────────────────────────────
const FeatureScreenshot = ({
  i,
  onAction,
}: {
  i: number;
  onAction?: () => void;
}) => {
  switch(i) {
    case 0: // Vault
      return (
        <div className="h-full flex flex-col pt-4">
          <div className="flex justify-between items-center mb-6">
            <h4 className="font-bold text-lg">Secure Vault</h4>
            <ShieldCheck size={20} className="text-emerald-400" />
          </div>
          <div className="flex-1 space-y-4">
            {[1, 2, 3].map(n => (
              <div key={n} className="bg-white/10 p-3 rounded-xl flex items-center gap-3">
                <div className="p-2 bg-emerald-500/20 rounded-lg"><Lock size={16} className="text-emerald-400" /></div>
                <div className="flex-1">
                  <div className="h-2 w-20 bg-white/40 rounded mb-1" />
                  <div className="h-1.5 w-12 bg-white/20 rounded" />
                </div>
                <CheckCircle2 size={16} className="text-emerald-500" />
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={onAction}
            className="mt-auto w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 font-bold text-sm tracking-wide transition-colors"
          >
            Upload Document
          </button>
        </div>
      );
    case 1: // Match
      return (
         <div className="h-full flex flex-col justify-center items-center">
            <div className="relative w-40 h-40 flex items-center justify-center">
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 4, repeat: Infinity, ease: 'linear' }} className="absolute inset-0 rounded-full border-2 border-dashed border-blue-500/50" />
              <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 2, repeat: Infinity }} className="absolute w-24 h-24 rounded-full bg-blue-500/20" />
              <div className="text-center relative z-10">
                <p className="text-3xl font-black text-blue-400">98%</p>
                <p className="text-xs font-bold text-white/50 uppercase mt-1">Match</p>
              </div>
            </div>
            <div className="mt-8 w-full bg-white/10 p-4 rounded-2xl">
              <h5 className="font-bold text-sm mb-1">NYDA Youth Fund</h5>
              <p className="text-xs text-white/50 mb-3">R250,000 Available</p>
              <button
                type="button"
                onClick={onAction}
                className="w-full py-2 bg-blue-500 hover:bg-blue-400 rounded-lg text-xs font-bold transition-colors"
              >
                Review Terms
              </button>
            </div>
         </div>
      );
    case 2: // Motivations
      return (
        <div className="h-full flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <Rocket size={18} className="text-purple-400" />
            <h4 className="font-bold">Cover Letter</h4>
          </div>
          <div className="flex-1 bg-white/5 border border-white/10 rounded-xl p-4 relative overflow-hidden">
             <motion.div 
                initial={{ scaleY: 0.05 }}
                animate={{ scaleY: [0.05, 1, 0.05] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformOrigin: 'top', height: '100%' }}
                className="absolute top-0 left-0 w-1 bg-purple-500"
             />
             <div className="space-y-3">
               <div className="h-2 w-full bg-white/20 rounded" />
               <div className="h-2 w-11/12 bg-white/20 rounded" />
               <div className="h-2 w-full bg-white/20 rounded" />
               <div className="h-2 w-3/4 bg-white/20 rounded" />
               <div className="h-2 w-full bg-purple-400/50 rounded" />
               <div className="h-2 w-5/6 bg-purple-400/50 rounded" />
             </div>
          </div>
        </div>
      );
    case 3: // Auto Fill
      return (
        <div className="h-full flex flex-col justify-center">
          <div className="text-center mb-6">
            <Target size={32} className="text-pink-400 mx-auto mb-2" />
            <h4 className="font-bold">Auto-Filling Form</h4>
          </div>
          <div className="space-y-3">
            {[1, 2, 3, 4].map((n, idx) => (
              <div key={n} className="flex flex-col gap-1">
                <div className="h-2 w-16 bg-white/30 rounded" />
                <div className="h-8 bg-white/10 border border-pink-500/30 rounded-lg flex items-center px-3 justify-between">
                  <div className="h-1.5 w-24 bg-pink-400/60 rounded" />
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: idx * 0.2 }}>
                    <CheckCircle2 size={14} className="text-pink-400" />
                  </motion.div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    case 4: // AI Advisor
      return (
        <div className="h-full flex flex-col justify-end">
           <div className="flex-1 flex flex-col gap-4 py-4 overflow-hidden">
             <div className="self-end bg-cyan-500 p-3 rounded-2xl rounded-tr-sm max-w-[80%]">
               <div className="h-1.5 w-24 bg-white/80 rounded mb-1" />
               <div className="h-1.5 w-16 bg-white/80 rounded" />
             </div>
             <div className="self-start bg-white/10 p-3 rounded-2xl rounded-tl-sm max-w-[80%]">
               <div className="h-1.5 w-32 bg-cyan-400/60 rounded mb-1.5" />
               <div className="h-1.5 w-24 bg-cyan-400/60 rounded mb-1.5" />
               <div className="h-1.5 w-20 bg-cyan-400/60 rounded" />
             </div>
             <div className="self-end bg-cyan-500 p-3 rounded-2xl rounded-tr-sm max-w-[80%]">
               <div className="h-1.5 w-12 bg-white/80 rounded" />
             </div>
           </div>
           <div className="h-12 border border-white/20 rounded-full flex items-center px-4 justify-between mt-2">
             <div className="h-2 w-24 bg-white/20 rounded" />
             <Send size={16} className="text-cyan-400" />
           </div>
        </div>
      );
    case 5: // Pitch
      return (
        <div className="h-full flex flex-col">
          <h4 className="font-bold text-center mb-4">Deck Preview</h4>
          <div className="flex-1 bg-white/5 border border-indigo-500/30 rounded-xl overflow-hidden flex flex-col">
            <div className="h-1/2 bg-indigo-500/20 flex items-center justify-center p-4">
               <div className="w-full h-full border border-indigo-400/50 rounded flex items-center justify-center"><Presentation size={24} className="text-indigo-400" /></div>
            </div>
            <div className="p-4 flex-1">
              <div className="h-2 w-20 bg-indigo-400 rounded mb-3" />
              <div className="h-1 w-full bg-white/30 rounded mb-1.5" />
              <div className="h-1 w-5/6 bg-white/30 rounded mb-1.5" />
              <div className="h-1 w-4/6 bg-white/30 rounded" />
            </div>
          </div>
          <div className="flex gap-2 mt-4 justify-center">
            {[1,2,3,4].map((n) => (
              <div key={n} className={"w-1.5 h-1.5 rounded-full " + (n === 1 ? "bg-indigo-400" : "bg-white/20")} />
            ))}
          </div>
        </div>
      );
    case 6: // Brand
      return (
        <div className="h-full flex flex-col">
           <h4 className="font-bold text-center mb-6">Generated Assets</h4>
           <div className="pr-2 grid grid-cols-2 gap-3 mb-4">
              <div className="aspect-square rounded-xl bg-orange-500 flex items-center justify-center"><Brush size={24} /></div>
              <div className="aspect-square rounded-xl bg-white/10 flex items-center justify-center font-black text-xl italic text-orange-400">Abc</div>
           </div>
           <div className="flex gap-2 mb-4">
             {['#f97316', '#c2410c', '#ffffff', '#000000'].map(val => (
               <div key={val} className="w-8 h-8 rounded-full border-2 border-white/10 shadow-lg" style={{ backgroundColor: val }} />
             ))}
           </div>
           <button
             type="button"
             onClick={onAction}
             className="w-full py-2.5 rounded-lg bg-orange-500 hover:bg-orange-400 font-bold text-xs mt-auto transition-colors"
           >
             Download Kit
           </button>
        </div>
      );
    case 7: // Ad
      return (
        <div className="h-full">
           <div className="bg-white text-black rounded-xl overflow-hidden shadow-xl shrink-0">
             <div className="p-3 flex items-center gap-2">
               <div className="w-6 h-6 rounded-full bg-red-500" />
               <div className="font-bold text-[10px]">Sponsored</div>
             </div>
             <div className="aspect-video bg-red-100 flex items-center justify-center">
               <ImageIcon size={32} className="text-red-400" />
             </div>
             <div className="p-3">
               <div className="h-1.5 w-full bg-gray-200 rounded mb-1" />
               <div className="h-1.5 w-2/3 bg-gray-200 rounded mb-3" />
               <div className="flex justify-between items-center">
                 <div className="flex gap-1 text-gray-500"><ThumbsUp size={12} /><span className="text-[9px] font-bold">12k</span></div>
                 <div className="bg-red-500 text-white text-[9px] font-bold px-2 py-1 rounded">Sign Up</div>
               </div>
             </div>
           </div>
           <div className="mt-4 bg-white/10 rounded-xl p-3 flex justify-between items-center">
             <div>
               <div className="text-[10px] text-white/50">Est. Conversions</div>
               <div className="font-bold text-red-400">4.5% - 6.0%</div>
             </div>
             <Rocket size={16} className="text-red-500" />
           </div>
        </div>
      );
    default: return null;
  }
}

const IPhone17Model = ({ i, colorHex, frameHex, animated = true, onAction }: { i: number, colorHex: string, frameHex: string, animated?: boolean, onAction?: () => void }) => {
  // PERF FIX: Previously zDepth=6 meant 6 layered divs per phone × 8 phones = 48 layered elements
  // continuously animating transforms with preserve-3d, each with a large-blur box-shadow.
  // That's 96 large-blur shadows on screen at all times, even for off-screen phones.
  // Now zDepth=2 (front + back only) → 16 layered elements total, 16 shadows. ~75% reduction.
  // The visual depth effect is preserved by using a single 8px-thick "edge" div with a
  // linear-gradient instead of stacking 6 transparent layers.
  const zDepth = 2;

  return (
        <motion.div 
            animate={animated ? { y: [0, -15, 0] } : { y: 0 }}
            transition={{ y: { duration: 4, repeat: Infinity, ease: 'easeInOut' } }} // Floating
            style={{ width: '100%', height: '100%', transformStyle: 'preserve-3d', willChange: 'transform' }}
        >
            {/* Single "edge" div that fakes the 6-layer 3D depth with a linear gradient.
                This replaces 5 of the 6 stacked divs and eliminates 80% of the box-shadow cost. */}
            <div
              className="absolute inset-0 rounded-[3.5rem] pointer-events-none"
              style={{
                transform: `translateZ(-${zDepth}px)`,
                background: `linear-gradient(135deg, ${frameHex}, ${colorHex})`,
                boxShadow: `0 20px 60px -10px ${colorHex}80, 0 50px 100px -20px rgba(0,0,0,0.5)`,
                border: '1px solid rgba(255,255,255,0.05)'
              }}
            />
            
            {/* Front Screen Plate */}
            <div 
              className="absolute inset-0 rounded-[3.5rem] border-[8px] overflow-hidden bg-[#0A0A10] flex flex-col pointer-events-auto shadow-inner"
              style={{ 
                transform: "translateZ(0px)",
                borderColor: frameHex,
              }}
            >
               {/* Internal Bezel + Screen Glow */}
               <div className="absolute inset-0 z-0 opacity-20 pointer-events-none" style={{ background: "radial-gradient(circle at 50% 0%, " + colorHex + ", transparent 70%)" }} />
               <div className="absolute inset-0 ring-1 ring-white/10 rounded-[2.8rem] z-[100] pointer-events-none" />
               
               {/* Dynamic Island */}
               <div className="absolute top-3 left-1/2 -translate-x-1/2 w-[100px] h-7 bg-black rounded-full z-50 flex items-center justify-between px-2 shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                 <div className="w-4 h-4 rounded-full bg-[#050510] border border-white/5 relative overflow-hidden flex items-center justify-center">
                   <div className="w-1.5 h-1.5 rounded-full bg-blue-900/40" />
                 </div>
                 <div className="w-1.5 h-1.5 rounded-full bg-emerald-500/80 mr-1 shadow-[0_0_8px_#10b981]" />
               </div>

               {/* Live Component UI */}
               <div className="relative z-10 w-full h-full pt-14 pb-8 px-5">
                  <FeatureScreenshot i={i} onAction={onAction} />
               </div>
               
               {/* Home Indicator */}
               <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-1/3 h-1 bg-white/30 rounded-full z-50 pointer-events-none"/>
            </div>

            {/* Back Camera Bump */}
            <div 
               className="absolute top-8 left-6 w-28 h-[120px] rounded-3xl"
               style={{ 
                 transform: "translateZ(" + (-(zDepth + 3)) + "px)", 
                 backgroundColor: frameHex, 
                 border: "1px solid rgba(255,255,255,0.1)",
                 boxShadow: "inset 0 2px 4px rgba(255,255,255,0.1), 3px 5px 15px rgba(0,0,0,0.5)"
               }}
            >
               <div className="absolute top-2.5 left-2.5 w-[42px] h-[42px] rounded-full bg-black/80 border border-white/20 flex flex-col items-center justify-center shadow-inner">
                  <div className="w-5 h-5 rounded-full bg-indigo-900/30 flex items-center justify-center"><div className="w-2 h-2 rounded-full bg-black"/></div>
               </div>
               <div className="absolute bottom-2.5 left-2.5 w-[42px] h-[42px] rounded-full bg-black/80 border border-white/20 flex flex-col items-center justify-center shadow-inner">
                 <div className="w-5 h-5 rounded-full bg-indigo-900/30 flex items-center justify-center"><div className="w-2 h-2 rounded-full bg-black"/></div>
               </div>
               <div className="absolute top-1/2 -translate-y-1/2 right-2.5 w-[38px] h-[38px] rounded-full bg-black/80 border border-white/20 flex flex-col items-center justify-center shadow-inner">
                 <div className="w-4 h-4 rounded-full bg-indigo-900/30 flex items-center justify-center"><div className="w-1.5 h-1.5 rounded-full bg-black"/></div>
               </div>
               {/* Flash */}
               <div className="absolute top-4 right-5 w-4 h-4 rounded-full bg-yellow-100/30 border border-white/10" />
               {/* Lidar */}
               <div className="absolute bottom-5 right-5 w-3 h-3 rounded-full bg-black border border-white/10" />
            </div>
            
            {/* Side Buttons */}
            <div className="absolute top-28 -left-1 w-1 h-12 bg-white/20 rounded-l-sm" style={{ transform: "translateZ(" + (-zDepth/2) + "px)" }} />
            <div className="absolute top-44 -left-1 w-1 h-16 bg-white/20 rounded-l-sm" style={{ transform: "translateZ(" + (-zDepth/2) + "px)" }} />
            <div className="absolute top-64 -left-1 w-1 h-16 bg-white/20 rounded-l-sm" style={{ transform: "translateZ(" + (-zDepth/2) + "px)" }} />
            <div className="absolute top-52 -right-1 w-1 h-20 bg-white/20 rounded-r-sm" style={{ transform: "translateZ(" + (-zDepth/2) + "px)" }} />
        </motion.div>
  )
}

const IPhone17MockupInteractive = ({ feature, i, colorHex, frameHex, onAction }: { feature: any, i: number, colorHex: string, frameHex: string, onAction?: () => void }) => {
  const [isZoomed, setIsZoomed] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const thumbnailRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(thumbnailRef, { margin: '0px 0px -200px 0px', once: false });
  const shouldAnimate = isInView && !prefersReducedMotion;

  const handlePhoneAction = () => {
    setIsZoomed(false);
    if (onAction) onAction();
  };

  return (
    <>
      {/* Thumbnail */}
      <div 
        ref={thumbnailRef}
        className="relative w-[110px] h-[230px] cursor-pointer group [perspective:1500px]"
        onClick={() => setIsZoomed(true)}
      >
         <motion.div
           className="w-[280px] h-[580px] pointer-events-none origin-top-left"
           style={{ transformStyle: 'preserve-3d', scale: 0.35, willChange: 'transform, opacity' }}
           initial={{ rotateY: -30, rotateX: 15, opacity: 0, y: 20 }}
           whileInView={{ rotateY: -30, rotateX: 15, opacity: 1, y: 0 }}
           transition={{ duration: 0.8, ease: "easeOut" }}
           viewport={{ once: true, margin: "100px" }}
         >
            <IPhone17Model i={i} colorHex={colorHex} frameHex={frameHex} animated={shouldAnimate} />
         </motion.div>
      </div>

      {/* Zoom Overlay */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {isZoomed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-md flex items-center justify-center [perspective:2000px] cursor-zoom-out p-4 md:p-10"
              onClick={() => setIsZoomed(false)}
            >
               {/* Close button */}
               <button
                 type="button"
                 onClick={() => setIsZoomed(false)}
                 aria-label="Close preview"
                 className="absolute top-6 right-6 md:top-10 md:right-10 bg-white/10 p-3 rounded-full hover:bg-white/20 transition-colors text-white z-50 cursor-pointer flex items-center justify-center"
               >
                 <Plus className="rotate-45" size={24} />
               </button>
               
               {/* Interactive full-size phone */}
               <motion.div
                 initial={{ scale: 0.8, opacity: 0, y: 40 }}
                 animate={{ scale: 1, opacity: 1, y: 0 }}
                 exit={{ scale: 0.8, opacity: 0, y: 40 }}
                 transition={{ type: 'spring', stiffness: 250, damping: 25 }}
                 className="cursor-default pointer-events-auto"
                 style={{ transformStyle: 'preserve-3d', width: 280, height: 580 }}
                 onClick={e => e.stopPropagation()}
               >
                  <IPhone17Model i={i} colorHex={colorHex} frameHex={frameHex} animated={!prefersReducedMotion} onAction={handlePhoneAction} />
               </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  )
}

// ─── Extensive Features Section ────────────────────────────────────────────────────────
const ExtensiveFeatures = ({ onGetStarted, onSearchFunding }: { onGetStarted: () => void; onSearchFunding: (q?: string) => void }) => {
  const features = [
    {
      title: "Bank-Grade Document Vault",
      description: "Securely store your CIPC docs, tax clearances, and financials in one encrypted location. Never hunt for a PDF again.",
      icon: <ShieldCheck size={32} className="text-emerald-400" />,
      glow: "rgba(16, 185, 129, 0.15)",
      border: "border-emerald-500/20",
      hex: "#10b981",
      frameHex: "#064e3b"
    },
    {
      title: "Precision Grant Matching",
      description: "We cross-check your profile against 120+ live funding programs and rank them by real fit — so you stop scrolling past grants you'll never qualify for.",
      icon: <Radar size={32} className="text-blue-400" />,
      glow: "rgba(59, 130, 246, 0.15)",
      border: "border-blue-500/20",
      hex: "#3b82f6",
      frameHex: "#1e3a8a"
    },
    {
       title: "Auto-Generated Motivations",
       description: "Struggling with 'Why do you need this funding'? Our LLM generates compelling, tailored motivation letters based on your inputs.",
       icon: <FileText size={32} className="text-purple-400" />,
       glow: "rgba(168, 85, 247, 0.15)",
       border: "border-purple-500/20",
       hex: "#a855f7",
       frameHex: "#581c87"
    },
    {
       title: "One-Click Form Filling",
       description: "We map your vault data directly into standard application forms. What used to take hours now takes seconds.",
       icon: <Target size={32} className="text-pink-400" />,
       glow: "rgba(236, 72, 153, 0.15)",
       border: "border-pink-500/20",
       hex: "#ec4899",
       frameHex: "#831843"
    },
    {
      title: "24/7 AI Business Advisor",
      description: "Get instant answers to funding questions, compliance queries, and strategic advice from our expert AI chatbot.",
      icon: <MessageSquare size={32} className="text-cyan-400" />,
      glow: "rgba(34, 211, 238, 0.15)",
      border: "border-cyan-500/20",
      hex: "#22d3ee",
      frameHex: "#164e63"
    },
    {
      title: "Pitch Deck Designer",
      description: "Create stunning, professional pitch decks in minutes. Tell your story visually and convince investors.",
      icon: <Presentation size={32} className="text-indigo-400" />,
      glow: "rgba(99, 102, 241, 0.15)",
      border: "border-indigo-500/20",
      hex: "#6366f1",
      frameHex: "#312e81"
    },
    {
      title: "Instant Brand Identity",
      description: "Generate beautiful, custom logos and brand assets in seconds using our AI-powered logo designer.",
      icon: <Brush size={32} className="text-orange-400" />,
      glow: "rgba(249, 115, 22, 0.15)",
      border: "border-orange-500/20",
      hex: "#f97316",
      frameHex: "#7c2d12"
    },
    {
      title: "Automated Ad Campaigns",
      description: "Create highly converting Facebook and Google ad creatives and copy tailored to your target audience.",
      icon: <Megaphone size={32} className="text-red-400" />,
      glow: "rgba(248, 113, 113, 0.15)",
      border: "border-red-500/20",
      hex: "#f87171",
      frameHex: "#7f1d1d"
    }
  ];

  return (
    <div className="relative z-10 max-w-7xl mx-auto py-24 px-6 mt-12 mb-24">
      <div className="text-center mb-20">
        <h2 className="font-display text-4xl md:text-6xl font-black mb-6 tracking-tight">
          Everything You Need to <br/>
          <span className="gradient-text">Secure Capital</span>
        </h2>
        <p className="text-gray-200 text-lg md:text-xl font-medium max-w-2xl mx-auto drop-shadow-md">
          We've built a comprehensive suite of tools designed to remove every barrier between your business and the funding it deserves.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {features.map((feature, i) => {
          const delay = i * 0.1;
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.6, delay, ease: "easeOut" }}
              className={"relative flex flex-col justify-between p-4 md:p-6 rounded-[1.5rem] shadow-2xl hover:scale-[1.02] hover:-translate-y-1 transition-all duration-300 group min-h-[220px] md:min-h-[300px] bg-surface border " + feature.border}
              style={{ willChange: 'transform' }}
            >
               {/* Color wash — each feature keeps its identifying hue, now as a
                   dark-compatible glow instead of a fully-opaque fill, so this
                   grid reads as part of the same cosmic page instead of a
                   bright poster dropped into a dark layout. */}
               <div
                 className="absolute inset-0 pointer-events-none rounded-[1.5rem] transition-opacity duration-500 opacity-60 group-hover:opacity-90"
                 style={{ background: "radial-gradient(circle at 30% 0%, " + feature.hex + "35, transparent 65%)" }}
               />
               <div
                 className="absolute inset-0 opacity-[0.04] pointer-events-none rounded-[1.5rem]"
                 style={{
                   backgroundImage: 'repeating-linear-gradient(45deg, rgba(255,255,255,0.5) 0 1px, transparent 1px 12px), repeating-linear-gradient(-45deg, rgba(255,255,255,0.5) 0 1px, transparent 1px 12px)'
                 }}
               />

               <div className="relative z-10 w-full flex flex-col h-full justify-between font-sans">
                  {/* Top row with Icon and interactive Phone mockup */}
                  <div className="flex items-start justify-between relative mb-2">
                     <div 
                       className="w-10 h-10 md:w-12 md:h-12 shrink-0 rounded-xl flex items-center justify-center bg-black/20 backdrop-blur-md border border-white/10 text-white shadow-xl relative z-25"
                       style={{ boxShadow: "inset 0 0 12px " + feature.glow }}
                      >
                       {React.cloneElement(feature.icon, { size: undefined, className: "w-5 h-5 md:w-6 md:h-6" })}
                     </div>
                     
                     <div className="absolute -top-1 -right-2 md:-top-3 md:-right-6 z-50 group cursor-pointer" title="Click to interact with phone">
                        <div className="scale-[0.4] md:scale-[0.52] origin-top-right">
                           <IPhone17MockupInteractive
                             feature={feature}
                             i={i}
                             colorHex={feature.hex}
                             frameHex={feature.frameHex}
                             onAction={i === 1 ? () => onSearchFunding('NYDA') : onGetStarted}
                           />
                        </div>
                        {/* Interaction hint */}
                        <div className="absolute bottom-4 right-2 bg-white/95 text-black px-2 py-0.5 rounded-full text-[10px] font-bold shadow-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                          Tap to interact <ArrowRight size={10} className="inline ml-1" />
                        </div>
                     </div>
                  </div>
                  
                  {/* Bottom title and description */}
                  <div className="text-left mt-auto">
                    <h3 className="text-[14px] leading-tight md:text-2xl font-black mb-1.5 md:mb-1.5 tracking-tight text-white">
                       {feature.title}
                    </h3>
                    <p className="text-[10px] md:text-sm text-gray-300 leading-snug md:leading-relaxed font-semibold">
                       {feature.description}
                    </p>
                  </div>
               </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

// ─── Main Landing ──────────────────────────────────────────────────────────────
const HERO_LOGOS = [
  { name: 'NYDA', url: '/assets/logos/hero/nyda.png' },
  { name: 'NEF', url: '/assets/logos/hero/nef.png' },
  { name: 'IDC', url: '/assets/logos/hero/idc.png' },
  { name: 'the dtic', url: '/assets/logos/hero/dtic.jpg' },
  { name: 'ECDC', url: '/assets/logos/hero/ecdc.png' },
  { name: 'TIA', url: '/assets/logos/hero/tia.png' },
  { name: 'GEP', url: '/assets/logos/hero/gep.png' },
  { name: 'FNB', url: '/assets/logos/hero/fnb.svg' },
  { name: 'Standard Bank', url: '/assets/logos/hero/standardbank.png' },
  { name: 'Nedbank', url: '/assets/logos/hero/nedbank.svg' },
  { name: 'Build it', url: '/assets/logos/hero/buildit.png' },
  { name: 'Cashbuild', url: '/assets/logos/hero/cashbuild.svg' },
  { name: 'Business Partners', url: '/assets/logos/hero/businesspartners.png' },
  { name: 'DBSA', url: '/assets/logos/hero/dbsa.svg' },
  { name: 'Land Bank', url: '/assets/logos/hero/landbank.png' },
  // Duplicated for seamless scrolling
  { name: 'NYDA', url: '/assets/logos/hero/nyda.png' },
  { name: 'NEF', url: '/assets/logos/hero/nef.png' },
  { name: 'IDC', url: '/assets/logos/hero/idc.png' },
  { name: 'the dtic', url: '/assets/logos/hero/dtic.jpg' },
  { name: 'ECDC', url: '/assets/logos/hero/ecdc.png' },
  { name: 'TIA', url: '/assets/logos/hero/tia.png' },
  { name: 'GEP', url: '/assets/logos/hero/gep.png' },
  { name: 'FNB', url: '/assets/logos/hero/fnb.svg' },
  { name: 'Standard Bank', url: '/assets/logos/hero/standardbank.png' },
  { name: 'Nedbank', url: '/assets/logos/hero/nedbank.svg' },
  { name: 'Build it', url: '/assets/logos/hero/buildit.png' },
  { name: 'Cashbuild', url: '/assets/logos/hero/cashbuild.svg' },
  { name: 'Business Partners', url: '/assets/logos/hero/businesspartners.png' },
  { name: 'DBSA', url: '/assets/logos/hero/dbsa.svg' },
  { name: 'Land Bank', url: '/assets/logos/hero/landbank.png' }
];

const Landing: React.FC<LandingProps> = ({ onGetStarted, onLogin, onSearchFunding }) => {
  const prefersReducedMotion = useReducedMotion();
  const [searchQuery, setSearchQuery] = useState('');
  const [pricingCycle, setPricingCycle] = useState<'monthly' | 'yearly'>('yearly');

  const handleSearchSubmit = () => {
    onSearchFunding(searchQuery.trim() || undefined);
  };

  return (
    <div className="min-h-screen relative overflow-hidden text-white">
      <CleanBackground />

      <div className="fixed bottom-8 right-8 z-50 hidden lg:block">
        <motion.button
          type="button"
          onClick={() => onSearchFunding('NYDA')}
          initial={{ x: 120, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 2.5, duration: 0.7, ease: 'easeOut' }}
          className="glass-panel p-4 rounded-2xl flex items-center gap-4 fintech-glow max-w-xs text-left hover:border-purple-500/40 transition-colors cursor-pointer"
        >
          <div className="w-10 h-10 rounded-full bg-success/20 flex items-center justify-center text-success shrink-0">
            <Banknote size={20} />
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest mb-1">Open Now</p>
            <p className="text-xs font-bold leading-tight">
              <span className="text-primary">NYDA Youth Fund</span> — R250,000 available
            </p>
          </div>
          <span className="relative flex shrink-0">
            {!prefersReducedMotion && (
              <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-success opacity-75" />
            )}
            <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
          </span>
        </motion.button>
      </div>

      {/* ── Nav ── */}
      <nav className="relative z-10 px-6 py-6 flex justify-between items-center max-w-7xl mx-auto">
        <motion.div
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.6 }}
          className="flex items-center gap-3"
        >
          <StacFundLogo size={56} priority />
          <div>
            <h1 className="font-display text-xl font-black tracking-tighter leading-none">StacFund</h1>
            <p className="text-[9px] text-primary/80 uppercase tracking-[0.22em] font-bold mt-0.5">
              Power Your Business
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.6 }}
          className="flex items-center gap-2 sm:gap-3"
        >
          <button
            type="button"
            onClick={() => document.getElementById('landing-pricing')?.scrollIntoView({ behavior: 'smooth' })}
            className="hidden sm:inline-block text-muted-foreground hover:text-white font-bold transition-colors px-3 text-sm"
          >
            Pricing
          </button>
          <button
            type="button"
            onClick={() => onSearchFunding()}
            className="hidden md:inline-block text-muted-foreground hover:text-white font-bold transition-colors px-3 text-sm"
          >
            Explore Grants
          </button>
          <button
            type="button"
            onClick={onLogin}
            className="text-muted-foreground hover:text-white font-bold transition-colors px-4 text-sm"
          >
            Log In
          </button>
          <button
            type="button"
            onClick={onGetStarted}
            className="relative bg-primary hover:bg-primary/90 text-primary-foreground px-5 py-2.5 rounded-full font-bold transition-all text-sm shadow-lg shadow-primary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Get Started
          </button>
        </motion.div>
      </nav>

      {/* ── Hero ── */}
      <main className="relative z-10 max-w-5xl mx-auto pt-16 pb-28 px-6 text-center">

        {/* Orbital ring decoration (desktop) */}
        <div className="relative">

          {/* Headline */}
          <motion.h1
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="font-display text-6xl md:text-8xl font-black mb-6 tracking-tight leading-[0.92]"
          >
            Never Miss {' '}
            <span className="gradient-text">Funding Again</span>
          </motion.h1>

          {/* Sub-headline */}
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="max-w-2xl mx-auto mb-14"
          >
            <p className="text-primary text-lg md:text-xl font-bold leading-relaxed drop-shadow-md">
              Stumbling onto funding is a distribution failure. We fixed it.
            </p>
            <p className="text-gray-200 text-base md:text-lg font-medium leading-relaxed drop-shadow-md mt-3">
              StacFund matches you to every grant, loan, and incubator program you actually qualify for — then writes the business plan and pitch deck you need to apply.
            </p>
          </motion.div>
        </div>

        {/* Stats grid */}
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-16"
        >
          {[
            { label: 'Funding Options', val: '120+', icon: <Zap size={18} className="text-primary" />, glow: '#8b5cf6' },
            { label: 'Available Grants', val: 'R500M+', icon: <Banknote size={18} className="text-success" />, glow: '#10b981' },
            { label: 'Doc Types Generated', val: '5+', icon: <FileText size={18} className="text-secondary" />, glow: '#3b82f6' },
            { label: 'Application Time', val: '15 mins', icon: <Clock size={18} className="text-indigo-400" />, glow: '#6366f1' },
          ].map((stat, i) => (
            // PERF FIX: replaced imperative onMouseEnter/Leave box-shadow mutation
            // (which bypasses React and forces layout/paint on every hover) with a
            // CSS-only transition on the .stat-card-hover class.
            <motion.div
              key={i}
              whileHover={{ y: -6, scale: 1.03 }}
              transition={{ type: 'spring', stiffness: 300 }}
              className="glass-panel p-6 rounded-3xl relative overflow-hidden group cursor-default stat-card-hover"
              style={{ '--stat-glow': stat.glow } as React.CSSProperties}
            >
              {/* Top accent line */}
              <div
                className="absolute top-0 left-0 right-0 h-[1px] opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ background: "linear-gradient(90deg, transparent, " + stat.glow + ", transparent)" }}
              />
              <div className="flex justify-center mb-3">{stat.icon}</div>
              <h4 className="text-2xl md:text-3xl font-black mb-1 tracking-tight">{stat.val}</h4>
              <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">{stat.label}</p>
            </motion.div>
          ))}
        </motion.div>

      {/* Tracked Logos Marquee */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.4, duration: 1 }}
        className="w-full overflow-hidden mt-20 mb-8 relative border-y border-white/5 py-8 z-10"
      >
        <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-[#0a0a1a] to-transparent z-10" />
        <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-[#0a0a1a] to-transparent z-10" />
        
        <p className="text-xs text-center font-bold text-muted-foreground uppercase tracking-[0.2em] mb-6">Tracking Real-Time Opportunities From</p>
        
        {/* PERF FIX: added `loading="lazy"` and `decoding="async"` to every logo image.
            Previously all 22 images (11 unique × 2 for seamless scroll) were fetched on
            mount with no lazy-loading, blocking the initial paint. Also added
            `will-change: transform` to the marquee container so the infinite translateX
            runs on the compositor thread. */}
        <div className="flex gap-12 items-center w-max animate-[scroll_40s_linear_infinite]" style={{ willChange: 'transform' }}>
          {HERO_LOGOS.map((img, i) => (
            <div key={i} className="flex flex-col items-center gap-2 transition-transform hover:scale-105">
              <div className="h-16 w-36 md:h-20 md:w-44 flex items-center justify-center bg-white p-3 rounded-xl shadow-lg">
                <img 
                  src={img.url} 
                  alt={img.name} 
                  loading="lazy"
                  decoding="async"
                  className="max-h-full max-w-full object-contain" 
                  onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                  referrerPolicy="no-referrer" 
                />
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* ── How It Works (The Anti-Hustle Workflow) ── */}
      <motion.div
          initial={{ y: 50, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ duration: 0.8 }}
          className="my-32 relative"
        >
          <div className="text-center mb-16">
            <h2 className="font-display text-4xl md:text-5xl font-black mb-4 tracking-tight">
              3 Steps. <span className="gradient-text">0 Friction.</span>
            </h2>
            <p className="text-gray-200 text-lg font-medium max-w-2xl mx-auto leading-relaxed drop-shadow-md">
              Built for the last-minute legends and busy solopreneurs. <br className="hidden md:block"/>
              We destroyed the paperwork, the stress, and the endless searching.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
            {/* Connecting lines for desktop */}
            <div className="hidden md:block absolute top-[60px] left-[20%] right-[20%] h-[2px] bg-gradient-to-r from-primary/0 via-primary/20 to-primary/0 pointer-events-none" />
            
            {[
              {
                step: '01',
                title: "Dump Your Docs. We'll Sort 'Em.",
                desc: "No certifying. No organizing. Just upload your ID, bank statements, and pitch once. Our AI digitizes and categorizes everything instantly.",
                icon: <FolderUp size={28} className="text-purple-400" />,
                glow: '#a855f7'
              },
              {
                step: '02',
                title: "The AI Hunts For You.",
                desc: "Once your docs are in, our engine cross-references every open grant, loan, and incubator program against your profile — surfacing only the ones you actually qualify for.",
                icon: <Radar size={28} className="text-indigo-400" />,
                glow: '#6366f1'
              },
              {
                step: '03',
                title: "1-Click Apply.",
                desc: "Say goodbye to writer's block with auto-generated motivation letters. The AI auto-fills applications and fires them off while you run your business.",
                icon: <Rocket size={28} className="text-blue-400" />,
                glow: '#3b82f6'
              }
            ].map((feature, i) => (
              <motion.div
                key={i}
                whileHover={{ y: -8, scale: 1.02 }}
                transition={{ type: 'spring', stiffness: 300 }}
                className="relative glass-panel rounded-3xl p-8 text-left group overflow-hidden border border-white/5 bg-white/[0.02]"
              >
                {/* Background oversized step number */}
                <div className="absolute -top-4 -right-4 text-8xl font-black text-white/[0.02] pointer-events-none group-hover:text-white/[0.04] transition-colors duration-500">
                  {feature.step}
                </div>
                
                {/* Icon Container */}
                <div 
                  className="w-16 h-16 rounded-2xl flex items-center justify-center mb-8 relative z-10 transition-transform duration-500 group-hover:scale-110"
                  style={{ background: "linear-gradient(135deg, " + feature.glow + "20, transparent)", border: "1px solid " + feature.glow + "40" }}
                >
                  {feature.icon}
                </div>
                
                <h3 className="text-2xl font-bold mb-4 tracking-tight relative z-10">{feature.title}</h3>
                <p className="text-gray-300 leading-relaxed text-sm relative z-10">
                  {feature.desc}
                </p>
                
                {/* Glow effect on hover */}
                <div 
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none -z-10"
                  style={{ background: "radial-gradient(circle at 50% 100%, " + feature.glow + "15, transparent 70%)" }}
                />
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* ── Extensive Features ── */}
        <ExtensiveFeatures onGetStarted={onGetStarted} onSearchFunding={onSearchFunding} />

        {/* ── Transparent 3-Tier Pricing Preview ── */}
        <section id="landing-pricing" className="my-24 text-left">
          <div className="text-center mb-10">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-400 mb-3">
              Transparent ZAR Pricing · Paystack Verified
            </p>
            <h2 className="font-display text-4xl md:text-5xl font-black tracking-tight mb-4">
              Start Free. <span className="gradient-text">Scale When Ready.</span>
            </h2>
            <p className="text-gray-300 text-base max-w-2xl mx-auto">
              Every plan includes verified South African funding discovery and compliance tracking. Upgrade anytime as your applications grow.
            </p>
            <div className="flex justify-center mt-6">
              <div className="bg-white/5 p-1 rounded-xl inline-flex border border-white/10">
                <button
                  type="button"
                  onClick={() => setPricingCycle('monthly')}
                  className={`px-5 py-2 rounded-lg text-xs font-bold transition-all ${
                    pricingCycle === 'monthly' ? 'bg-white text-slate-950' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setPricingCycle('yearly')}
                  className={`px-5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                    pricingCycle === 'yearly' ? 'bg-white text-slate-950' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <span>Yearly</span>
                  <span className={pricingCycle === 'yearly' ? 'text-emerald-700 font-extrabold' : 'text-emerald-400 font-bold'}>
                    Save up to 50%
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Cadet */}
            <div className="glass-panel rounded-3xl p-7 border border-white/10 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-black uppercase tracking-widest text-gray-400">Cadet</span>
                <span className="text-[11px] font-bold text-gray-500">Free Forever</span>
              </div>
              <div className="flex items-baseline gap-1 mb-2">
                <span className="text-4xl font-black text-white">R0</span>
                <span className="text-xs text-gray-400">/ forever</span>
              </div>
              <p className="text-xs text-gray-400 mb-6">SA funding search, readiness score, vault & offline form scan.</p>
              <ul className="space-y-2.5 text-sm text-gray-300 mb-8 flex-1">
                {['120+ SA Grants, Loans & Equity', 'Compliance Readiness & Vault', 'Application Pipeline & Pack Export', 'Offline Form Digitizer'].map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={onGetStarted}
                className="w-full py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-black text-xs uppercase tracking-wider transition-colors"
              >
                Start Free on Cadet
              </button>
            </div>

            {/* Orbital */}
            <div className="rounded-3xl p-7 border-2 border-purple-500/80 bg-[#0d0d24]/90 backdrop-blur-xl flex flex-col shadow-2xl shadow-purple-900/30">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-black uppercase tracking-widest text-purple-300">Orbital (Pro)</span>
                <span className="text-[11px] font-bold text-purple-300 uppercase">Most Popular</span>
              </div>
              <div className="flex items-baseline gap-1.5 mb-2">
                <span className="text-4xl font-black text-white">
                  R{(pricingCycle === 'monthly' ? PRICING_PLANS.pro.monthlyZar : PRICING_PLANS.pro.yearlyZar).toLocaleString('en-ZA')}
                </span>
                <span className="text-xs text-gray-400">/{pricingCycle === 'monthly' ? 'mo' : 'yr'}</span>
              </div>
              <p className="text-xs text-purple-200/80 mb-6">For founders actively drafting and applying for funding.</p>
              <ul className="space-y-2.5 text-sm text-gray-100 mb-8 flex-1">
                {['Everything in Cadet', 'AI Business Plan & Proposal Studios (text & .docx)', 'Email, Push & WhatsApp Alerts', 'AI Logo & Ad Visual Studios · 1M tokens/mo'].map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check size={16} className="text-purple-400 shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={onGetStarted}
                className="w-full py-3.5 rounded-xl bg-white hover:bg-gray-200 text-slate-950 font-black text-xs uppercase tracking-wider transition-colors"
              >
                Get Started with Orbital
              </button>
            </div>

            {/* Constellation */}
            <div className="glass-panel rounded-3xl p-7 border border-amber-500/40 bg-gradient-to-b from-amber-500/[0.07] to-transparent flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5">
                  <Crown size={14} /> Constellation
                </span>
                <span className="text-[11px] font-bold text-amber-300 uppercase">Full Visual Suite</span>
              </div>
              <div className="flex items-baseline gap-1.5 mb-2">
                <span className="text-4xl font-black text-white">
                  R{(pricingCycle === 'monthly' ? PRICING_PLANS.business.monthlyZar : PRICING_PLANS.business.yearlyZar).toLocaleString('en-ZA')}
                </span>
                <span className="text-xs text-gray-400">/{pricingCycle === 'monthly' ? 'mo' : 'yr'}</span>
              </div>
              <p className="text-xs text-amber-200/80 mb-6">Funder-ready designed PDFs, Pitch Decks & Custom Brand Kit.</p>
              <ul className="space-y-2.5 text-sm text-gray-100 mb-8 flex-1">
                {['Everything in Orbital', 'Full Visual A4 PDF & Branded Word Exports', 'AI Pitch Deck Designer (PDF & .pptx)', 'Custom Brand Kit · 5M tokens/mo'].map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check size={16} className="text-amber-400 shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={onGetStarted}
                className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider transition-colors"
              >
                Get Started with Constellation
              </button>
            </div>
          </div>
        </section>

        {/* CTA Buttons */}
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 1 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-2xl mx-auto mb-14"
        >
          <button
            type="button"
            onClick={onGetStarted}
            className="w-full sm:w-auto relative bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black py-5 px-10 rounded-2xl flex items-center justify-center gap-3 transition-all shadow-2xl shadow-purple-500/30 text-base group overflow-hidden"
          >
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
              initial={{ x: '-100%' }}
              animate={{ x: '200%' }}
              transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 4, ease: 'easeInOut' }}
            />
            <span className="relative">Start Your Application Now</span>
            <ArrowRight size={20} className="relative group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            type="button"
            onClick={() => onSearchFunding()}
            className="w-full sm:w-auto bg-white/5 hover:bg-primary/10 text-white font-black py-5 px-10 rounded-2xl flex items-center justify-center gap-3 transition-all border border-white/10 hover:border-primary/30 text-base group"
          >
            <Search size={20} className="text-primary group-hover:scale-110 transition-transform" />
            Search for Funding
          </button>
        </motion.div>

        {/* Search bar */}
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="max-w-2xl mx-auto relative group"
        >
          <div className="absolute -inset-[1px] rounded-full bg-gradient-to-r from-purple-600/30 via-indigo-600/30 to-purple-600/30 opacity-0 group-focus-within:opacity-100 transition-opacity blur-sm" />
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search funding opportunities (e.g. NYDA, Agriculture, Youth Grant)..."
              className="w-full bg-white/5 border border-white/10 rounded-full py-5 pl-10 pr-20 text-base focus:outline-none focus:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/60 transition-all placeholder:text-gray-500"
              onKeyDown={(e) => { if (e.key === 'Enter') handleSearchSubmit(); }}
            />
            <button
              type="button"
              onClick={handleSearchSubmit}
              aria-label="Search funding opportunities"
              className="absolute right-3 top-1/2 -translate-y-1/2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white p-3 rounded-full transition-all shadow-lg shadow-purple-500/30"
            >
              <ArrowRight size={22} />
            </button>
          </div>
        </motion.div>
      </main>

      {/* ── Footer ── */}
      <footer className="relative z-10 py-8 border-t border-white/5 text-center">
        <div className="flex items-center justify-center gap-3 mb-2">
          <StacFundLogo size={24} /> {/* footer logo: lazy-loaded by default */}
          <span className="text-muted-foreground font-black tracking-tight">StacFund</span>
        </div>
        <p className="text-muted-foreground text-sm font-medium tracking-wider">
          © 2026 StacFund. Level up your business.
        </p>
      </footer>
    </div>
  );
};

export default Landing;
