// components/CinematicHero.tsx
import React, { useEffect, useId, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDown,
  ArrowRight,
  Banknote,
  FileCheck2,
  FileText,
  Presentation,
  Search,
} from 'lucide-react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

const CINEMATIC_HERO_STYLES = `
  .sf-gsap-reveal { visibility: hidden; }

  .sf-film-grain {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 40;
    opacity: 0.045;
    mix-blend-mode: overlay;
    background: url('data:image/svg+xml;utf8,<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><filter id="noiseFilter"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(%23noiseFilter)"/></svg>');
  }

  .sf-grid-backdrop {
    background-size: 64px 64px;
    background-image:
      linear-gradient(to right, hsl(var(--foreground) / 0.055) 1px, transparent 1px),
      linear-gradient(to bottom, hsl(var(--foreground) / 0.055) 1px, transparent 1px);
    mask-image: radial-gradient(ellipse at center, black 0%, transparent 72%);
    -webkit-mask-image: radial-gradient(ellipse at center, black 0%, transparent 72%);
  }

  .sf-text-3d-matte {
    color: hsl(var(--foreground));
    text-shadow:
      0 10px 30px rgba(139, 92, 246, 0.24),
      0 2px 6px rgba(0, 0, 0, 0.65);
  }

  .sf-text-violet-matte {
    background: linear-gradient(180deg, #f5f3ff 0%, #c4b5fd 55%, #818cf8 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    transform: translateZ(0);
    filter:
      drop-shadow(0px 10px 24px rgba(139, 92, 246, 0.25))
      drop-shadow(0px 2px 4px rgba(0, 0, 0, 0.5));
  }

  .sf-text-card-silver {
    background: linear-gradient(180deg, #ffffff 0%, #c4b5fd 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    transform: translateZ(0);
    filter:
      drop-shadow(0px 12px 24px rgba(0, 0, 0, 0.8))
      drop-shadow(0px 4px 8px rgba(0, 0, 0, 0.6));
  }

  /* Deep Physical Violet-Obsidian Card with Dynamic Mouse Lighting */
  .sf-depth-card {
    background:
      radial-gradient(circle at 18% 12%, rgba(139, 92, 246, 0.28), transparent 46%),
      radial-gradient(circle at 84% 86%, rgba(16, 185, 129, 0.14), transparent 44%),
      linear-gradient(145deg, #21124e 0%, #100d28 52%, #060714 100%);
    box-shadow:
      0 40px 100px -20px rgba(0, 0, 0, 0.92),
      0 20px 40px -20px rgba(10, 5, 30, 0.85),
      inset 0 1px 2px rgba(221, 214, 254, 0.22),
      inset 0 -2px 4px rgba(0, 0, 0, 0.8);
    border: 1px solid rgba(196, 181, 253, 0.12);
    position: relative;
  }

  .sf-card-sheen {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    z-index: 40;
    background: radial-gradient(
      760px circle at var(--mouse-x, 50%) var(--mouse-y, 50%),
      rgba(196, 181, 253, 0.09) 0%,
      transparent 42%
    );
    mix-blend-mode: screen;
    transition: opacity 0.3s ease;
  }

  /* Realistic iPhone Hardware Bezel */
  .sf-iphone-bezel {
    background-color: #111119;
    box-shadow:
      inset 0 0 0 2px #525266,
      inset 0 0 0 7px #04040a,
      0 40px 80px -15px rgba(0, 0, 0, 0.92),
      0 15px 28px -5px rgba(15, 10, 40, 0.75);
    transform-style: preserve-3d;
  }

  .sf-hardware-btn {
    background: linear-gradient(90deg, #4b4b5c 0%, #181822 100%);
    box-shadow:
      -2px 0 5px rgba(0, 0, 0, 0.8),
      inset -1px 0 1px rgba(255, 255, 255, 0.14),
      inset 1px 0 2px rgba(0, 0, 0, 0.8);
  }

  .sf-screen-glare {
    background: linear-gradient(112deg, rgba(255, 255, 255, 0.07) 0%, rgba(255, 255, 255, 0) 44%);
  }

  .sf-widget-depth {
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.055) 0%, rgba(255, 255, 255, 0.015) 100%);
    box-shadow:
      0 10px 22px rgba(0, 0, 0, 0.36),
      inset 0 1px 1px rgba(255, 255, 255, 0.08),
      inset 0 -1px 1px rgba(0, 0, 0, 0.55);
    border: 1px solid rgba(255, 255, 255, 0.08);
  }

  .sf-floating-badge {
    background: linear-gradient(135deg, rgba(20, 18, 44, 0.82) 0%, rgba(10, 10, 26, 0.72) 100%);
    backdrop-filter: blur(22px);
    -webkit-backdrop-filter: blur(22px);
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
    transform: translateZ(0);
    -webkit-transform: translateZ(0);
    isolation: isolate;
    box-shadow:
      0 0 0 1px rgba(196, 181, 253, 0.16),
      0 24px 48px -12px rgba(0, 0, 0, 0.82),
      inset 0 1px 1px rgba(255, 255, 255, 0.16),
      inset 0 -1px 1px rgba(0, 0, 0, 0.5);
  }

  .sf-progress-ring {
    transform: rotate(-90deg);
    transform-origin: center;
    stroke-dasharray: 120;
    stroke-dashoffset: 120;
    stroke-linecap: round;
  }

  /* Desktop Dither Wave Backdrop (StacFund Violet / Indigo / Obsidian) */
  .sf-wave {
    --sf-wave-colour: #7c3aed;
    --sf-wave-indigo: #4f46e5;
    --sf-bg: #050510;
    position: relative;
    overflow: hidden;
    width: 100%;
    height: 100%;
    background:
      radial-gradient(ellipse 68% 45% at 50% 95%, rgba(16, 185, 129, 0.12), transparent 70%),
      var(--sf-bg);
    color: #fff;
  }

  .sf-wave-art {
    position: absolute;
    inset: 0 0 auto;
    width: 100%;
    height: max(740px, 58vw);
    pointer-events: none;
  }

  .sf-wave-content {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    height: 100%;
    padding: 5.5rem 1.5rem 2rem;
  }

  .sf-wave-deep,
  .sf-wave-top {
    stop-color: color-mix(in srgb, var(--sf-wave-colour) 76%, #050510);
    fill: color-mix(in srgb, var(--sf-wave-colour) 76%, #050510);
  }

  .sf-wave-mid {
    stop-color: var(--sf-wave-indigo);
  }

  .sf-wave-pale {
    stop-color: color-mix(in srgb, var(--sf-wave-colour) 48%, var(--sf-bg));
  }

  .sf-wave-foam {
    fill: color-mix(in srgb, var(--sf-wave-indigo) 26%, var(--sf-bg));
  }

  @keyframes sf-wave-tide {
    from { transform: translate3d(0, -6px, 0); }
    to { transform: translate3d(0, 20px, 0); }
  }

  .sf-wave-tide {
    animation: sf-wave-tide 7.5s ease-in-out infinite alternate;
    will-change: transform;
  }

  .sf-wave-tide--slow {
    animation-duration: 9.5s;
    animation-delay: -3s;
  }

  @media (prefers-reduced-motion: reduce) {
    .sf-wave-tide { animation: none; }
  }

  /* StacFund Dither-Hover CTA Buttons */
  @property --sf-dbutton-from {
    syntax: "<percentage>";
    inherits: true;
    initial-value: 58%;
  }

  .sf-dbutton {
    --sf-dbutton-colour: #7c3aed;
    --sf-dbutton-dots: color-mix(in oklab, var(--sf-dbutton-colour) 58%, #090518);
    --sf-dbutton-from: 58%;
    position: relative;
    isolation: isolate;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.65rem;
    min-height: 48px;
    padding: 0.75rem 1.5rem;
    overflow: hidden;
    border: 0;
    border-radius: 0.875rem;
    background: linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%);
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.25),
      0 12px 30px -6px rgba(124, 58, 237, 0.55);
    color: #ffffff;
    font-size: 0.95rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    white-space: nowrap;
    cursor: pointer;
    transition:
      --sf-dbutton-from 650ms cubic-bezier(0.16, 1, 0.3, 1),
      transform 160ms cubic-bezier(0.16, 1, 0.3, 1),
      box-shadow 180ms ease;
  }

  .sf-dbutton::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    background: var(--sf-dbutton-dots);
    -webkit-mask-image:
      radial-gradient(circle, #000 0.085em, transparent 0.11em),
      linear-gradient(90deg, transparent var(--sf-dbutton-from), #000 calc(var(--sf-dbutton-from) + 55%));
    mask-image:
      radial-gradient(circle, #000 0.085em, transparent 0.11em),
      linear-gradient(90deg, transparent var(--sf-dbutton-from), #000 calc(var(--sf-dbutton-from) + 55%));
    -webkit-mask-size: 0.3em 0.3em, auto;
    mask-size: 0.3em 0.3em, auto;
    -webkit-mask-composite: source-in;
    mask-composite: intersect;
  }

  .sf-dbutton svg {
    transition: transform 200ms cubic-bezier(0.16, 1, 0.3, 1);
  }

  .sf-dbutton:active {
    transform: scale(0.98);
  }

  .sf-dbutton:focus-visible {
    outline: 2px solid #c4b5fd;
    outline-offset: 3px;
  }

  @media (hover: hover) {
    .sf-dbutton:hover {
      --sf-dbutton-from: 8%;
      box-shadow:
        inset 0 0 0 1px rgba(255, 255, 255, 0.35),
        0 16px 36px -6px rgba(139, 92, 246, 0.65);
    }
    .sf-dbutton:hover .sf-btn-arrow {
      transform: translateX(0.22rem);
    }
  }

  .sf-dbutton[data-quiet] {
    --sf-dbutton-dots: rgba(139, 92, 246, 0.25);
    background: rgba(255, 255, 255, 0.06);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.16),
      0 10px 26px -8px rgba(0, 0, 0, 0.45);
    color: #f8fafc;
  }

  @media (prefers-reduced-motion: reduce) {
    .sf-dbutton,
    .sf-dbutton svg {
      transition: none;
    }
  }
`;

