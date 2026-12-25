// components/ui/cinematic-landing-hero.tsx
'use client';

import React, { useEffect, useId, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowUpRight,
  Briefcase,
  Building2,
  Check,
  FileText,
  Landmark,
  Layers,
  ShieldCheck,
} from 'lucide-react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

const cn = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

const INJECTED_STYLES = `
  .sf-cinematic {
    --dh-bg: #050510;
    --dh-fg: #f8fafc;
    --dh-accent: #7c5cff;
    --dh-accent-deep: #4f46e5;
    --dh-raised: #ffffff;
    --dh-edge: rgba(255, 255, 255, 0.16);
    --dh-faint: #a78bfa;
    font-family: 'Plus Jakarta Sans', 'Inter', ui-sans-serif, system-ui, sans-serif;
  }

  .sf-cinematic .gsap-reveal {
    visibility: hidden;
  }

  /* Environment Overlays */
  .sf-cinematic .film-grain {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 50;
    opacity: 0.045;
    mix-blend-mode: overlay;
    background: url('data:image/svg+xml;utf8,<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><filter id="noiseFilter"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(%23noiseFilter)"/></svg>');
  }

  .sf-cinematic .bg-grid-theme {
    background-size: 64px 64px;
    background-image:
      linear-gradient(to right, rgba(255, 255, 255, 0.045) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(255, 255, 255, 0.045) 1px, transparent 1px);
    mask-image: radial-gradient(ellipse at 50% 24%, black 0%, transparent 74%);
    -webkit-mask-image: radial-gradient(ellipse at 50% 24%, black 0%, transparent 74%);
  }

  /* Physical Skeuomorphic Materials */
  .sf-cinematic .text-3d-matte {
    color: var(--dh-fg);
    text-shadow:
      0 12px 34px rgba(124, 92, 255, 0.24),
      0 2px 6px rgba(0, 0, 0, 0.6);
  }

  .sf-cinematic .text-silver-matte {
    background: linear-gradient(180deg, #ffffff 0%, rgba(203, 213, 225, 0.55) 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    transform: translateZ(0);
    filter:
      drop-shadow(0px 10px 22px rgba(124, 92, 255, 0.22))
      drop-shadow(0px 2px 4px rgba(0, 0, 0, 0.5));
  }

  /* Daylight High-Contrast Overrides for Outdoor Readability */
  html:not(.dark) .sf-cinematic {
    --dh-bg: #f4f6fa;
    --dh-fg: #0b1120;
    --dh-accent: #6d28d9;
    --dh-accent-deep: #4c1d95;
    --dh-raised: #ffffff;
    --dh-edge: rgba(15, 23, 42, 0.14);
    --dh-faint: #6d28d9;
  }

  html:not(.dark) .sf-cinematic .film-grain {
    opacity: 0.02;
  }

  html:not(.dark) .sf-cinematic .bg-grid-theme {
    background-image:
      linear-gradient(to right, rgba(15, 23, 42, 0.07) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(15, 23, 42, 0.07) 1px, transparent 1px);
  }

  html:not(.dark) .sf-cinematic .text-3d-matte {
    color: #0b1120;
    text-shadow: 0 2px 12px rgba(15, 23, 42, 0.08);
  }

  html:not(.dark) .sf-cinematic .text-silver-matte {
    background: linear-gradient(180deg, #0b1120 0%, #4c1d95 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    filter: drop-shadow(0px 4px 12px rgba(109, 40, 217, 0.14));
  }

  html:not(.dark) .sf-cinematic .dh-wave {
    --dh-bg: #f4f6fa;
    --dh-wave-colour: #6d28d9;
  }

  html:not(.dark) .sf-cinematic .dh-wave--phone {
    --dh-bg: #070917;
    --dh-wave-colour: #7c5cff;
  }

  .sf-cinematic .text-card-silver-matte {
    background: linear-gradient(180deg, #ffffff 0%, #a5b4fc 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    transform: translateZ(0);
    filter:
      drop-shadow(0px 12px 24px rgba(0, 0, 0, 0.8))
      drop-shadow(0px 4px 8px rgba(0, 0, 0, 0.6));
  }

  /* Deep Midnight-Indigo Physical Card with Dynamic Mouse Lighting */
  .sf-cinematic .premium-depth-card {
    background: linear-gradient(145deg, #1d1752 0%, #0d0d26 52%, #060714 100%);
    box-shadow:
      0 40px 100px -20px rgba(0, 0, 0, 0.92),
      0 20px 48px -20px rgba(79, 70, 229, 0.35),
      inset 0 1px 2px rgba(255, 255, 255, 0.22),
      inset 0 -2px 4px rgba(0, 0, 0, 0.85);
    border: 1px solid rgba(167, 139, 250, 0.14);
    position: relative;
  }

  .sf-cinematic .card-sheen {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    z-index: 50;
    background: radial-gradient(
      800px circle at var(--mouse-x, 50%) var(--mouse-y, 50%),
      rgba(167, 139, 250, 0.11) 0%,
      transparent 42%
    );
    mix-blend-mode: screen;
    transition: opacity 0.3s ease;
  }

  /* Realistic iPhone Mockup Hardware */
  .sf-cinematic .iphone-bezel {
    background-color: #111118;
    box-shadow:
      inset 0 0 0 2px #52525b,
      inset 0 0 0 7px #000000,
      0 40px 80px -15px rgba(0, 0, 0, 0.92),
      0 15px 30px -5px rgba(15, 10, 45, 0.8);
    transform-style: preserve-3d;
  }

  .sf-cinematic .hardware-btn {
    background: linear-gradient(90deg, #40404c 0%, #17171f 100%);
    box-shadow:
      -2px 0 5px rgba(0, 0, 0, 0.8),
      inset -1px 0 1px rgba(255, 255, 255, 0.15),
      inset 1px 0 2px rgba(0, 0, 0, 0.8);
    border-left: 1px solid rgba(255, 255, 255, 0.05);
  }

  .sf-cinematic .screen-glare {
    background: linear-gradient(110deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0) 45%);
  }

  .sf-cinematic .widget-depth {
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.015) 100%);
    box-shadow:
      0 10px 20px rgba(0, 0, 0, 0.32),
      inset 0 1px 1px rgba(255, 255, 255, 0.07),
      inset 0 -1px 1px rgba(0, 0, 0, 0.5);
    border: 1px solid rgba(255, 255, 255, 0.06);
  }

  .sf-cinematic .floating-ui-badge {
    background: linear-gradient(135deg, rgba(20, 18, 48, 0.78) 0%, rgba(9, 10, 26, 0.72) 100%);
    backdrop-filter: blur(24px);
    -webkit-backdrop-filter: blur(24px);
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
    transform: translateZ(0);
    -webkit-transform: translateZ(0);
    isolation: isolate;
    box-shadow:
      0 0 0 1px rgba(167, 139, 250, 0.22),
      0 25px 50px -12px rgba(0, 0, 0, 0.85),
      inset 0 1px 1px rgba(255, 255, 255, 0.2),
      inset 0 -1px 1px rgba(0, 0, 0, 0.5);
  }

  /* Progress Ring */
  .sf-cinematic .progress-ring {
    transform: rotate(-90deg);
    transform-origin: center;
    stroke-dasharray: 120;
    stroke-dashoffset: 120;
    stroke-linecap: round;
  }

  /* Halftone Dither Overlay for StacFund Workspace Cover */
  .sf-workspace-dither {
    background-image:
      radial-gradient(circle, rgba(255, 255, 255, 0.32) 1px, transparent 1px),
      linear-gradient(to top, rgba(5, 5, 16, 0.58) 0%, transparent 65%);
    background-size: 6px 6px, 100% 100%;
    mask-image: linear-gradient(to top, rgba(0, 0, 0, 0.9) 0%, rgba(0, 0, 0, 0.45) 38%, transparent 72%);
    -webkit-mask-image: linear-gradient(to top, rgba(0, 0, 0, 0.9) 0%, rgba(0, 0, 0, 0.45) 38%, transparent 72%);
  }

  /* Violet-Indigo Dither Wave Backdrop */
  .dh-wave {
    --dh-wave-colour: var(--dh-accent, #7c5cff);
    --dh-bg: #050510;
    position: relative;
    overflow: hidden;
    width: 100%;
    height: 100%;
    background: var(--dh-bg);
    color: #ffffff;
  }

  .dh-wave-art {
    position: absolute;
    inset: 0 0 auto;
    width: 100%;
    height: max(760px, 60vw);
    pointer-events: none;
  }

  .dh-wave-content {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    padding: clamp(96px, 16vh, 170px) 24px 0;
  }

  .dh-wave--docked .dh-wave-content {
    padding: clamp(44px, 7.5vh, 84px) 24px 0;
  }

  @media (max-width: 639px) {
    .dh-wave--docked .dh-wave-content {
      padding: clamp(28px, 4.5vh, 48px) 20px 0;
    }
  }

  .dh-wave--phone {
    --dh-bg: #070917;
    position: absolute;
    inset: 0 0 auto;
    height: 255px;
    pointer-events: none;
  }

  .dh-wave--phone .dh-wave-art {
    height: 255px;
  }

  .dh-wave--phone .dh-wave-content {
    display: none;
  }

  .dh-phone-swatch {
    background-color: #7c5cff;
    background-image: radial-gradient(circle, rgba(255, 255, 255, 0.38) 1px, transparent 1px);
    background-size: 4px 4px;
  }

  .dh-wave-deep,
  .dh-wave-top {
    stop-color: color-mix(in srgb, var(--dh-wave-colour) 78%, #140f3d);
    fill: color-mix(in srgb, var(--dh-wave-colour) 78%, #140f3d);
  }

  .dh-wave-mid {
    stop-color: var(--dh-wave-colour);
  }

  .dh-wave-pale {
    stop-color: color-mix(in srgb, var(--dh-wave-colour) 55%, var(--dh-bg));
  }

  .dh-wave-foam {
    fill: color-mix(in srgb, var(--dh-wave-colour) 28%, var(--dh-bg));
  }

  @keyframes dh-wave-tide {
    from {
      transform: translate3d(0, -6px, 0);
    }
    to {
      transform: translate3d(0, 22px, 0);
    }
  }

  .dh-wave-tide {
    animation: dh-wave-tide 7s ease-in-out infinite alternate;
    will-change: transform;
  }

  .dh-wave-tide--slow {
    animation-duration: 9s;
    animation-delay: -3s;
  }

  @media (prefers-reduced-motion: reduce) {
    .dh-wave-tide {
      animation: none;
    }
  }

  /* Shimmering Micro-Square Dither Buttons */
  @property --dh-dbutton-from {
    syntax: '<percentage>';
    inherits: true;
    initial-value: 56%;
  }

  .dh-dbutton {
    --dh-dbutton-colour: var(--dh-accent, #7c5cff);
    --dh-dbutton-dots: color-mix(in oklab, var(--dh-dbutton-colour) 54%, #09061f);
    --dh-dbutton-from: 56%;
    position: relative;
    isolation: isolate;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.6em;
    height: 2.85em;
    padding: 0 1.2em 0 1.35em;
    overflow: hidden;
    border: 0;
    border-radius: 0.72em;
    background: var(--dh-dbutton-colour);
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.3),
      0 10px 28px rgba(0, 0, 0, 0.38);
    color: #ffffff;
    font-size: 0.95rem;
    font-weight: 600;
    letter-spacing: -0.01em;
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;
    transition:
      --dh-dbutton-from 650ms cubic-bezier(0.23, 1, 0.32, 1),
      transform 160ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  .dh-dbutton::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    border-radius: inherit;
    background: var(--dh-dbutton-dots);
    -webkit-mask-image:
      var(--sf-square-mask, url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='5' height='5' viewBox='0 0 5 5'%3E%3Crect x='1' y='1' width='3' height='3' rx='0.45' fill='%23000'/%3E%3C/svg%3E")),
      linear-gradient(90deg, transparent var(--dh-dbutton-from), #000 calc(var(--dh-dbutton-from) + 54%));
    mask-image:
      var(--sf-square-mask, url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='5' height='5' viewBox='0 0 5 5'%3E%3Crect x='1' y='1' width='3' height='3' rx='0.45' fill='%23000'/%3E%3C/svg%3E")),
      linear-gradient(90deg, transparent var(--dh-dbutton-from), #000 calc(var(--dh-dbutton-from) + 54%));
    -webkit-mask-size: 5px 5px, 100% 100%;
    mask-size: 5px 5px, 100% 100%;
    -webkit-mask-repeat: repeat, no-repeat;
    mask-repeat: repeat, no-repeat;
    -webkit-mask-composite: source-in;
    mask-composite: intersect;
  }

  .dh-dbutton svg {
    transition: transform 320ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  .dh-dbutton:active {
    transform: scale(0.97);
  }

  .dh-dbutton:focus-visible {
    outline: 2px solid #c4b5fd;
    outline-offset: 3px;
  }

  @media (hover: hover) {
    .dh-dbutton:hover {
      --dh-dbutton-from: 8%;
    }
    .dh-dbutton:hover svg {
      transform: translateX(0.2em);
    }
  }

  .dh-dbutton[data-quiet] {
    --dh-dbutton-dots: color-mix(in srgb, var(--dh-dbutton-colour) 34%, transparent);
    background: #ffffff;
    box-shadow:
      0 0 0 1px rgba(255, 255, 255, 0.22),
      0 10px 26px rgba(0, 0, 0, 0.22);
    color: #0f1024;
  }

  @media (prefers-reduced-motion: reduce) {
    .dh-dbutton,
    .dh-dbutton svg {
      transition: none;
    }
  }

  .dh-dbutton-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.75em;
  }

  @media (max-width: 639px) {
    .dh-dbutton-row {
      gap: 0.55rem;
    }
    .dh-dbutton-row .dh-dbutton {
      height: 2.55em;
      padding: 0 1rem 0 1.15rem;
      font-size: 0.875rem;
    }
  }

  .dh-dbutton--sm {
    height: 26px;
    padding: 0 10px;
    font-size: 10px;
    border-radius: 8px;
    gap: 5px;
  }

  .dh-dbutton--sm svg {
    width: 10px;
    height: 10px;
  }
`;

const DH_WAVE_PATH =
  'M-200 -60H1480V250C1380 215 1150 200 1040 250C960 290 940 330 860 350C700 395 560 400 420 360C280 320 120 300 -200 340Z';
const DH_FOAM_PATH =
  'M-200 -60H1480V282C1380 247 1150 232 1040 282C960 322 940 362 860 382C700 427 560 432 420 392C280 352 120 332 -200 372Z';
const DH_SOLID_PATH =
  'M-200 -60H1480V140C1380 105 1150 90 1040 140C960 180 940 220 860 240C700 285 560 290 420 250C280 210 120 190 -200 230Z';

export function DitherWave({
  children,
  className,
  contentRef,
}: {
  children?: React.ReactNode;
  className?: string;
  contentRef?: React.RefObject<HTMLDivElement | null>;
}) {
  const uid = useId().replace(/:/g, '');
  const seaId = `dhw-sea-${uid}`;
  const dotsId = `dhw-dots-${uid}`;
  const ditherId = `dhw-dither-${uid}`;
  const softId = `dhw-soft-${uid}`;
  const gridId = `dhw-grid-${uid}`;
  const seaMaskId = `dhw-sea-mask-${uid}`;
  const foamMaskId = `dhw-foam-mask-${uid}`;

  return (
    <section className={cn('dh-wave', className)}>
      <svg
        className="dh-wave-art"
        viewBox="0 0 1280 760"
        preserveAspectRatio="xMidYMin slice"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={seaId} x1="0" y1="0" x2="0" y2="660" gradientUnits="userSpaceOnUse">
            <stop className="dh-wave-deep" offset="0" />
            <stop className="dh-wave-mid" offset=".55" />
            <stop className="dh-wave-pale" offset="1" />
          </linearGradient>
          <pattern id={dotsId} width="5" height="5" patternUnits="userSpaceOnUse">
            <rect width="3.6" height="3.6" fill="#fff" />
          </pattern>
          <filter
            id={ditherId}
            x="-10%"
            y="-20%"
            width="120%"
            height="180%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceAlpha" stdDeviation="30" result="blur" />
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.21"
              numOctaves="1"
              seed="11"
              result="noise"
            />
            <feColorMatrix
              in="noise"
              type="matrix"
              values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1.7 0 0 0 -0.35"
              result="grain"
            />
            <feComposite
              in="blur"
              in2="grain"
              operator="arithmetic"
              k1="0"
              k2="1"
              k3="1"
              k4="-1"
              result="sum"
            />
            <feComponentTransfer in="sum">
              <feFuncA type="linear" slope="60" intercept="0" />
            </feComponentTransfer>
          </filter>
          <filter id={softId} x="-10%" y="-20%" width="120%" height="160%">
            <feGaussianBlur stdDeviation="22" />
          </filter>
          <mask id={gridId} maskUnits="userSpaceOnUse" x="0" y="0" width="1280" height="660">
            <rect width="1280" height="660" fill={`url(#${dotsId})`} />
          </mask>
          <mask
            id={seaMaskId}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="1280"
            height="660"
            style={{ maskType: 'alpha' }}
          >
            <g mask={`url(#${gridId})`}>
              <path filter={`url(#${ditherId})`} fill="#fff" d={DH_WAVE_PATH} />
            </g>
          </mask>
          <mask
            id={foamMaskId}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="1280"
            height="660"
            style={{ maskType: 'alpha' }}
          >
            <g mask={`url(#${gridId})`}>
              <path filter={`url(#${ditherId})`} fill="#fff" d={DH_FOAM_PATH} />
            </g>
          </mask>
        </defs>
        <rect className="dh-wave-top" width="1280" height="200" />
        <g transform="translate(0 100)">
          <rect
            className="dh-wave-foam dh-wave-tide dh-wave-tide--slow"
            width="1280"
            height="660"
            mask={`url(#${foamMaskId})`}
          />
          <rect
            className="dh-wave-tide"
            width="1280"
            height="660"
            fill={`url(#${seaId})`}
            mask={`url(#${seaMaskId})`}
          />
          <path
            className="dh-wave-tide"
            filter={`url(#${softId})`}
            fill={`url(#${seaId})`}
            d={DH_SOLID_PATH}
          />
        </g>
      </svg>
      <div ref={contentRef} className="dh-wave-content">{children}</div>
    </section>
  );
}