const WAVE_PATH =
  'M-200 -60H1480V250C1380 215 1150 200 1040 250C960 290 940 330 860 350C700 395 560 400 420 360C280 320 120 300 -200 340Z';
const FOAM_PATH =
  'M-200 -60H1480V282C1380 247 1150 232 1040 282C960 322 940 362 860 382C700 427 560 432 420 392C280 352 120 332 -200 372Z';
const SOLID_PATH =
  'M-200 -60H1480V140C1380 105 1150 90 1040 140C960 180 940 220 860 240C700 285 560 290 420 250C280 210 120 190 -200 230Z';

function StacFundDitherWave({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const seaId = `sf-sea-${uid}`;
  const dotsId = `sf-dots-${uid}`;
  const ditherId = `sf-dither-${uid}`;
  const softId = `sf-soft-${uid}`;
  const gridId = `sf-grid-${uid}`;
  const seaMaskId = `sf-sea-mask-${uid}`;
  const foamMaskId = `sf-foam-mask-${uid}`;

  return (
    <div className={cn('sf-wave', className)}>
      <svg
        className="sf-wave-art"
        viewBox="0 0 1280 760"
        preserveAspectRatio="xMidYMin slice"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={seaId} x1="0" y1="0" x2="0" y2="660" gradientUnits="userSpaceOnUse">
            <stop className="sf-wave-deep" offset="0" />
            <stop className="sf-wave-mid" offset=".52" />
            <stop className="sf-wave-pale" offset="1" />
          </linearGradient>
          <pattern id={dotsId} width="5" height="5" patternUnits="userSpaceOnUse">
            <rect width="3.5" height="3.5" fill="#fff" />
          </pattern>
          <filter
            id={ditherId}
            x="-10%"
            y="-20%"
            width="120%"
            height="180%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceAlpha" stdDeviation="28" result="blur" />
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
              <path filter={`url(#${ditherId})`} fill="#fff" d={WAVE_PATH} />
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
              <path filter={`url(#${ditherId})`} fill="#fff" d={FOAM_PATH} />
            </g>
          </mask>
        </defs>
        <rect className="sf-wave-top" width="1280" height="190" />
        <g transform="translate(0 90)">
          <rect
            className="sf-wave-foam sf-wave-tide sf-wave-tide--slow"
            width="1280"
            height="660"
            mask={`url(#${foamMaskId})`}
          />
          <rect
            className="sf-wave-tide"
            width="1280"
            height="660"
            fill={`url(#${seaId})`}
            mask={`url(#${seaMaskId})`}
          />
          <path
            className="sf-wave-tide"
            filter={`url(#${softId})`}
            fill={`url(#${seaId})`}
            d={SOLID_PATH}
          />
        </g>
      </svg>
      <div className="sf-wave-content">{children}</div>
    </div>
  );
}

interface DitherActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  quiet?: boolean;
  showArrow?: boolean;
}

function DitherActionButton({
  children,
  quiet = false,
  showArrow = true,
  className,
  ...props
}: DitherActionButtonProps) {
  return (
    <button
      type="button"
      className={cn('sf-dbutton', className)}
      data-quiet={quiet ? '' : undefined}
      {...props}
    >
      {children}
      {showArrow && <ArrowRight className="w-4 h-4 sf-btn-arrow shrink-0" aria-hidden="true" />}
    </button>
  );
}

export interface StacFundCinematicHeroProps {
  onGetStarted: () => void;
  onSearchFunding: (initialQuery?: string) => void;
  scrollDistanceDesktopPx?: number;
  scrollDistanceMobilePx?: number;
}

export const CinematicHero: React.FC<StacFundCinematicHeroProps> = ({
  onGetStarted,
  onSearchFunding,
  scrollDistanceDesktopPx = 2400,
  scrollDistanceMobilePx = 1500,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const mainCardRef = useRef<HTMLDivElement>(null);
  const mockupRef = useRef<HTMLDivElement>(null);
  const counterSpanRef = useRef<HTMLSpanElement>(null);
  const rafRef = useRef<number>(0);

  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 768px)').matches : true
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const desktopMq = window.matchMedia('(min-width: 768px)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');

    const onDesktopChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    const onMotionChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);

    setIsDesktop(desktopMq.matches);
    setPrefersReducedMotion(motionMq.matches);

    desktopMq.addEventListener('change', onDesktopChange);
    motionMq.addEventListener('change', onMotionChange);
    return () => {
      desktopMq.removeEventListener('change', onDesktopChange);
      motionMq.removeEventListener('change', onMotionChange);
    };
  }, []);

  const scrollDistancePx = isDesktop ? scrollDistanceDesktopPx : scrollDistanceMobilePx;

  // Desktop-only mouse sheen + subtle 3D phone parallax
  useEffect(() => {
    if (!isDesktop || prefersReducedMotion) return;

    const handleMouseMove = (e: MouseEvent) => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        if (mainCardRef.current) {
          const rect = mainCardRef.current.getBoundingClientRect();
          mainCardRef.current.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
          mainCardRef.current.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);

          if (mockupRef.current && window.scrollY <= scrollDistancePx + window.innerHeight) {
            const xVal = (e.clientX / window.innerWidth - 0.5) * 2;
            const yVal = (e.clientY / window.innerHeight - 0.5) * 2;
            gsap.to(mockupRef.current, {
              rotationY: xVal * 10,
              rotationX: -yVal * 10,
              ease: 'power3.out',
              duration: 1.0,
              overwrite: 'auto',
            });
          }
        }
      });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(rafRef.current);
    };
  }, [isDesktop, prefersReducedMotion, scrollDistancePx]);

  // Compact GSAP ScrollTrigger choreography
  useEffect(() => {
    if (prefersReducedMotion || !trackRef.current) return;

    const getCollapsedCardMetrics = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const mobile = vw < 768;
      return {
        width: Math.round(mobile ? vw * 0.92 : Math.min(vw * 0.86, 1280)),
        height: Math.round(mobile ? vh * 0.82 : vh * 0.84),
        borderRadius: mobile ? 28 : 36,
      };
    };

    const initialCard = getCollapsedCardMetrics();
    const counterProxy = { value: 0 };

    const ctx = gsap.context(() => {
      gsap.set('.sf-hero-intro-line-1', { autoAlpha: 0, y: 28, scale: 0.96 });
      gsap.set('.sf-hero-intro-line-2', { autoAlpha: 0, y: 28, scale: 0.96 });
      gsap.set('.sf-hero-intro-sub', { autoAlpha: 0, y: 20 });
      gsap.set('.sf-main-card', {
        y: window.innerHeight + 140,
        width: initialCard.width,
        height: initialCard.height,
        borderRadius: `${initialCard.borderRadius}px`,
        autoAlpha: 1,
      });
      gsap.set(
        [
          '.sf-card-left-text',
          '.sf-card-right-text',
          '.sf-mockup-scroll-wrapper',
          '.sf-floating-badge-item',
          '.sf-phone-widget',
        ],
        { autoAlpha: 0 }
      );
      gsap.set('.sf-cta-wrapper', { autoAlpha: 0, scale: 0.92, filter: 'blur(16px)' });

      // Crisp arrival intro (fast so Frame 1 CTAs are immediately usable)
      const introTl = gsap.timeline({ delay: 0.08 });
      introTl
        .to('.sf-hero-intro-line-1', {
          duration: 0.75,
          autoAlpha: 1,
          y: 0,
          scale: 1,
          ease: 'expo.out',
        })
        .to(
          '.sf-hero-intro-line-2',
          {
            duration: 0.75,
            autoAlpha: 1,
            y: 0,
            scale: 1,
            ease: 'expo.out',
          },
          '-=0.52'
        )
        .to(
          '.sf-hero-intro-sub',
          {
            duration: 0.65,
            autoAlpha: 1,
            y: 0,
            ease: 'power3.out',
          },
          '-=0.45'
        );

      const scrollTl = gsap.timeline({
        scrollTrigger: {
          trigger: trackRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.85,
          invalidateOnRefresh: true,
        },
      });

      // Act 0 → Act 1: Recede opening headline & rise card
      scrollTl
        .to(
          ['.sf-hero-text-wrapper', '.sf-grid-backdrop'],
          {
            scale: 1.08,
            filter: 'blur(14px)',
            autoAlpha: 0,
            ease: 'power2.inOut',
            duration: 1.4,
          },
          0
        )
        .to(
          '.sf-main-card',
          {
            y: 0,
            ease: 'power3.inOut',
            duration: 1.5,
          },
          0
        )
        .to(
          '.sf-main-card',
          {
            width: '100%',
            height: '100%',
            borderRadius: '0px',
            ease: 'power3.inOut',
            duration: 1.1,
          },
          'expand'
        )
        .fromTo(
          '.sf-mockup-scroll-wrapper',
          { y: 180, z: -320, rotationX: 34, rotationY: -18, autoAlpha: 0, scale: 0.72 },
          {
            y: 0,
            z: 0,
            rotationX: 0,
            rotationY: 0,
            autoAlpha: 1,
            scale: 1,
            ease: 'expo.out',
            duration: 1.8,
          },
          '-=0.6'
        )
        .fromTo(
          '.sf-phone-widget',
          { y: 26, autoAlpha: 0, scale: 0.96 },
          { y: 0, autoAlpha: 1, scale: 1, stagger: 0.12, ease: 'power3.out', duration: 1.1 },
          '-=1.1'
        )
        .to(
          '.sf-progress-ring',
          { strokeDashoffset: 14, duration: 1.4, ease: 'power3.inOut' },
          '-=0.9'
        )
        .to(
          counterProxy,
          {
            value: 500,
            duration: 1.4,
            ease: 'expo.out',
            onUpdate: () => {
              if (counterSpanRef.current) {
                counterSpanRef.current.textContent = `R${Math.round(counterProxy.value)}M+`;
              }
            },
          },
          '-=1.4'
        )
        .fromTo(
          '.sf-floating-badge-item',
          { y: 60, autoAlpha: 0, scale: 0.86 },
          { y: 0, autoAlpha: 1, scale: 1, ease: 'back.out(1.3)', duration: 1.1, stagger: 0.16 },
          '-=1.2'
        )
        .fromTo(
          '.sf-card-left-text',
          { x: -36, autoAlpha: 0 },
          { x: 0, autoAlpha: 1, ease: 'power4.out', duration: 1.1 },
          '-=1.1'
        )
        .fromTo(
          '.sf-card-right-text',
          { x: 36, autoAlpha: 0, scale: 0.9 },
          { x: 0, autoAlpha: 1, scale: 1, ease: 'expo.out', duration: 1.1 },
          '<'
        )
        // Hold beat so visitors can inspect the showcase
        .to({}, { duration: 1.5 })
        // Act 1 → Act 2: Outro phone & reveal finale backdrop
        .set('.sf-cta-wrapper', { autoAlpha: 1 })
        .to(
          ['.sf-mockup-scroll-wrapper', '.sf-card-left-text', '.sf-card-right-text'],
          {
            scale: 0.92,
            y: -32,
            z: -160,
            autoAlpha: 0,
            ease: 'power3.in',
            duration: 0.95,
            stagger: 0.04,
          },
          'outro'
        )
        // Separate floating badges from Z-axis transform to avoid backdrop-filter glitch
        .to(
          '.sf-floating-badge-item',
          {
            scale: 0.92,
            y: -32,
            autoAlpha: 0,
            ease: 'power3.in',
            duration: 0.95,
            stagger: 0.04,
          },
          'outro'
        )
        .to(
          '.sf-main-card',
          {
            width: () => getCollapsedCardMetrics().width,
            height: () => getCollapsedCardMetrics().height,
            borderRadius: () => `${getCollapsedCardMetrics().borderRadius}px`,
            ease: 'expo.inOut',
            duration: 1.25,
          },
          'pullback'
        )
        .to(
          '.sf-cta-wrapper',
          { scale: 1, filter: 'blur(0px)', ease: 'expo.inOut', duration: 1.25 },
          'pullback'
        )
        .to(
          '.sf-main-card',
          {
            y: () => -window.innerHeight - 240,
            ease: 'power3.in',
            duration: 1.15,
          },
          'exitCard'
        )
        // Hold beat on finale CTA before unsticking cleanly into Funder Marquee
        .to({}, { duration: 1.1 });
    }, trackRef);

    const refreshId = requestAnimationFrame(() => ScrollTrigger.refresh());

    return () => {
      cancelAnimationFrame(refreshId);
      ctx.revert();
    };
  }, [prefersReducedMotion, scrollDistancePx]);

  const handleScrollPreview = () => {
    window.scrollTo({
      top: Math.round(window.innerHeight * 0.95),
      behavior: 'smooth',
    });
  };

  // Shared Finale CTA inner content
  const finaleInner = (
    <div className="max-w-3xl mx-auto px-4">
      <p className="text-xs font-semibold tracking-[0.18em] uppercase text-emerald-400 mb-4">
        Built for South African Founders
      </p>
      <h2
        className="font-display text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white mb-5 leading-[1.06]"
        style={{ textWrap: 'balance' }}
      >
        Turn funding friction into funded growth.
      </h2>
      <p className="text-base sm:text-lg text-indigo-100/80 max-w-xl mx-auto font-normal leading-relaxed mb-9">
        Start free on Cadet, see every grant and loan you actually qualify for, and generate your business plan and pitch deck in minutes.
      </p>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
        <DitherActionButton
          onClick={onGetStarted}
          className="w-full sm:w-auto px-7"
        >
          Start Free Application
        </DitherActionButton>
        <DitherActionButton
          quiet
          showArrow={false}
          onClick={() => onSearchFunding()}
          className="w-full sm:w-auto px-7"
        >
          <Search className="w-4 h-4 text-violet-300 shrink-0" aria-hidden="true" />
          Explore 120+ Grants
        </DitherActionButton>
      </div>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-slate-300/80">
        <span>Free forever on Cadet</span>
        <span aria-hidden="true">·</span>
        <span>120+ verified SA programs</span>
        <span aria-hidden="true">·</span>
        <span>Transparent ZAR pricing</span>
      </div>
    </div>
  );

  // Accessible static layout for prefers-reduced-motion users
  if (prefersReducedMotion) {
    return (
      <section className="relative z-10 pt-28 pb-20 px-6 max-w-7xl mx-auto">
        <style dangerouslySetInnerHTML={{ __html: CINEMATIC_HERO_STYLES }} />
        <div className="text-center max-w-4xl mx-auto mb-14">
          <h1
            className="font-display text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.02] mb-6"
            style={{ textWrap: 'balance' }}
          >
            Never Miss <span className="sf-text-violet-matte">Funding Again</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-200 max-w-2xl mx-auto leading-relaxed mb-8">
            StacFund matches your business to 120+ live South African grants, loans, and incubators—then drafts the business plan and pitch deck you need to apply.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <DitherActionButton onClick={onGetStarted} className="w-full sm:w-auto px-7">
              Start Free Application
            </DitherActionButton>
            <DitherActionButton
              quiet
              showArrow={false}
              onClick={() => onSearchFunding()}
              className="w-full sm:w-auto px-7"
            >
              <Search className="w-4 h-4 text-violet-300 shrink-0" aria-hidden="true" />
              Explore 120+ Grants
            </DitherActionButton>
          </div>
        </div>

        <div className="sf-depth-card rounded-[2rem] p-8 md:p-12 grid grid-cols-1 lg:grid-cols-3 gap-10 items-center">
          <div className="text-center lg:text-left">
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-emerald-400 mb-3">
              South African SME Capital
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mb-4 tracking-tight">
              Capital ready, in minutes.
            </h2>
            <p className="text-sm sm:text-base text-indigo-100/75 leading-relaxed">
              Skip scattered portals and blank pages. Upload your docs once, track R500M+ in live capital, and export funder-ready business plans and investor pitch decks.
            </p>
          </div>

          <div className="flex justify-center">
            <div className="w-[272px] rounded-[2.6rem] sf-iphone-bezel p-[7px]">
              <div className="bg-[#070815] rounded-[2.2rem] p-5 text-white space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="font-semibold text-white">StacFund</span>
                  <span className="text-emerald-400 font-medium">ZAR · Live</span>
                </div>
                <div className="sf-widget-depth rounded-2xl p-3.5 flex items-center gap-3">
                  <div className="text-xl font-black tabular-nums text-emerald-400">R500M+</div>
                  <div className="text-xs text-slate-300">Available SA grants &amp; loans</div>
                </div>
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="w-full text-left sf-widget-depth rounded-2xl p-3 flex items-center gap-3 hover:border-violet-400/40 transition-colors"
                >
                  <FileText className="w-5 h-5 text-violet-300 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-white">AI Business Plan</p>
                    <p className="text-[11px] text-slate-400">Funder-ready A4 &amp; Word</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="w-full text-left sf-widget-depth rounded-2xl p-3 flex items-center gap-3 hover:border-emerald-400/40 transition-colors"
                >
                  <Presentation className="w-5 h-5 text-emerald-300 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-white">Pitch Deck Designer</p>
                    <p className="text-[11px] text-slate-400">Investor slides in minutes</p>
                  </div>
                </button>
              </div>
            </div>
          </div>

          <div className="text-center lg:text-right">
            <p className="font-display text-4xl sm:text-5xl font-black tracking-tighter sf-text-card-silver">
              STACFUND
            </p>
            <p className="text-xs text-slate-400 mt-3">
              120+ SA Programs · 15-Min Application Pack
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={trackRef}
      aria-label="StacFund platform showcase"
      className="relative w-full z-10"
      style={{ height: `calc(100dvh + ${scrollDistancePx}px)` }}
    >
      <style dangerouslySetInnerHTML={{ __html: CINEMATIC_HERO_STYLES }} />

      <div
        className="sticky top-0 w-full h-[100dvh] overflow-hidden flex items-center justify-center bg-[#050510]/85 text-white font-sans antialiased"
        style={{ perspective: '1500px' }}
      >
        <div className="sf-film-grain" aria-hidden="true" />
        <div
          className="sf-grid-backdrop absolute inset-0 z-0 pointer-events-none opacity-65"
          aria-hidden="true"
        />
        {/* Ambient cosmic violet & emerald atmosphere behind Act 0 */}
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(ellipse 65% 48% at 50% 18%, rgba(139, 92, 246, 0.22), transparent 68%), radial-gradient(ellipse 42% 32% at 80% 82%, rgba(16, 185, 129, 0.1), transparent 65%)',
          }}
        />

        {/* ACT 0: Opening Headline + Immediate CTAs */}
        <div className="sf-hero-text-wrapper absolute inset-0 z-10 flex flex-col items-center justify-center text-center px-5 sm:px-8 pt-16 pb-10 will-change-transform">
          <div className="max-w-4xl mx-auto">
            <p className="sf-hero-intro-sub sf-gsap-reveal text-xs sm:text-sm font-semibold tracking-[0.18em] uppercase text-emerald-400 mb-4">
              South African Grants · Loans · Incubators
            </p>
            <h1
              className="font-display font-black tracking-tight leading-[0.98] mb-5"
              style={{ textWrap: 'balance' }}
            >
              <span className="sf-hero-intro-line-1 sf-gsap-reveal sf-text-3d-matte block text-4xl sm:text-6xl lg:text-[4.75rem]">
                Never Miss
              </span>
              <span className="sf-hero-intro-line-2 sf-gsap-reveal sf-text-violet-matte block text-4xl sm:text-6xl lg:text-[4.75rem] mt-1">
                Funding Again.
              </span>
            </h1>

            <div className="sf-hero-intro-sub sf-gsap-reveal">
              <p className="text-base sm:text-lg lg:text-xl text-slate-200/90 max-w-2xl mx-auto leading-relaxed mb-8 font-normal">
                StacFund matches your business to{' '}
                <span className="text-white font-semibold tabular-nums">120+</span> live funding
                programs worth{' '}
                <span className="text-emerald-400 font-semibold tabular-nums">R500M+</span>—then
                builds the business plan and pitch deck you need to apply.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
                <DitherActionButton
                  onClick={onGetStarted}
                  className="w-full sm:w-auto px-7"
                >
                  Start Free Application
                </DitherActionButton>
                <DitherActionButton
                  quiet
                  showArrow={false}
                  onClick={() => onSearchFunding()}
                  className="w-full sm:w-auto px-7"
                >
                  <Search className="w-4 h-4 text-violet-300 shrink-0" aria-hidden="true" />
                  Explore 120+ Grants
                </DitherActionButton>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-slate-400">
                <span>NYDA, NEF, IDC &amp; major banks</span>
                <span aria-hidden="true">·</span>
                <span>15-minute application pack</span>
                <span aria-hidden="true">·</span>
                <span>Free Cadet tier</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleScrollPreview}
            className="sf-hero-intro-sub sf-gsap-reveal absolute bottom-6 left-1/2 -translate-x-1/2 inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white transition-colors px-3 py-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
          >
            <span>Scroll to preview platform</span>
            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* ACT 2: Finale Conversion Backdrop (Desktop Dither Wave / Mobile Lightweight Gradient) */}
        <div className="sf-cta-wrapper absolute inset-0 z-10 sf-gsap-reveal pointer-events-auto will-change-transform">
          {isDesktop ? (
            <StacFundDitherWave>{finaleInner}</StacFundDitherWave>
          ) : (
            <div
              className="w-full h-full flex flex-col items-center justify-center text-center px-5 pt-16 pb-8"
              style={{
                background:
                  'radial-gradient(ellipse 95% 52% at 50% 0%, rgba(124, 58, 237, 0.34), transparent 68%), radial-gradient(ellipse 75% 42% at 50% 100%, rgba(16, 185, 129, 0.14), transparent 65%), #050510',
              }}
            >
              {finaleInner}
            </div>
          )}
        </div>

        {/* ACT 1: Physical Deep Violet-Indigo Showcase Card */}
        <div
          className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
          style={{ perspective: '1500px' }}
        >
          <div
            ref={mainCardRef}
            className="sf-main-card sf-depth-card relative overflow-hidden sf-gsap-reveal flex items-center justify-center pointer-events-auto"
          >
            <div className="sf-card-sheen" aria-hidden="true" />

            <div className="relative w-full h-full max-w-7xl mx-auto px-5 lg:px-12 flex flex-col justify-evenly lg:grid lg:grid-cols-3 items-center lg:gap-8 z-10 pt-16 pb-6 lg:py-0">
              {/* RIGHT (Desktop) / TOP (Mobile): BRAND WORDMARK */}
              <div className="sf-card-right-text sf-gsap-reveal order-1 lg:order-3 flex flex-col items-center lg:items-end justify-center z-20 w-full">
                <h2 className="font-display font-black uppercase tracking-tighter sf-text-card-silver text-3xl sm:text-5xl lg:text-[3.25rem] xl:text-[4rem] leading-none">
                  STACFUND
                </h2>
                <p className="hidden lg:block text-xs text-indigo-200/65 mt-3 tracking-wide text-right">
                  Funding Discovery · AI Document Studios
                </p>
              </div>

              {/* CENTER: 3D IPHONE MOCKUP */}
              <div
                className="sf-mockup-scroll-wrapper order-2 lg:order-2 relative w-full h-[360px] sm:h-[430px] lg:h-[590px] flex items-center justify-center z-10"
                style={{ perspective: '1000px' }}
              >
                <div className="relative w-full h-full flex items-center justify-center transform scale-[0.62] sm:scale-[0.76] lg:scale-100">
                  <div
                    ref={mockupRef}
                    className="relative w-[284px] h-[580px] rounded-[3rem] sf-iphone-bezel flex flex-col will-change-transform"
                  >
                    {/* Side Hardware Buttons */}
                    <div
                      className="absolute top-[118px] -left-[3px] w-[3px] h-[24px] sf-hardware-btn rounded-l-md z-0"
                      aria-hidden="true"
                    />
                    <div
                      className="absolute top-[158px] -left-[3px] w-[3px] h-[44px] sf-hardware-btn rounded-l-md z-0"
                      aria-hidden="true"
                    />
                    <div
                      className="absolute top-[216px] -left-[3px] w-[3px] h-[44px] sf-hardware-btn rounded-l-md z-0"
                      aria-hidden="true"
                    />
                    <div
                      className="absolute top-[168px] -right-[3px] w-[3px] h-[68px] sf-hardware-btn rounded-r-md z-0 scale-x-[-1]"
                      aria-hidden="true"
                    />

                    {/* Phone Screen */}
                    <div className="absolute inset-[7px] bg-[#070815] rounded-[2.5rem] overflow-hidden shadow-[inset_0_0_16px_rgba(0,0,0,1)] text-white z-10">
                      <div
                        className="absolute inset-0 sf-screen-glare z-30 pointer-events-none"
                        aria-hidden="true"
                      />
                      <div
                        className="absolute inset-0 pointer-events-none"
                        aria-hidden="true"
                        style={{
                          background:
                            'radial-gradient(ellipse at 50% 0%, rgba(139, 92, 246, 0.28), transparent 56%)',
                        }}
                      />

                      {/* Clean Hardware Dynamic Island */}
                      <div
                        className="absolute top-[8px] left-1/2 -translate-x-1/2 w-[96px] h-[26px] bg-black rounded-full z-40 flex items-center justify-end px-3 shadow-[inset_0_-1px_2px_rgba(255,255,255,0.08)]"
                        aria-hidden="true"
                      >
                        <div className="w-2.5 h-2.5 rounded-full bg-[#131326] border border-white/10" />
                      </div>

                      <div className="relative z-10 w-full h-full pt-12 px-4 pb-6 flex flex-col justify-between">
                        {/* Header + R500M+ Ring Counter */}
                        <div>
                          <div className="sf-phone-widget flex justify-between items-center mb-4">
                            <div className="flex flex-col">
                              <span className="text-[10px] text-violet-300/80 uppercase tracking-[0.16em] font-semibold">
                                Capital Radar
                              </span>
                              <span className="text-base font-bold tracking-tight text-white">
                                StacFund Hub
                              </span>
                            </div>
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500/30 to-indigo-500/15 text-violet-100 flex items-center justify-center font-bold text-[11px] border border-violet-400/35">
                              SF
                            </div>
                          </div>

                          {/* R500M+ Animated Counter Card */}
                          <div className="sf-phone-widget sf-widget-depth rounded-2xl p-3.5 mb-3">
                            <div className="flex items-center gap-3.5">
                              <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                                <svg className="w-16 h-16" viewBox="0 0 48 48" aria-hidden="true">
                                  <circle
                                    cx="24"
                                    cy="24"
                                    r="19"
                                    fill="none"
                                    stroke="rgba(196, 181, 253, 0.12)"
                                    strokeWidth="4.2"
                                  />
                                  <circle
                                    className="sf-progress-ring"
                                    cx="24"
                                    cy="24"
                                    r="19"
                                    fill="none"
                                    stroke="#10b981"
                                    strokeWidth="4.2"
                                  />
                                </svg>
                                <span
                                  ref={counterSpanRef}
                                  className="absolute text-[11px] font-black tracking-tight tabular-nums text-white"
                                >
                                  R0M+
                                </span>
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-white leading-tight">
                                  Available Capital
                                </p>
                                <p className="text-[10px] text-emerald-300/90 font-medium mt-0.5 tabular-nums">
                                  120+ live SA programs
                                </p>
                                <p className="text-[9.5px] text-slate-400 mt-1 truncate">
                                  Grants · Loans · Equity
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Featured Opportunity Strip */}
                          <div className="sf-phone-widget rounded-xl bg-violet-500/10 border border-violet-400/20 px-3 py-2 flex items-center justify-between text-[10px]">
                            <span className="text-violet-100 font-semibold truncate">
                              NYDA · NEF · IDC · Banks
                            </span>
                            <span className="text-emerald-300 font-bold tabular-nums shrink-0 ml-2">
                              Verified
                            </span>
                          </div>
                        </div>

                        {/* Interactive AI Studios inside Phone */}
                        <div className="space-y-2.5 pb-1">
                          <button
                            type="button"
                            onClick={onGetStarted}
                            className="sf-phone-widget sf-widget-depth w-full text-left rounded-2xl p-3 flex items-center gap-3 hover:border-violet-400/45 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
                          >
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500/30 to-indigo-600/10 border border-violet-400/30 flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4 text-violet-300" aria-hidden="true" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-[11.5px] font-bold text-white truncate leading-tight">
                                AI Business Plan
                              </p>
                              <p className="text-[9.5px] text-slate-400 truncate mt-0.5">
                                Funder-ready A4 PDF &amp; Word
                              </p>
                            </div>
                            <span className="text-[9px] font-semibold text-violet-300 shrink-0 tabular-nums">
                              15m
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={onGetStarted}
                            className="sf-phone-widget sf-widget-depth w-full text-left rounded-2xl p-3 flex items-center gap-3 hover:border-emerald-400/45 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                          >
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500/30 to-indigo-600/10 border border-emerald-400/30 flex items-center justify-center shrink-0">
                              <Presentation className="w-4 h-4 text-emerald-300" aria-hidden="true" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-[11.5px] font-bold text-white truncate leading-tight">
                                Pitch Deck Designer
                              </p>
                              <p className="text-[9.5px] text-slate-400 truncate mt-0.5">
                                Investor slides &amp; PPTX export
                              </p>
                            </div>
                            <span className="text-[9px] font-semibold text-emerald-300 shrink-0">
                              PPTX
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onSearchFunding()}
                            className="sf-phone-widget w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 py-2.5 px-3 text-[11px] font-bold text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <span>Explore Matching Grants</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        {/* Home Indicator */}
                        <div
                          className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[108px] h-[4px] bg-white/20 rounded-full"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Floating Glass Proof Badges */}
                  <div className="sf-floating-badge-item sf-floating-badge absolute flex top-8 lg:top-14 left-[-10px] sm:left-[-68px] lg:left-[-130px] rounded-xl lg:rounded-2xl p-2.5 lg:p-3.5 items-center gap-3 z-30 pointer-events-none">
                    <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-xl bg-gradient-to-br from-emerald-400/25 via-emerald-500/10 to-transparent flex items-center justify-center border border-emerald-400/35 shrink-0">
                      <Banknote className="w-4 h-4 lg:w-5 lg:h-5 text-emerald-300" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-white text-xs lg:text-sm font-bold tracking-tight whitespace-nowrap tabular-nums">
                        R500M+ Capital Pool
                      </p>
                      <p className="text-indigo-200/70 text-[10px] lg:text-xs font-medium whitespace-nowrap">
                        120+ live SA programs
                      </p>
                    </div>
                  </div>

                  <div className="sf-floating-badge-item sf-floating-badge absolute flex bottom-8 lg:bottom-14 right-[-10px] sm:right-[-68px] lg:right-[-130px] rounded-xl lg:rounded-2xl p-2.5 lg:p-3.5 items-center gap-3 z-30 pointer-events-none">
                    <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-xl bg-gradient-to-br from-violet-400/25 via-indigo-500/10 to-transparent flex items-center justify-center border border-violet-400/35 shrink-0">
                      <FileCheck2 className="w-4 h-4 lg:w-5 lg:h-5 text-violet-300" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-white text-xs lg:text-sm font-bold tracking-tight whitespace-nowrap">
                        Funder-Ready Pack
                      </p>
                      <p className="text-indigo-200/70 text-[10px] lg:text-xs font-medium whitespace-nowrap">
                        Business Plan &amp; Pitch Deck
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* LEFT (Desktop) / BOTTOM (Mobile): NARRATIVE COPY */}
              <div className="sf-card-left-text sf-gsap-reveal order-3 lg:order-1 flex flex-col justify-center text-center lg:text-left z-20 w-full px-2 lg:px-0">
                <p className="hidden md:block text-xs font-semibold tracking-[0.16em] uppercase text-emerald-400 mb-3">
                  South African SME Capital
                </p>
                <h3
                  className="font-display text-white text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-bold mb-0 md:mb-4 tracking-tight leading-tight"
                  style={{ textWrap: 'balance' }}
                >
                  Capital ready, in minutes.
                </h3>
                <p className="hidden md:block text-indigo-100/75 text-sm lg:text-base font-normal leading-relaxed mx-auto lg:mx-0 max-w-sm lg:max-w-none">
                  <span className="text-white font-semibold">StacFund</span> cross-checks your
                  business against live grants, loans, and incubators—then writes the investor
                  business plan and pitch deck funders expect.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CinematicHero;