export interface DitherButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  quiet?: boolean;
  arrow?: boolean;
}

export function DitherButton({
  children,
  quiet = false,
  arrow = true,
  className,
  type = 'button',
  ...props
}: DitherButtonProps) {
  return (
    <button
      type={type}
      className={cn('dh-dbutton', className)}
      data-quiet={quiet ? '' : undefined}
      {...props}
    >
      {children}
      {arrow && (
        <svg
          viewBox="0 0 16 16"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 8h9.5M8.5 4l4 4-4 4" />
        </svg>
      )}
    </button>
  );
}

/**
 * Live-coded StacFund Workspace Preview Card.
 * Mirrors the editorial halftone-gradient + fanned tilted UI cards composition
 * for both the full-bleed morphing/docked cover card and the 3D iPhone mini-preview.
 */
export function StacFundWorkspacePreview({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={cn(
        'relative w-full h-full overflow-hidden select-none text-left',
        'bg-gradient-to-br from-[#6d5cff] via-[#5742e8] to-[#261c6e]'
      )}
    >
      {/* Subtle atmospheric glow and bottom halftone dither horizon */}
      <div
        className="pointer-events-none absolute -top-1/3 -left-1/4 h-[85%] w-[70%] rounded-full bg-[#a78bfa]/35 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-1/3 right-0 h-[80%] w-[65%] rounded-full bg-[#38bdf8]/20 blur-3xl"
        aria-hidden="true"
      />
      <div className="sf-workspace-dither pointer-events-none absolute inset-0" aria-hidden="true" />

      <div
        className={cn(
          'relative z-10 flex h-full w-full items-center justify-between',
          compact ? 'px-2.5 py-2 gap-1.5' : 'px-3.5 py-3 sm:px-8 sm:py-6 md:px-12 md:py-9 gap-2.5 sm:gap-6'
        )}
      >
        {/* Left: Brand Lockup & Headline */}
        <div
          className={cn(
            'flex flex-col justify-center shrink-0 min-h-0',
            compact ? 'max-w-[44%]' : 'max-w-[43%] sm:max-w-[45%]'
          )}
        >
          <div className={cn('flex items-center', compact ? 'gap-1 mb-0.5' : 'gap-1.5 sm:gap-2 mb-1 sm:mb-3.5')}>
            <img
              src="/icon.png?v=2"
              alt="StacFund"
              className={cn(
                'w-auto shrink-0 object-contain',
                compact ? 'h-3.5' : 'h-4 sm:h-7 md:h-8'
              )}
            />
            <span
              className={cn(
                'font-bold tracking-tight text-white/95',
                compact ? 'text-[7.5px]' : 'text-[10.5px] sm:text-sm md:text-base'
              )}
            >
              StacFund
            </span>
          </div>

          <p
            className={cn(
              'font-bold tracking-[-0.035em] text-white text-balance',
              compact
                ? 'text-[9.5px] leading-[1.08]'
                : 'text-[15px] sm:text-3xl md:text-4xl lg:text-[2.75rem] leading-[1.06]'
            )}
          >
            Build once.
            <br />
            Apply to more.
          </p>

          <p
            className={cn(
              'text-indigo-100/90 font-medium',
              compact
                ? 'text-[6px] leading-tight mt-0.5'
                : 'text-[8.5px] sm:text-xs md:text-sm leading-[1.35] sm:leading-relaxed mt-1.5 sm:mt-3.5 max-w-[30ch]'
            )}
          >
            <span className="sm:hidden">
              Store docs once, check readiness, and draft tailored packs for SA funders.
            </span>
            <span className="hidden sm:inline">
              Store your CIPC or NPO docs once, spot compliance gaps, and prepare tailored plans and proposals for 120+ SA programmes.
            </span>
          </p>

          {!compact && (
            <div className="mt-4 sm:mt-5 hidden sm:flex items-center gap-3 text-[11px] md:text-xs font-medium text-indigo-100/85">
              <span>R500M+ tracked</span>
              <span aria-hidden="true">·</span>
              <span>NYDA · SEDFA · IDC</span>
            </div>
          )}
        </div>

        {/* Right: Fanned Tilted Workspace Cards */}
        <div
          className={cn(
            'relative flex-1 h-full flex items-center justify-end min-w-0',
            compact ? '' : 'sm:min-w-[140px]'
          )}
          aria-hidden="true"
        >
          <div
            className={cn(
              'relative w-full h-full flex flex-col justify-center',
              compact
                ? 'gap-1 -rotate-[4deg] scale-[0.96]'
                : 'gap-1.5 sm:gap-3.5 -rotate-[4deg] sm:-rotate-[7deg] translate-x-0.5 sm:translate-x-4'
            )}
          >
            {/* Card 1: Live Grant Match Feed */}
            <div
              className={cn(
                'bg-white/[0.96] text-slate-900 shadow-[0_20px_40px_-14px_rgba(12,8,48,0.55)] border border-white/80',
                compact ? 'p-1.5 rounded-md' : 'p-2 sm:p-4 rounded-xl sm:rounded-2xl'
              )}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span
                  className={cn(
                    'font-bold text-slate-900 whitespace-nowrap',
                    compact ? 'text-[5.5px]' : 'text-[8.5px] sm:text-xs md:text-sm'
                  )}
                >
                  {compact ? (
                    'SA Funding'
                  ) : (
                    <>
                      <span className="sm:hidden">SA Funding</span>
                      <span className="hidden sm:inline">Illustrative SA Matches</span>
                    </>
                  )}
                </span>
                <span
                  className={cn(
                    'font-semibold text-violet-700 shrink-0',
                    compact ? 'text-[5px]' : 'text-[8px] sm:text-[11px]'
                  )}
                >
                  Preview
                </span>
              </div>
              <div className={cn('grid grid-cols-3', compact ? 'gap-0.5 mt-1' : 'gap-1 sm:gap-2 mt-1.5 sm:mt-2.5')}>
                {[
                  { name: 'NYDA', amount: 'R200k' },
                  { name: 'SEDFA', amount: 'R5.0M' },
                  { name: 'IDC', amount: 'R5.0M' },
                ].map((item) => (
                  <div
                    key={item.name}
                    className={cn(
                      'bg-slate-50 border border-slate-200/80 text-center sm:text-left',
                      compact ? 'rounded px-0.5 py-0.5' : 'rounded-md sm:rounded-lg px-1 py-1 sm:px-2 sm:py-1.5'
                    )}
                  >
                    <div
                      className={cn(
                        'font-bold text-slate-800 whitespace-nowrap leading-tight',
                        compact ? 'text-[4.8px]' : 'text-[7.5px] sm:text-[11px]'
                      )}
                    >
                      {item.name}
                    </div>
                    <div
                      className={cn(
                        'font-semibold text-violet-600 tabular-nums whitespace-nowrap leading-tight',
                        compact ? 'text-[4.8px]' : 'text-[7.5px] sm:text-[11px]'
                      )}
                    >
                      {item.amount}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Row 2: AI Plan Studio + Compliance Vault */}
            <div className={cn('grid grid-cols-12', compact ? 'gap-1' : 'gap-1.5 sm:gap-3.5')}>
              <div
                className={cn(
                  'col-span-6 sm:col-span-7 bg-[#0d0e24]/95 text-white border border-white/15 shadow-[0_18px_36px_-12px_rgba(0,0,0,0.6)]',
                  compact ? 'p-1.5 rounded-md' : 'p-2 sm:p-3.5 rounded-xl sm:rounded-2xl'
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={cn(
                      'font-semibold text-white whitespace-nowrap',
                      compact ? 'text-[5px]' : 'text-[8px] sm:text-xs'
                    )}
                  >
                    {compact ? (
                      'AI Drafts'
                    ) : (
                      <>
                        <span className="sm:hidden">AI Drafts</span>
                        <span className="hidden sm:inline">Plans &amp; Proposals</span>
                      </>
                    )}
                  </span>
                  <span
                    className={cn(
                      'text-emerald-400 font-semibold shrink-0',
                      compact ? 'text-[4.8px]' : 'text-[7.5px] sm:text-[10px]'
                    )}
                  >
                    Ready
                  </span>
                </div>
                <div
                  className={cn(
                    'w-full bg-white/10 overflow-hidden',
                    compact ? 'h-1 rounded-full mt-1' : 'h-1 sm:h-1.5 rounded-full mt-1.5 sm:mt-2'
                  )}
                >
                  <div className="h-full w-full rounded-full bg-gradient-to-r from-violet-400 via-indigo-400 to-emerald-400" />
                </div>
                {!compact && (
                  <p className="mt-1.5 sm:mt-2 text-[7px] sm:text-[10px] text-slate-300 truncate">
                    <span className="sm:hidden">Funder-ready pack</span>
                    <span className="hidden sm:inline">Grant Proposals · 3-Yr Forecast · Portal Pack</span>
                  </p>
                )}
              </div>

              <div
                className={cn(
                  'col-span-6 sm:col-span-5 bg-white/[0.95] text-slate-900 border border-white/80 shadow-[0_18px_36px_-12px_rgba(12,8,48,0.5)]',
                  compact ? 'p-1.5 rounded-md' : 'p-2 sm:p-3.5 rounded-xl sm:rounded-2xl'
                )}
              >
                <div
                  className={cn(
                    'font-bold text-slate-900 whitespace-nowrap',
                    compact ? 'text-[5px]' : 'text-[8px] sm:text-xs'
                  )}
                >
                  Compliance
                </div>
                <div className={cn('flex flex-col', compact ? 'gap-0.5 mt-0.5' : 'gap-0.5 sm:gap-1 mt-1 sm:mt-1.5')}>
                  {['CIPC / NPO', 'SARS / PBO'].map((doc) => (
                    <div
                      key={doc}
                      className={cn(
                        'flex items-center gap-1 text-slate-600 font-medium whitespace-nowrap',
                        compact ? 'text-[4.5px]' : 'text-[7px] sm:text-[10px]'
                      )}
                    >
                      <Check
                        className={cn(
                          'text-emerald-600 shrink-0',
                          compact ? 'w-1.5 h-1.5' : 'w-2 h-2 sm:w-3 sm:h-3'
                        )}
                        strokeWidth={3}
                      />
                      <span>{doc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export interface HeroCtaConfig {
  label: string;
  sublabel?: string;
  href?: string;
  onClick?: () => void;
  target?: string;
  rel?: string;
  ariaLabel?: string;
}

export interface HeroBadgeConfig {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}

export interface HeroPhoneFeatureConfig {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  tag?: string;
  accent?: 'violet' | 'emerald' | 'indigo';
}

export interface CinematicHeroProps extends React.HTMLAttributes<HTMLDivElement> {
  brandName?: string;
  brandClassName?: string;
  tagline1?: string;
  tagline2?: string;
  cardHeading?: string;
  cardDescription?: React.ReactNode;
  cardCoverImage?: string;
  cardCoverNode?: React.ReactNode;
  cardCoverAlt?: string;
  cardCoverOnClick?: () => void;
  cardAspectRatio?: number;
  dockCardAtEnd?: boolean;
  metricValue?: number;
  metricSuffix?: string;
  metricLabel?: string;
  metricSublabel?: string;
  ctaHeading?: string;
  ctaDescription?: string;
  ctaFootnote?: string;
  showDitherWave?: boolean;
  phoneTitle?: string;
  phoneAvatar?: string;
  phoneHeadline1?: string;
  phoneHeadline2?: string;
  phonePreviewImage?: string;
  phonePreviewNode?: React.ReactNode;
  phonePreviewAlt?: string;
  phonePreviewTag?: string;
  phoneActionTitle?: string;
  phoneActionSubtitle?: string;
  phonePrimaryLabel?: string;
  phoneSecondaryLabel?: string;
  phoneFeatures?: [HeroPhoneFeatureConfig, HeroPhoneFeatureConfig];
  badges?: [HeroBadgeConfig, HeroBadgeConfig];
  primaryCta?: HeroCtaConfig;
  secondaryCta?: HeroCtaConfig;
  scrollDistancePx?: number;
}

const DEFAULT_BADGES: [HeroBadgeConfig, HeroBadgeConfig] = [
  {
    icon: <Landmark className="w-4 h-4 lg:w-5 lg:h-5 text-violet-300" aria-hidden="true" />,
    title: 'NYDA Micro Finance Grant',
    subtitle: 'Up to R200,000 · Youth SMME',
  },
  {
    icon: <ShieldCheck className="w-4 h-4 lg:w-5 lg:h-5 text-emerald-300" aria-hidden="true" />,
    title: 'CIPC, NPO & SARS Vault',
    subtitle: 'Stored once, reused per funder',
  },
];

const DEFAULT_PHONE_FEATURES: [HeroPhoneFeatureConfig, HeroPhoneFeatureConfig] = [
  {
    icon: <FileText className="w-4 h-4 text-violet-300" aria-hidden="true" />,
    title: 'Plans & Grant Proposals',
    subtitle: 'SMMEs, NGOs & CSI bids',
    tag: 'DRAFT',
    accent: 'violet',
  },
  {
    icon: <Building2 className="w-4 h-4 text-emerald-300" aria-hidden="true" />,
    title: '120+ SA Programmes',
    subtitle: 'Matched to your profile',
    tag: 'VAULT',
    accent: 'emerald',
  },
];

export function CinematicHero({
  brandName = 'StacFund',
  brandClassName,
  tagline1 = '120+ SA programmes.',
  tagline2 = 'One workspace.',
  cardHeading = 'From funding search to application pack.',
  cardDescription = (
    <>
      <span className="text-white font-semibold">StacFund</span> connects your saved CIPC or NPO
      records, compliance checklist, and AI drafting studios — so every new application builds on
      work you have already done.
    </>
  ),
  cardCoverImage,
  cardCoverNode,
  cardCoverAlt = 'StacFund workspace preview',
  cardCoverOnClick,
  cardAspectRatio = 1200 / 630,
  dockCardAtEnd = true,
  metricValue = 120,
  metricSuffix = '+',
  metricLabel = 'SA Programmes',
  metricSublabel = 'CIPC / NPO · SARS · Plans & Proposals · Done-for-You Forms',
  ctaHeading = "Funding shouldn't be this hard.",
  ctaDescription = "Getting application-ready shouldn't cost thousands per draft. Start free on Cadet, explore programmes you qualify for, and upgrade only when you need AI drafting or branded packs.",
  ctaFootnote,
  showDitherWave = true,
  phoneTitle = 'StacFund',
  phoneAvatar = 'SF',
  phoneHeadline1 = 'Build once.',
  phoneHeadline2 = 'Apply to more.',
  phonePreviewImage,
  phonePreviewNode,
  phonePreviewAlt = 'StacFund mobile workspace preview',
  phonePreviewTag = 'SMMES & NGOS',
  phoneActionTitle = 'Plan, Proposal & Pitch Studios',
  phoneActionSubtitle = 'Prepare packs in minutes',
  phonePrimaryLabel = 'Explore',
  phoneSecondaryLabel = 'Start Free',
  phoneFeatures = DEFAULT_PHONE_FEATURES,
  badges = DEFAULT_BADGES,
  primaryCta,
  secondaryCta,
  scrollDistancePx = 2600,
  className,
  ...props
}: CinematicHeroProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLDivElement>(null);
  const ctaContentRef = useRef<HTMLDivElement>(null);
  const mainCardRef = useRef<HTMLDivElement>(null);
  const mockupRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number>(0);

  const hasCover = Boolean(cardCoverNode || cardCoverImage);

  // 1. Viewport-aware Mouse Sheen & 3D Phone Hardware Tilt
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const handleMouseMove = (e: MouseEvent) => {
      const trackEl = trackRef.current;
      if (!trackEl) return;
      const trackRect = trackEl.getBoundingClientRect();
      // Only compute tilt/sheen while the showcase section is intersecting the viewport
      if (trackRect.bottom < 0 || trackRect.top > window.innerHeight) return;

      cancelAnimationFrame(requestRef.current);
      requestRef.current = requestAnimationFrame(() => {
        if (mainCardRef.current) {
          const rect = mainCardRef.current.getBoundingClientRect();
          const mouseX = e.clientX - rect.left;
          const mouseY = e.clientY - rect.top;
          mainCardRef.current.style.setProperty('--mouse-x', `${mouseX}px`);
          mainCardRef.current.style.setProperty('--mouse-y', `${mouseY}px`);

          if (mockupRef.current) {
            const xVal = (e.clientX / window.innerWidth - 0.5) * 2;
            const yVal = (e.clientY / window.innerHeight - 0.5) * 2;
            gsap.to(mockupRef.current, {
              rotationY: xVal * 11,
              rotationX: -yVal * 11,
              ease: 'power3.out',
              duration: 1.1,
            });
          }
        }
      });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(requestRef.current);
    };
  }, []);

  // 2. GSAP ScrollTrigger Cinematic Timeline (Native Window Scroll)
  useEffect(() => {
    const trackEl = trackRef.current;
    if (!trackEl) return;

    const getCollapsedCardMetrics = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const mobile = vw < 768;
      const headlineEl = headlineRef.current;
      const measuredHeadlineBottom =
        headlineEl && headlineEl.offsetHeight > 0
          ? headlineEl.offsetTop + headlineEl.offsetHeight
          : mobile
            ? 172
            : 244;
      const headlineGap = mobile ? 20 : 28;
      const targetTop = measuredHeadlineBottom + headlineGap;
      const bottomMargin = mobile ? 24 : 32;
      const availBelowHeadline = Math.max(150, vh - targetTop - bottomMargin);

      if (!cardAspectRatio) {
        const width = Math.round(mobile ? vw * 0.92 : vw * 0.85);
        const height = Math.round(Math.min(mobile ? vh * 0.86 : vh * 0.84, availBelowHeadline));
        return {
          width,
          height,
          initialY: Math.round(targetTop + height / 2 - vh / 2),
          borderRadius: mobile ? 24 : 36,
        };
      }
      const effectiveRatio = mobile ? Math.min(cardAspectRatio, 1.64) : cardAspectRatio;
      const maxW = vw * (mobile ? 0.92 : 0.82);
      const maxH = Math.min(vh * (mobile ? 0.72 : 0.78), availBelowHeadline);
      const width = Math.round(Math.min(maxW, maxH * effectiveRatio));
      const height = Math.round(width / effectiveRatio);
      return {
        width,
        height,
        initialY: Math.round(targetTop + height / 2 - vh / 2),
        borderRadius: mobile ? 20 : 34,
      };
    };

    const getDockedCardMetrics = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const mobile = vw < 768;
      const baseRatio = cardAspectRatio ?? 1200 / 630;
      const effectiveRatio = mobile ? Math.min(baseRatio, 1.64) : baseRatio;
      const ctaEl = ctaContentRef.current;
      const measuredCtaBottom =
        ctaEl && ctaEl.offsetHeight > 0
          ? ctaEl.offsetTop + ctaEl.offsetHeight
          : mobile
            ? Math.min(Math.max(vh * 0.48, 340), vh * 0.56)
            : Math.min(Math.max(vh * 0.44, 315), 395);
      const ctaGap = mobile ? 20 : 28;
      const topReserve = measuredCtaBottom + ctaGap;
      const bottomMargin = mobile ? 20 : 28;
      const availH = Math.max(130, vh - topReserve - bottomMargin);
      const maxW = mobile ? vw * 0.92 : Math.min(vw * 0.78, 920);
      const width = Math.min(maxW, availH * effectiveRatio);
      const height = width / effectiveRatio;
      const remainingCenterY = topReserve + availH / 2;
      const topAnchoredCenterY = topReserve + height / 2 + 8;
      const targetCenterY = mobile
        ? Math.min(remainingCenterY, topAnchoredCenterY)
        : remainingCenterY;
      return {
        width: Math.round(width),
        height: Math.round(height),
        y: Math.round(targetCenterY - vh / 2),
        borderRadius: mobile ? 16 : 24,
      };
    };

    const initialCard = getCollapsedCardMetrics();

    const ctx = gsap.context(() => {
      gsap.set('.text-track', {
        autoAlpha: 0,
        y: 56,
        scale: 0.88,
        filter: 'blur(18px)',
        rotationX: -18,
      });
      gsap.set('.text-days', {
        autoAlpha: 1,
        clipPath: 'inset(-30% 100% -30% -10%)',
      });
      gsap.set('.main-card', {
        y: initialCard.initialY,
        width: initialCard.width,
        height: initialCard.height,
        borderRadius: `${initialCard.borderRadius}px`,
        autoAlpha: 1,
      });
      if (hasCover) {
        gsap.set('.card-cover-overlay', { autoAlpha: 1, scale: 1 });
      }
      gsap.set(
        [
          '.card-left-text',
          '.card-right-text',
          '.mockup-scroll-wrapper',
          '.floating-badge',
          '.phone-widget',
        ],
        { autoAlpha: 0 }
      );
      gsap.set('.cta-wrapper', { autoAlpha: 0, scale: 0.84, filter: 'blur(26px)' });

      // Viewport-triggered Act 2 Opening Reveal (runs immediately as showcase enters below logos)
      const introTl = gsap.timeline({
        scrollTrigger: {
          trigger: trackEl,
          start: 'top 92%',
          once: true,
        },
      });
      introTl
        .to('.text-track', {
          duration: 1.35,
          autoAlpha: 1,
          y: 0,
          scale: 1,
          filter: 'blur(0px)',
          rotationX: 0,
          ease: 'expo.out',
        })
        .to(
          '.text-days',
          {
            duration: 1.15,
            clipPath: 'inset(-30% -10% -30% -10%)',
            ease: 'power4.inOut',
          },
          '-=0.8'
        )
        .set('.text-days', { clearProps: 'clipPath' });

      // Scrubbed Scroll Choreography
      const scrollTl = gsap.timeline({
        scrollTrigger: {
          trigger: trackEl,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1,
          invalidateOnRefresh: true,
        },
      });

      scrollTl
        .to(
          ['.hero-text-wrapper', '.bg-grid-theme'],
          { scale: 1.14, filter: 'blur(18px)', opacity: 0.16, ease: 'power2.inOut', duration: 1.6 },
          0
        )
        .fromTo(
          '.main-card',
          {
            y: () => getCollapsedCardMetrics().initialY,
            width: () => getCollapsedCardMetrics().width,
            height: () => getCollapsedCardMetrics().height,
            borderRadius: () => `${getCollapsedCardMetrics().borderRadius}px`,
          },
          {
            y: 0,
            width: () => getCollapsedCardMetrics().width,
            height: () => getCollapsedCardMetrics().height,
            borderRadius: () => `${getCollapsedCardMetrics().borderRadius}px`,
            ease: 'power3.inOut',
            duration: 1.6,
          },
          0
        )
        .to({}, { duration: 0.35 })
        .to(
          '.main-card',
          { width: '100%', height: '100%', borderRadius: '0px', ease: 'power3.inOut', duration: 1.4 },
          'expand'
        );

      if (hasCover) {
        scrollTl.to(
          '.card-cover-overlay',
          { autoAlpha: 0, scale: 1.05, ease: 'power2.inOut', duration: 1.05 },
          'expand'
        );
      }

      scrollTl
        .fromTo(
          '.mockup-scroll-wrapper',
          { y: 260, z: -460, rotationX: 46, rotationY: -28, autoAlpha: 0, scale: 0.62 },
          {
            y: 0,
            z: 0,
            rotationX: 0,
            rotationY: 0,
            autoAlpha: 1,
            scale: 1,
            ease: 'expo.out',
            duration: 2.2,
          },
          '-=0.75'
        )
        .fromTo(
          '.phone-widget',
          { y: 34, autoAlpha: 0, scale: 0.95 },
          { y: 0, autoAlpha: 1, scale: 1, stagger: 0.12, ease: 'back.out(1.2)', duration: 1.3 },
          '-=1.35'
        )
        .to('.progress-ring', { strokeDashoffset: 12, duration: 1.8, ease: 'power3.inOut' }, '-=1.1')
        .to(
          '.counter-val',
          { innerHTML: metricValue, snap: { innerHTML: 1 }, duration: 1.8, ease: 'expo.out' },
          '-=1.8'
        )
        .fromTo(
          '.floating-badge',
          { y: 85, autoAlpha: 0, scale: 0.75, rotationZ: -8 },
          {
            y: 0,
            autoAlpha: 1,
            scale: 1,
            rotationZ: 0,
            ease: 'back.out(1.4)',
            duration: 1.35,
            stagger: 0.18,
          },
          '-=1.7'
        )
        .fromTo(
          '.card-left-text',
          { x: -45, autoAlpha: 0 },
          { x: 0, autoAlpha: 1, ease: 'power4.out', duration: 1.3 },
          '-=1.3'
        )
        .fromTo(
          '.card-right-text',
          { x: 45, autoAlpha: 0, scale: 0.84 },
          { x: 0, autoAlpha: 1, scale: 1, ease: 'expo.out', duration: 1.3 },
          '<'
        )
        .to({}, { duration: 1.8 })
        .set('.hero-text-wrapper', { autoAlpha: 0 })
        .set('.cta-wrapper', { autoAlpha: 1 })
        .to({}, { duration: 0.9 })
        // GPU-safe outro: separate backdrop-filter floating badges from Z translation
        .to(
          ['.mockup-scroll-wrapper', '.card-left-text', '.card-right-text'],
          { scale: 0.9, y: -36, z: -180, autoAlpha: 0, ease: 'power3.in', duration: 1.1, stagger: 0.05 },
          'outro'
        )
        .to(
          '.floating-badge',
          { scale: 0.9, y: -36, autoAlpha: 0, ease: 'power3.in', duration: 1.1, stagger: 0.05 },
          'outro'
        )
        .to(
          '.main-card',
          {
            width: () =>
              dockCardAtEnd ? getDockedCardMetrics().width : getCollapsedCardMetrics().width,
            height: () =>
              dockCardAtEnd ? getDockedCardMetrics().height : getCollapsedCardMetrics().height,
            y: () => (dockCardAtEnd ? getDockedCardMetrics().y : 0),
            borderRadius: () =>
              `${dockCardAtEnd ? getDockedCardMetrics().borderRadius : getCollapsedCardMetrics().borderRadius}px`,
            ease: 'expo.inOut',
            duration: 1.65,
          },
          'pullback'
        );

      if (hasCover) {
        scrollTl.to(
          '.card-cover-overlay',
          { autoAlpha: 1, scale: 1, ease: 'power2.inOut', duration: 1.2 },
          'pullback+=0.2'
        );
      }

      scrollTl.to(
        '.cta-wrapper',
        { scale: 1, filter: 'blur(0px)', ease: 'expo.inOut', duration: 1.65 },
        'pullback'
      );

      if (dockCardAtEnd) {
        scrollTl.to({}, { duration: 0.65 });
      } else {
        scrollTl
          .to({}, { duration: 0.35 })
          .to('.main-card', { y: -window.innerHeight - 280, ease: 'power3.in', duration: 1.4 });
      }
    }, trackRef);

    let isMounted = true;
    const rafId = requestAnimationFrame(() => ScrollTrigger.refresh());
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(() => {
        if (isMounted) ScrollTrigger.refresh();
      });
    }
    return () => {
      isMounted = false;
      cancelAnimationFrame(rafId);
      ctx.revert();
    };
  }, [metricValue, scrollDistancePx, hasCover, cardAspectRatio, dockCardAtEnd]);

  const handlePrimaryClick = () => {
    primaryCta?.onClick?.();
  };

  const handleSecondaryClick = () => {
    secondaryCta?.onClick?.();
  };

  const coverVisual = cardCoverNode ?? (
    cardCoverImage ? (
      <img
        src={cardCoverImage}
        alt={cardCoverAlt}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover"
      />
    ) : null
  );

  const phoneVisual = phonePreviewNode ?? (
    phonePreviewImage ? (
      <img
        src={phonePreviewImage}
        alt={phonePreviewAlt}
        referrerPolicy="no-referrer"
        className="w-full aspect-[16/9] object-cover"
      />
    ) : null
  );

  return (
    <div
      ref={trackRef}
      className={cn('sf-cinematic relative w-full bg-[#f4f6fa] dark:bg-[#050510]', className)}
      style={{ height: `calc(100vh + ${scrollDistancePx}px)` }}
      {...props}
    >
      <div
        ref={containerRef}
        className="sticky top-0 w-full h-screen overflow-hidden flex items-center justify-center bg-[#f4f6fa] dark:bg-[#050510] text-slate-950 dark:text-white antialiased"
        style={{ perspective: '1500px' }}
      >
        <style dangerouslySetInnerHTML={{ __html: INJECTED_STYLES }} />
        <div className="film-grain" aria-hidden="true" />
        <div
          className="bg-grid-theme absolute inset-0 z-0 pointer-events-none opacity-65"
          aria-hidden="true"
        />

        {/* BACKGROUND LAYER 1: Act 2 Opening Statement */}
        <div
          ref={headlineRef}
          className="hero-text-wrapper absolute top-3 sm:top-6 md:top-8 left-0 right-0 z-10 flex flex-col items-center justify-center text-center w-full px-4 py-2 sm:py-3 will-change-transform"
        >
          <h2 className="text-track gsap-reveal text-3d-matte text-4xl sm:text-6xl md:text-7xl lg:text-[5.5rem] font-bold tracking-tight text-balance mb-2 px-6 py-4 -my-4">
            {tagline1}
          </h2>
          <h2 className="text-days gsap-reveal text-silver-matte text-4xl sm:text-6xl md:text-7xl lg:text-[5.5rem] font-extrabold tracking-tighter text-balance px-8 py-6 -my-6">
            {tagline2}
          </h2>
        </div>

        {/* BACKGROUND LAYER 2: Violet-Indigo Halftone Dither-Wave Finale */}
        <div
          className={cn(
            'cta-wrapper absolute z-10 flex flex-col items-center text-center w-full gsap-reveal pointer-events-auto will-change-transform',
            showDitherWave ? 'inset-0' : 'justify-center px-4 py-12'
          )}
        >
          {(() => {
            const ctaInner = (
              <>
                <h2
                  className={cn(
                    'max-w-4xl font-bold tracking-tight text-balance',
                    dockCardAtEnd
                      ? 'px-2 text-[1.85rem] leading-[1.08] sm:text-5xl lg:text-6xl mb-2.5 sm:mb-3'
                      : 'px-6 py-4 -my-4 text-4xl md:text-6xl lg:text-7xl mb-5',
                    showDitherWave
                      ? 'text-white drop-shadow-[0_10px_28px_rgba(0,0,0,0.4)]'
                      : 'text-silver-matte'
                  )}
                >
                  {ctaHeading}
                </h2>
                <p
                  className={cn(
                    'max-w-md sm:max-w-xl mx-auto font-normal leading-relaxed text-pretty',
                    dockCardAtEnd
                      ? 'text-[13.5px] sm:text-base md:text-lg mb-4 sm:mb-6'
                      : 'text-lg md:text-xl mb-10',
                    showDitherWave
                      ? 'text-indigo-100/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.28)]'
                      : 'text-slate-300 mb-12'
                  )}
                >
                  {ctaDescription}
                </p>
                <div className="dh-dbutton-row">
                  <DitherButton
                    onClick={handlePrimaryClick}
                    aria-label={primaryCta?.ariaLabel ?? primaryCta?.label ?? 'Start Free Account'}
                  >
                    {primaryCta?.label ?? 'Start Free Account'}
                  </DitherButton>
                  <DitherButton
                    quiet
                    onClick={handleSecondaryClick}
                    aria-label={secondaryCta?.ariaLabel ?? secondaryCta?.label ?? 'Explore SA Funding'}
                  >
                    {secondaryCta?.label ?? 'Explore SA Funding'}
                  </DitherButton>
                </div>
                {ctaFootnote && (
                  <p className="mt-3 sm:mt-4 text-[11px] sm:text-xs font-medium text-indigo-100/75 max-w-lg text-balance">
                    {ctaFootnote}
                  </p>
                )}
              </>
            );
            return showDitherWave ? (
              <DitherWave
                contentRef={ctaContentRef}
                className={dockCardAtEnd ? 'dh-wave--docked' : undefined}
              >
                {ctaInner}
              </DitherWave>
            ) : (
              <div ref={ctaContentRef} className="flex flex-col items-center">
                {ctaInner}
              </div>
            );
          })()}
        </div>

        {/* FOREGROUND LAYER: Physical Midnight-Indigo Card & 3D Mobile Stage */}
        <div
          className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
          style={{ perspective: '1500px' }}
        >
          <div
            ref={mainCardRef}
            className={cn(
              'main-card premium-depth-card relative overflow-hidden gsap-reveal flex items-center justify-center pointer-events-auto',
              !cardAspectRatio && 'w-[92vw] md:w-[85vw] h-[86vh] md:h-[84vh] rounded-[28px] md:rounded-[38px]'
            )}
          >
            <div className="card-sheen" aria-hidden="true" />

            {hasCover && (
              <div className="card-cover-overlay absolute inset-0 z-30 bg-[#0d0d26] overflow-hidden ring-1 ring-white/15">
                {cardCoverOnClick ? (
                  <button
                    type="button"
                    onClick={cardCoverOnClick}
                    aria-label={cardCoverAlt}
                    className="group relative block w-full h-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-violet-300"
                  >
                    {coverVisual}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-white/10 transition-opacity duration-200 group-hover:opacity-80" />
                  </button>
                ) : (
                  <>
                    {coverVisual}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-white/10" />
                  </>
                )}
              </div>
            )}

            {/* DYNAMIC 3-COLUMN STAGE */}
            <div className="relative w-full h-full max-w-7xl mx-auto px-4 lg:px-12 flex flex-col justify-evenly lg:grid lg:grid-cols-3 items-center lg:gap-8 z-10 py-6 lg:py-0">
              {/* 1. TOP (Mobile) / RIGHT (Desktop): MONUMENTAL WORDMARK */}
              <div className="card-right-text gsap-reveal order-1 lg:order-3 flex justify-center lg:justify-end z-20 w-full">
                <h2
                  className={cn(
                    'font-black uppercase tracking-tighter text-card-silver-matte lg:mt-0 whitespace-nowrap',
                    brandName.length > 8
                      ? 'text-4xl md:text-5xl lg:text-[3.5rem] xl:text-[4.25rem]'
                      : 'text-5xl sm:text-6xl md:text-[5.5rem] lg:text-[6.25rem] xl:text-[7rem]',
                    brandClassName
                  )}
                >
                  {brandName}
                </h2>
              </div>

              {/* 2. MIDDLE (Mobile) / CENTER (Desktop): 3D IPHONE HARDWARE MOCKUP */}
              <div
                className="mockup-scroll-wrapper order-2 lg:order-2 relative w-full h-[380px] lg:h-[600px] flex items-center justify-center z-10"
                style={{ perspective: '1000px' }}
              >
                <div className="relative w-full h-full flex items-center justify-center transform scale-[0.65] md:scale-[0.85] lg:scale-100">
                  <div
                    ref={mockupRef}
                    className="relative w-[280px] h-[580px] rounded-[3rem] iphone-bezel flex flex-col will-change-transform"
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    {/* Physical side buttons */}
                    <div
                      className="absolute top-[120px] -left-[3px] w-[3px] h-[25px] hardware-btn rounded-l-md z-0"
                      aria-hidden="true"
                    />
                    <div
                      className="absolute top-[160px] -left-[3px] w-[3px] h-[45px] hardware-btn rounded-l-md z-0"
                      aria-hidden="true"
                    />
                    <div
                      className="absolute top-[220px] -left-[3px] w-[3px] h-[45px] hardware-btn rounded-l-md z-0"
                      aria-hidden="true"
                    />
                    <div
                      className="absolute top-[170px] -right-[3px] w-[3px] h-[70px] hardware-btn rounded-r-md z-0 scale-x-[-1]"
                      aria-hidden="true"
                    />

                    {/* Phone Screen */}
                    <div className="absolute inset-[7px] bg-[#070917] rounded-[2.5rem] overflow-hidden shadow-[inset_0_0_15px_rgba(0,0,0,1)] text-white z-10">
                      <div
                        className="absolute inset-0 screen-glare z-40 pointer-events-none"
                        aria-hidden="true"
                      />

                      {/* Dynamic Island camera capsule */}
                      <div className="absolute top-[6px] left-1/2 -translate-x-1/2 w-[96px] h-[26px] bg-black rounded-full z-50 flex items-center justify-end px-3 shadow-[inset_0_-1px_2px_rgba(255,255,255,0.1)]">
                        <div className="w-2 h-2 rounded-full bg-[#151728] ring-1 ring-white/10" />
                      </div>

                      <DitherWave className="dh-wave--phone" />

                      <div className="relative z-10 w-full h-full pt-11 px-3.5 pb-6 flex flex-col justify-between">
                        <div>
                          {/* App top row */}
                          <div className="phone-widget flex items-center justify-between mb-2.5">
                            <div className="flex items-center gap-1.5">
                              <img
                                src="/icon.png?v=2"
                                alt=""
                                aria-hidden="true"
                                className="h-5 w-auto shrink-0 object-contain"
                              />
                              <span className="text-[12px] font-semibold tracking-tight text-white">
                                {phoneTitle}
                              </span>
                            </div>
                            <span className="px-2 py-0.5 rounded-md bg-white/15 border border-white/20 text-[8.5px] font-semibold tracking-wider text-white backdrop-blur-md">
                              {phoneAvatar}
                            </span>
                          </div>

                          {/* Mini hero statement */}
                          <div className="phone-widget mb-2.5">
                            <p className="text-[19px] leading-[1.06] font-semibold tracking-[-0.03em] text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.3)]">
                              {phoneHeadline1}
                              <br />
                              {phoneHeadline2}
                            </p>
                            <p className="text-[9px] text-indigo-100/85 mt-1 leading-snug">
                              {metricSublabel}
                            </p>
                            <div className="flex items-center gap-1.5 mt-2.5">
                              <DitherButton
                                onClick={handleSecondaryClick}
                                className="dh-dbutton--sm"
                              >
                                {phonePrimaryLabel}
                              </DitherButton>
                              <DitherButton
                                quiet
                                arrow={false}
                                onClick={handlePrimaryClick}
                                className="dh-dbutton--sm"
                              >
                                {phoneSecondaryLabel}
                              </DitherButton>
                            </div>
                          </div>

                          {/* Scaled live StacFund workspace preview inside phone */}
                          {phoneVisual && (
                            <div className="phone-widget rounded-2xl overflow-hidden border border-white/[0.12] bg-[#0c0d22] shadow-[0_18px_36px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.12)]">
                              <div className="h-4 px-2.5 flex items-center justify-between border-b border-white/[0.06] bg-white/[0.03]">
                                <div className="flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-white/20" />
                                  <span className="w-1.5 h-1.5 rounded-full bg-white/20" />
                                  <span className="w-1.5 h-1.5 rounded-full bg-white/20" />
                                </div>
                                <span className="text-[7.5px] text-white/50 tracking-wide">
                                  {phoneTitle} Workspace
                                </span>
                                <span className="text-[7px] font-semibold text-emerald-300">SA</span>
                              </div>
                              <div className="w-full aspect-[16/9]">{phoneVisual}</div>
                            </div>
                          )}
                        </div>

                        {/* Animated Readiness Ring & Action Row */}
                        <div className="space-y-2 pb-1">
                          <div className="phone-widget rounded-xl border border-white/[0.1] bg-white/[0.04] px-2.5 py-2 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="relative w-9 h-9 shrink-0 flex items-center justify-center">
                                <svg className="w-9 h-9" viewBox="0 0 48 48" aria-hidden="true">
                                  <circle
                                    cx="24"
                                    cy="24"
                                    r="19"
                                    fill="none"
                                    stroke="rgba(255,255,255,0.08)"
                                    strokeWidth="4.5"
                                  />
                                  <circle
                                    className="progress-ring"
                                    cx="24"
                                    cy="24"
                                    r="19"
                                    fill="none"
                                    stroke="#8b5cf6"
                                    strokeWidth="4.5"
                                  />
                                </svg>
                                <span className="absolute text-[9.5px] font-bold tracking-tight text-white tabular-nums">
                                  <span className="counter-val">0</span>
                                  {metricSuffix}
                                </span>
                              </div>
                              <div className="min-w-0">
                                <p className="text-[10.5px] font-semibold text-white truncate leading-tight">
                                  {metricLabel}
                                </p>
                                <p className="text-[8.5px] text-indigo-200/70 truncate mt-0.5">
                                  {phonePreviewTag}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {phoneFeatures.map((feat, idx) =>
                                feat.tag ? (
                                  <span
                                    key={idx}
                                    className="px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/10 text-[7.5px] font-semibold tracking-wider text-indigo-200/90"
                                  >
                                    {feat.tag}
                                  </span>
                                ) : null
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={handlePrimaryClick}
                            className="phone-widget w-full text-left rounded-xl border border-white/[0.1] bg-gradient-to-b from-white/[0.06] to-white/[0.02] px-2.5 py-2 flex items-center justify-between gap-2 hover:border-violet-400/45 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="dh-phone-swatch w-7 h-7 rounded-lg border border-white/25 shrink-0 shadow-[0_4px_12px_rgba(124,92,255,0.45)] flex items-center justify-center">
                                <Layers className="w-3.5 h-3.5 text-white" aria-hidden="true" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-[10.5px] font-semibold text-white truncate leading-tight">
                                  {phoneActionTitle}
                                </p>
                                <p className="text-[8.5px] text-slate-400 truncate mt-0.5">
                                  {phoneActionSubtitle}
                                </p>
                              </div>
                            </div>
                            <ArrowUpRight
                              className="w-3.5 h-3.5 text-white/50 shrink-0"
                              aria-hidden="true"
                            />
                          </button>
                        </div>

                        {/* Home indicator */}
                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[108px] h-[4px] bg-white/20 rounded-full" />
                      </div>
                    </div>
                  </div>

                  {/* Floating Glass Milestone Badges */}
                  <div className="floating-badge absolute flex top-10 lg:top-14 left-[-12px] sm:left-[-70px] lg:left-[-135px] floating-ui-badge rounded-xl lg:rounded-2xl p-2.5 lg:p-3.5 items-center gap-3 z-30">
                    <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-xl bg-gradient-to-br from-violet-400/25 via-indigo-500/10 to-transparent flex items-center justify-center border border-violet-400/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.22),0_8px_16px_rgba(0,0,0,0.4)] shrink-0">
                      {badges[0].icon}
                    </div>
                    <div>
                      <p className="text-white text-xs lg:text-sm font-bold tracking-tight whitespace-nowrap">
                        {badges[0].title}
                      </p>
                      <p className="text-indigo-200/70 text-[10px] lg:text-xs font-medium whitespace-nowrap">
                        {badges[0].subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="floating-badge absolute flex bottom-10 lg:bottom-16 right-[-12px] sm:right-[-70px] lg:right-[-135px] floating-ui-badge rounded-xl lg:rounded-2xl p-2.5 lg:p-3.5 items-center gap-3 z-30">
                    <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-xl bg-gradient-to-br from-emerald-400/25 via-teal-500/10 to-transparent flex items-center justify-center border border-emerald-400/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.22),0_8px_16px_rgba(0,0,0,0.4)] shrink-0">
                      {badges[1].icon}
                    </div>
                    <div>
                      <p className="text-white text-xs lg:text-sm font-bold tracking-tight whitespace-nowrap">
                        {badges[1].title}
                      </p>
                      <p className="text-indigo-200/70 text-[10px] lg:text-xs font-medium whitespace-nowrap">
                        {badges[1].subtitle}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. BOTTOM (Mobile) / LEFT (Desktop): STORY COPY */}
              <div className="card-left-text gsap-reveal order-3 lg:order-1 flex flex-col justify-center text-center lg:text-left z-20 w-full lg:max-w-none px-4 lg:px-0">
                <h3 className="text-white text-2xl md:text-3xl lg:text-4xl font-bold text-balance mb-0 lg:mb-5 tracking-tight">
                  {cardHeading}
                </h3>
                <p className="hidden md:block text-indigo-100/75 text-sm md:text-base lg:text-lg font-normal leading-relaxed mx-auto lg:mx-0 max-w-sm lg:max-w-none">
                  {cardDescription}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export { Briefcase };
export default CinematicHero;
