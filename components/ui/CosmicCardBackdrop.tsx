// components/ui/CosmicCardBackdrop.tsx
import React, { useId } from 'react';

export type CosmicSceneVariant =
  | 'saturn-rings'
  | 'orbital-horizon'
  | 'nebula-dawn'
  | 'lunar-arc'
  | 'stardust-tide'
  | 'eclipse-calm'
  | 'cassini-drift'
  | 'aurora-veil'
  | 'twin-moons'
  | 'zenith-constellation'
  | 'comet-hush'
  | 'titan-mist';

export const COSMIC_SCENE_VARIANTS: readonly CosmicSceneVariant[] = [
  'saturn-rings',
  'orbital-horizon',
  'nebula-dawn',
  'lunar-arc',
  'stardust-tide',
  'eclipse-calm',
  'cassini-drift',
  'aurora-veil',
  'twin-moons',
  'zenith-constellation',
  'comet-hush',
  'titan-mist',
] as const;

export const getCosmicSceneByIndex = (index: number): CosmicSceneVariant => {
  const safeIdx = ((index % COSMIC_SCENE_VARIANTS.length) + COSMIC_SCENE_VARIANTS.length) % COSMIC_SCENE_VARIANTS.length;
  return COSMIC_SCENE_VARIANTS[safeIdx];
};

export type CosmicIntensity = 'subtle' | 'balanced' | 'serene';
export type CosmicScrimMode = 'top-left' | 'top' | 'center' | 'soft';

export interface CosmicCardBackdropProps {
  variant: CosmicSceneVariant;
  intensity?: CosmicIntensity;
  scrim?: CosmicScrimMode;
  surface?: 'auto' | 'dark';
  phase?: number;
  className?: string;
}

const INTENSITY_OPACITY: Record<CosmicIntensity, string> = {
  subtle: 'opacity-[0.68] dark:opacity-[0.62]',
  balanced: 'opacity-[0.86] dark:opacity-[0.80]',
  serene: 'opacity-[0.96] dark:opacity-[0.90]',
};

const LIGHT_SCRIM_GRADIENTS: Record<CosmicScrimMode, string> = {
  'top-left':
    'linear-gradient(148deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.72) 38%, rgba(255,255,255,0.22) 72%, rgba(255,255,255,0.03) 100%)',
  top: 'linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.68) 42%, rgba(255,255,255,0.16) 78%, rgba(255,255,255,0.02) 100%)',
  center:
    'radial-gradient(ellipse 68% 58% at 50% 42%, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0.52) 56%, rgba(255,255,255,0.08) 100%)',
  soft: 'linear-gradient(160deg, rgba(255,255,255,0.80) 0%, rgba(255,255,255,0.44) 48%, rgba(255,255,255,0.06) 100%)',
};

const DARK_SCRIM_GRADIENTS: Record<CosmicScrimMode, string> = {
  'top-left':
    'linear-gradient(148deg, rgba(6,6,18,0.66) 0%, rgba(6,6,18,0.36) 44%, rgba(6,6,18,0.06) 82%, rgba(6,6,18,0) 100%)',
  top: 'linear-gradient(180deg, rgba(6,6,18,0.64) 0%, rgba(6,6,18,0.34) 44%, rgba(6,6,18,0.04) 84%, rgba(6,6,18,0) 100%)',
  center:
    'radial-gradient(ellipse 68% 58% at 50% 42%, rgba(6,6,18,0.56) 0%, rgba(6,6,18,0.24) 60%, rgba(6,6,18,0) 100%)',
  soft: 'linear-gradient(160deg, rgba(6,6,18,0.46) 0%, rgba(6,6,18,0.18) 52%, rgba(6,6,18,0) 100%)',
};

interface SceneRenderProps {
  uid: string;
  delay: (offset: number) => React.CSSProperties;
}

const renderScene = (variant: CosmicSceneVariant, { uid, delay }: SceneRenderProps): React.ReactNode => {
  switch (variant) {
    /* 1. Saturn Twilight — iconic tilted rings & serene violet-indigo planet limb */
    case 'saturn-rings':
      return (
        <svg
          viewBox="0 0 640 320"
          preserveAspectRatio="xMaxYMax slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ede9fe" stopOpacity="0.2" />
              <stop offset="55%" stopColor="#c4b5fd" stopOpacity="0.46" />
              <stop offset="100%" stopColor="#4338ca" stopOpacity="0.72" />
            </linearGradient>
            <radialGradient id={`${uid}-planet`} cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#e9d5ff" />
              <stop offset="40%" stopColor="#818cf8" />
              <stop offset="78%" stopColor="#3730a3" />
              <stop offset="100%" stopColor="#1e1b4b" />
            </radialGradient>
            <radialGradient id={`${uid}-aura`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.58" />
              <stop offset="65%" stopColor="#6366f1" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${uid}-ring`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.12" />
              <stop offset="28%" stopColor="#f5f3ff" stopOpacity="0.9" />
              <stop offset="54%" stopColor="#a78bfa" stopOpacity="0.72" />
              <stop offset="78%" stopColor="#e0e7ff" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0.1" />
            </linearGradient>
            <clipPath id={`${uid}-front`}>
              <rect x="0" y="218" width="640" height="140" />
            </clipPath>
          </defs>

          <rect width="640" height="320" fill={`url(#${uid}-sky)`} />

          {/* Distant atmospheric mist */}
          <ellipse
            cx="486"
            cy="226"
            rx="210"
            ry="120"
            fill={`url(#${uid}-aura)`}
            className="sf-cosmic-nebula-glide"
            style={delay(0)}
          />

          {/* Quiet stars */}
          <g className="sf-cosmic-star-twinkle" style={delay(1.2)}>
            <circle cx="384" cy="64" r="1.4" fill="#ffffff" />
            <circle cx="446" cy="48" r="1.1" fill="#e0e7ff" />
            <circle cx="554" cy="76" r="1.6" fill="#ffffff" />
            <circle cx="602" cy="112" r="1.2" fill="#ddd6fe" />
            <circle cx="312" cy="134" r="1.2" fill="#c7d2fe" />
          </g>
          <g className="sf-cosmic-star-twinkle" style={delay(4.8)}>
            <circle cx="496" cy="96" r="1.2" fill="#ffffff" />
            <circle cx="578" cy="44" r="1.3" fill="#e9d5ff" />
            <circle cx="348" cy="94" r="1" fill="#ffffff" />
          </g>

          {/* Back half of Saturn rings */}
          <g className="sf-cosmic-ring-breathe" style={delay(0.5)}>
            <g transform="translate(492 224) rotate(-17)">
              <ellipse cx="0" cy="0" rx="186" ry="38" fill="none" stroke={`url(#${uid}-ring)`} strokeWidth="9" opacity="0.62" />
              <ellipse cx="0" cy="0" rx="158" ry="31" fill="none" stroke="#ede9fe" strokeWidth="2.5" opacity="0.55" />
              <ellipse cx="0" cy="0" rx="204" ry="43" fill="none" stroke="#a5b4fc" strokeWidth="1.5" opacity="0.45" />
            </g>
          </g>

          {/* Ringed planet sphere */}
          <g className="sf-cosmic-drift-y" style={delay(1.6)}>
            <circle cx="492" cy="224" r="82" fill={`url(#${uid}-planet)`} />
            <path
              d="M 418 192 Q 492 170 564 196"
              fill="none"
              stroke="#ede9fe"
              strokeWidth="2.2"
              strokeOpacity="0.34"
            />
            <path
              d="M 412 226 Q 492 206 572 228"
              fill="none"
              stroke="#c4b5fd"
              strokeWidth="3.5"
              strokeOpacity="0.22"
            />
            <circle cx="492" cy="224" r="82" fill="none" stroke="#f5f3ff" strokeWidth="1.2" strokeOpacity="0.38" />
          </g>

          {/* Front ring arc sweeping across the planet */}
          <g clipPath={`url(#${uid}-front)`} className="sf-cosmic-ring-breathe" style={delay(0.5)}>
            <g transform="translate(492 224) rotate(-17)">
              <ellipse cx="0" cy="0" rx="186" ry="38" fill="none" stroke={`url(#${uid}-ring)`} strokeWidth="10" opacity="0.92" />
              <ellipse cx="0" cy="0" rx="158" ry="31" fill="none" stroke="#ffffff" strokeWidth="2.2" opacity="0.72" />
              <ellipse cx="0" cy="0" rx="204" ry="43" fill="none" stroke="#c4b5fd" strokeWidth="1.4" opacity="0.55" />
            </g>
          </g>
        </svg>
      );

    /* 2. Orbital Horizon — serene curved planet limb & cool astral horizon rim */
    case 'orbital-horizon':
      return (
        <svg
          viewBox="0 0 640 320"
          preserveAspectRatio="xMidYMax slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#eff6ff" stopOpacity="0.06" />
              <stop offset="58%" stopColor="#c7d2fe" stopOpacity="0.36" />
              <stop offset="100%" stopColor="#312e81" stopOpacity="0.72" />
            </linearGradient>
            <radialGradient id={`${uid}-limb`} cx="50%" cy="18%" r="72%">
              <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.88" />
              <stop offset="20%" stopColor="#6366f1" stopOpacity="0.82" />
              <stop offset="60%" stopColor="#312e81" stopOpacity="0.94" />
              <stop offset="100%" stopColor="#0f172a" />
            </radialGradient>
            <radialGradient id={`${uid}-glow`} cx="50%" cy="100%" r="65%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.52" />
              <stop offset="48%" stopColor="#818cf8" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="640" height="320" fill={`url(#${uid}-sky)`} />
          <ellipse
            cx="330"
            cy="265"
            rx="340"
            ry="118"
            fill={`url(#${uid}-glow)`}
            className="sf-cosmic-nebula-glide"
            style={delay(0.4)}
          />

          <g className="sf-cosmic-star-twinkle" style={delay(2)}>
            <circle cx="132" cy="118" r="1.2" fill="#ffffff" />
            <circle cx="246" cy="84" r="1.4" fill="#e0f2fe" />
            <circle cx="410" cy="72" r="1.1" fill="#ffffff" />
            <circle cx="526" cy="108" r="1.5" fill="#bae6fd" />
            <circle cx="584" cy="144" r="1.2" fill="#e0e7ff" />
          </g>

          {/* Subtle orbital trajectory arc */}
          <path
            d="M -20 228 Q 320 132 660 218"
            fill="none"
            stroke="#e0f2fe"
            strokeWidth="1.2"
            strokeOpacity="0.46"
            strokeDasharray="4 6"
            className="sf-cosmic-drift-x"
            style={delay(1)}
          />

          {/* Curved planetary horizon */}
          <g className="sf-cosmic-drift-y" style={delay(0.8)}>
            <ellipse cx="320" cy="402" rx="440" ry="188" fill={`url(#${uid}-limb)`} />
            <ellipse
              cx="320"
              cy="402"
              rx="440"
              ry="188"
              fill="none"
              stroke="#bae6fd"
              strokeWidth="3"
              strokeOpacity="0.72"
            />
            <ellipse
              cx="320"
              cy="406"
              rx="444"
              ry="188"
              fill="none"
              stroke="#a5b4fc"
              strokeWidth="8"
              strokeOpacity="0.26"
            />
          </g>
        </svg>
      );

    /* 3. Nebula Dawn — soft violet, lavender, and rose-periwinkle drifting clouds */
    case 'nebula-dawn':
      return (
        <svg
          viewBox="0 0 640 320"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#faf5ff" stopOpacity="0.16" />
              <stop offset="50%" stopColor="#ddd6fe" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#6d28d9" stopOpacity="0.62" />
            </linearGradient>
            <radialGradient id={`${uid}-c1`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#c084fc" stopOpacity="0.66" />
              <stop offset="55%" stopColor="#818cf8" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${uid}-c2`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f0abfc" stopOpacity="0.54" />
              <stop offset="60%" stopColor="#a78bfa" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${uid}-c3`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.5" />
              <stop offset="65%" stopColor="#6366f1" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="640" height="320" fill={`url(#${uid}-bg)`} />

          <g className="sf-cosmic-nebula-glide" style={delay(0)}>
            <ellipse cx="470" cy="230" rx="220" ry="122" fill={`url(#${uid}-c1)`} />
            <ellipse cx="260" cy="272" rx="190" ry="96" fill={`url(#${uid}-c3)`} />
          </g>
          <g className="sf-cosmic-drift-x" style={delay(3.5)}>
            <ellipse cx="536" cy="140" rx="164" ry="92" fill={`url(#${uid}-c2)`} />
          </g>

          {/* Soft cloud wave ribbons */}
          <path
            d="M 80 296 C 210 228, 350 262, 470 198 C 540 160, 600 176, 650 156 L 650 326 L 80 326 Z"
            fill="#6366f1"
            fillOpacity="0.2"
            className="sf-cosmic-drift-y"
            style={delay(1.8)}
          />
          <path
            d="M 160 320 C 280 264, 410 282, 540 228 C 588 208, 624 216, 650 206 L 650 326 L 160 326 Z"
            fill="#4c1d95"
            fillOpacity="0.24"
            className="sf-cosmic-drift-x"
            style={delay(5)}
          />

          <g className="sf-cosmic-star-twinkle" style={delay(2.2)}>
            <circle cx="428" cy="88" r="1.5" fill="#ffffff" />
            <circle cx="512" cy="116" r="1.2" fill="#f5d0fe" />
            <circle cx="576" cy="74" r="1.7" fill="#ffffff" />
            <circle cx="352" cy="176" r="1.1" fill="#e0e7ff" />
            <circle cx="484" cy="222" r="1.4" fill="#ffffff" />
          </g>
        </svg>
      );

    /* 4. Lunar Arc — minimalist concentric orbital rings + tranquil silver crescent moon */
    case 'lunar-arc':
      return (
        <svg
          viewBox="0 0 640 320"
          preserveAspectRatio="xMaxYMid slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f8fafc" stopOpacity="0.1" />
              <stop offset="60%" stopColor="#e0e7ff" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.56" />
            </linearGradient>
            <radialGradient id={`${uid}-moon`} cx="35%" cy="35%" r="68%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="55%" stopColor="#ddd6fe" />
              <stop offset="100%" stopColor="#818cf8" />
            </radialGradient>
            <mask id={`${uid}-crescent`}>
              <rect width="640" height="320" fill="#ffffff" />
              <circle cx="534" cy="154" r="46" fill="#000000" />
            </mask>
          </defs>

          <rect width="640" height="320" fill={`url(#${uid}-sky)`} />

          {/* Concentric delicate orbital hairlines */}
          <g className="sf-cosmic-ring-breathe" style={delay(0.7)}>
            <circle cx="516" cy="168" r="92" fill="none" stroke="#818cf8" strokeWidth="1.2" strokeOpacity="0.44" />
            <circle cx="516" cy="168" r="134" fill="none" stroke="#a78bfa" strokeWidth="1" strokeOpacity="0.32" strokeDasharray="3 7" />
            <circle cx="516" cy="168" r="182" fill="none" stroke="#c4b5fd" strokeWidth="1" strokeOpacity="0.24" />
            <circle cx="382" cy="168" r="3" fill="#a78bfa" opacity="0.68" />
            <circle cx="436" cy="106" r="2.2" fill="#818cf8" opacity="0.6" />
          </g>

          {/* Soft lunar halo & crescent */}
          <g className="sf-cosmic-drift-y" style={delay(1.4)}>
            <circle cx="516" cy="168" r="76" fill="#a78bfa" fillOpacity="0.18" />
            <circle cx="516" cy="168" r="50" fill={`url(#${uid}-moon)`} mask={`url(#${uid}-crescent)`} />
          </g>

          <g className="sf-cosmic-star-twinkle" style={delay(3.1)}>
            <circle cx="394" cy="76" r="1.4" fill="#6366f1" opacity="0.65" />
            <circle cx="452" cy="242" r="1.3" fill="#ffffff" />
            <circle cx="588" cy="88" r="1.5" fill="#ffffff" />
            <circle cx="596" cy="250" r="1.2" fill="#e0e7ff" />
          </g>
        </svg>
      );

    /* 5. Stardust Tide — serene emerald-indigo atmospheric stardust diagonal */
    case 'stardust-tide':
      return (
        <svg
          viewBox="0 0 640 320"
          preserveAspectRatio="xMidYMax slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id={`${uid}-wash`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ecfdf5" stopOpacity="0.12" />
              <stop offset="52%" stopColor="#a7f3d0" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#3730a3" stopOpacity="0.62" />
            </linearGradient>
            <linearGradient id={`${uid}-band`} x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.45" />
              <stop offset="48%" stopColor="#6366f1" stopOpacity="0.36" />
              <stop offset="100%" stopColor="#c4b5fd" stopOpacity="0.12" />
            </linearGradient>
          </defs>

          <rect width="640" height="320" fill={`url(#${uid}-wash)`} />

          <g className="sf-cosmic-nebula-glide" style={delay(0.8)}>
            <path
              d="M -20 310 C 140 270, 290 202, 430 144 C 520 106, 588 76, 660 44 L 660 220 C 556 248, 430 278, 286 330 L -20 330 Z"
              fill={`url(#${uid}-band)`}
            />
            <path
              d="M 100 326 C 254 276, 396 220, 560 148 C 600 130, 632 120, 660 112 L 660 326 Z"
              fill="#10b981"
              fillOpacity="0.14"
            />
          </g>

          {/* Drifting stardust motes */}
          <g className="sf-cosmic-drift-x" style={delay(1.5)}>
            <circle cx="246" cy="264" r="2.2" fill="#ffffff" opacity="0.85" />
            <circle cx="318" cy="232" r="1.5" fill="#6ee7b7" opacity="0.9" />
            <circle cx="384" cy="196" r="2.4" fill="#e0e7ff" opacity="0.85" />
            <circle cx="448" cy="168" r="1.4" fill="#ffffff" opacity="0.9" />
            <circle cx="516" cy="134" r="2" fill="#a7f3d0" opacity="0.85" />
            <circle cx="578" cy="108" r="1.6" fill="#ffffff" opacity="0.82" />
            <circle cx="478" cy="242" r="1.5" fill="#c7d2fe" opacity="0.72" />
            <circle cx="548" cy="210" r="1.8" fill="#6ee7b7" opacity="0.76" />
          </g>
        </svg>
      );

    /* 6. Quiet Eclipse — meditative backlit planetary eclipse in open whitespace */
    case 'eclipse-calm':
      return (
        <svg
          viewBox="0 0 640 320"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f5f3ff" stopOpacity="0.14" />
              <stop offset="56%" stopColor="#ddd6fe" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#312e81" stopOpacity="0.68" />
            </linearGradient>
            <radialGradient id={`${uid}-corona`} cx="50%" cy="50%" r="50%">
              <stop offset="44%" stopColor="#fde68a" stopOpacity="0.88" />
              <stop offset="60%" stopColor="#c4b5fd" stopOpacity="0.54" />
              <stop offset="82%" stopColor="#818cf8" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${uid}-core`} cx="40%" cy="38%" r="65%">
              <stop offset="0%" stopColor="#312e81" />
              <stop offset="75%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#0f172a" />
            </radialGradient>
          </defs>

          <rect width="640" height="320" fill={`url(#${uid}-bg)`} />

          {/* Calm horizon ridge */}
          <path
            d="M 0 264 Q 180 232 340 256 T 640 242 L 640 320 L 0 320 Z"
            fill="#312e81"
            fillOpacity="0.22"
          />

          {/* Eclipse halo & core */}
          <g className="sf-cosmic-drift-y" style={delay(0.6)}>
            <circle cx="484" cy="166" r="108" fill={`url(#${uid}-corona)`} className="sf-cosmic-ring-breathe" style={delay(1.2)} />
            <circle cx="484" cy="166" r="54" fill={`url(#${uid}-core)`} />
            <circle cx="484" cy="166" r="55" fill="none" stroke="#fef3c7" strokeWidth="2.2" strokeOpacity="0.86" />
          </g>

          <g className="sf-cosmic-star-twinkle" style={delay(2.7)}>
            <circle cx="144" cy="112" r="1.2" fill="#818cf8" opacity="0.65" />
            <circle cx="292" cy="82" r="1.4" fill="#ffffff" />
            <circle cx="372" cy="128" r="1.2" fill="#fef3c7" />
            <circle cx="586" cy="96" r="1.5" fill="#ffffff" />
            <circle cx="564" cy="242" r="1.3" fill="#ddd6fe" />
          </g>
        </svg>
      );

    /* 7. Cassini Drift — close-up gossamer Saturn ring bands curving across the void */
    case 'cassini-drift':
      return (
        <svg
          viewBox="0 0 640 320"
          preserveAspectRatio="xMaxYMax slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f5f3ff" stopOpacity="0.14" />
              <stop offset="60%" stopColor="#c7d2fe" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#4338ca" stopOpacity="0.66" />
            </linearGradient>
            <linearGradient id={`${uid}-arc`} x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#818cf8" stopOpacity="0.14" />
              <stop offset="45%" stopColor="#ede9fe" stopOpacity="0.82" />
              <stop offset="76%" stopColor="#a78bfa" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#e0e7ff" stopOpacity="0.22" />
            </linearGradient>
          </defs>

          <rect width="640" height="320" fill={`url(#${uid}-bg)`} />

          <g className="sf-cosmic-ring-breathe" style={delay(0.9)}>
            <path d="M 110 340 Q 380 230 660 66" fill="none" stroke={`url(#${uid}-arc)`} strokeWidth="24" opacity="0.48" />
            <path d="M 148 344 Q 408 242 668 92" fill="none" stroke="#ffffff" strokeWidth="3.5" opacity="0.65" />
            <path d="M 192 348 Q 436 254 676 122" fill="none" stroke={`url(#${uid}-arc)`} strokeWidth="14" opacity="0.52" />
            <path d="M 244 352 Q 466 268 680 158" fill="none" stroke="#c4b5fd" strokeWidth="2" opacity="0.58" />
            <path d="M 284 356 Q 492 282 684 190" fill="none" stroke="#818cf8" strokeWidth="7" opacity="0.34" />
          </g>

          {/* Icy ring dust glints */}
          <g className="sf-cosmic-star-twinkle" style={delay(1.8)}>
            <circle cx="386" cy="212" r="2" fill="#ffffff" />
            <circle cx="478" cy="166" r="1.5" fill="#e0e7ff" />
            <circle cx="556" cy="134" r="2.2" fill="#ffffff" />
            <circle cx="446" cy="242" r="1.4" fill="#ddd6fe" />
            <circle cx="596" cy="188" r="1.6" fill="#ffffff" />
          </g>
        </svg>
      );

    /* 8. Aurora Veil — serene pastel emerald, cyan & violet aurora ribbons */
    case 'aurora-veil':
      return (
        <svg
          viewBox="0 0 640 320"
          preserveAspectRatio="xMidYMax slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f0fdf4" stopOpacity="0.08" />
              <stop offset="56%" stopColor="#cffafe" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#312e81" stopOpacity="0.62" />
            </linearGradient>
            <linearGradient id={`${uid}-ribbon1`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.08" />
              <stop offset="35%" stopColor="#2dd4bf" stopOpacity="0.54" />
              <stop offset="70%" stopColor="#818cf8" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#c084fc" stopOpacity="0.16" />
            </linearGradient>
            <linearGradient id={`${uid}-ribbon2`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.06" />
              <stop offset="42%" stopColor="#34d399" stopOpacity="0.46" />
              <stop offset="80%" stopColor="#a78bfa" stopOpacity="0.44" />
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0.08" />
            </linearGradient>
          </defs>

          <rect width="640" height="320" fill={`url(#${uid}-bg)`} />

          <g className="sf-cosmic-aurora-wave" style={delay(0.3)}>
            <path
              d="M -20 210 C 120 150, 240 230, 380 156 C 480 104, 570 152, 660 116 L 660 198 C 560 226, 468 184, 370 228 C 236 286, 118 228, -20 274 Z"
              fill={`url(#${uid}-ribbon1)`}
            />
          </g>
          <g className="sf-cosmic-aurora-wave" style={delay(5.4)}>
            <path
              d="M 40 250 C 180 196, 310 264, 460 196 C 540 160, 600 184, 660 162 L 660 244 C 584 268, 514 242, 434 274 C 294 328, 174 268, 40 310 Z"
              fill={`url(#${uid}-ribbon2)`}
            />
          </g>

          <g className="sf-cosmic-star-twinkle" style={delay(2.4)}>
            <circle cx="328" cy="96" r="1.3" fill="#ffffff" />
            <circle cx="468" cy="76" r="1.5" fill="#ccfbf1" />
            <circle cx="564" cy="98" r="1.2" fill="#ffffff" />
            <circle cx="222" cy="144" r="1.1" fill="#e0f2fe" />
          </g>
        </svg>
      );

    /* 9. Twin Moons — two quiet shepherd moons hovering above a curved planetary haze */
    case 'twin-moons':
      return (
        <svg
          viewBox="0 0 640 320"
          preserveAspectRatio="xMaxYMax slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#faf5ff" stopOpacity="0.12" />
              <stop offset="56%" stopColor="#e0e7ff" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#4338ca" stopOpacity="0.64" />
            </linearGradient>
            <radialGradient id={`${uid}-m1`} cx="32%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="48%" stopColor="#ddd6fe" />
              <stop offset="100%" stopColor="#6366f1" />
            </radialGradient>
            <radialGradient id={`${uid}-m2`} cx="35%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="52%" stopColor="#bae6fd" />
              <stop offset="100%" stopColor="#4f46e5" />
            </radialGradient>
          </defs>

          <rect width="640" height="320" fill={`url(#${uid}-bg)`} />

          {/* Curved misty horizon */}
          <ellipse cx="470" cy="364" rx="340" ry="118" fill="#4338ca" fillOpacity="0.28" />
          <ellipse cx="470" cy="364" rx="340" ry="118" fill="none" stroke="#c4b5fd" strokeWidth="2" strokeOpacity="0.56" />

          {/* Connecting orbital ellipse */}
          <ellipse
            cx="474"
            cy="178"
            rx="142"
            ry="44"
            transform="rotate(-14 474 178)"
            fill="none"
            stroke="#a5b4fc"
            strokeWidth="1.2"
            strokeOpacity="0.48"
            strokeDasharray="4 6"
            className="sf-cosmic-ring-breathe"
            style={delay(1)}
          />

          {/* Primary shepherd moon */}
          <g className="sf-cosmic-drift-y" style={delay(0.4)}>
            <circle cx="526" cy="146" r="46" fill="#a78bfa" fillOpacity="0.16" />
            <circle cx="526" cy="146" r="30" fill={`url(#${uid}-m1)`} />
          </g>

          {/* Secondary smaller moon */}
          <g className="sf-cosmic-drift-x" style={delay(3.2)}>
            <circle cx="404" cy="202" r="24" fill="#7dd3fc" fillOpacity="0.18" />
            <circle cx="404" cy="202" r="14" fill={`url(#${uid}-m2)`} />
          </g>

          <g className="sf-cosmic-star-twinkle" style={delay(1.9)}>
            <circle cx="348" cy="108" r="1.4" fill="#ffffff" />
            <circle cx="456" cy="84" r="1.2" fill="#e0e7ff" />
            <circle cx="596" cy="82" r="1.6" fill="#ffffff" />
            <circle cx="584" cy="222" r="1.3" fill="#ddd6fe" />
          </g>
        </svg>
      );

    /* 10. Zenith Constellation — quiet geometric star-chart arcs & soft starlight */
    case 'zenith-constellation':
      return (
        <svg
          viewBox="0 0 640 320"
          preserveAspectRatio="xMaxYMid slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f8fafc" stopOpacity="0.1" />
              <stop offset="56%" stopColor="#dbeafe" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#4338ca" stopOpacity="0.58" />
            </linearGradient>
          </defs>

          <rect width="640" height="320" fill={`url(#${uid}-bg)`} />

          {/* Astronomical arcs */}
          <g className="sf-cosmic-ring-breathe" style={delay(1.2)}>
            <circle cx="560" cy="280" r="220" fill="none" stroke="#818cf8" strokeWidth="1" strokeOpacity="0.32" />
            <circle cx="560" cy="280" r="158" fill="none" stroke="#a78bfa" strokeWidth="1" strokeOpacity="0.28" strokeDasharray="3 8" />
            <circle cx="560" cy="280" r="96" fill="none" stroke="#c4b5fd" strokeWidth="1.2" strokeOpacity="0.4" />
          </g>

          {/* Quiet constellation filaments */}
          <g className="sf-cosmic-drift-y" style={delay(2.1)}>
            <polyline
              points="324,234 388,186 452,202 514,132 578,154"
              fill="none"
              stroke="#6366f1"
              strokeWidth="1.2"
              strokeOpacity="0.42"
            />
            <polyline
              points="452,202 496,246 568,228"
              fill="none"
              stroke="#818cf8"
              strokeWidth="1"
              strokeOpacity="0.34"
            />
            <g className="sf-cosmic-star-twinkle" style={delay(0.5)}>
              <circle cx="324" cy="234" r="3" fill="#ffffff" />
              <circle cx="388" cy="186" r="3.4" fill="#e0e7ff" />
              <circle cx="452" cy="202" r="4" fill="#ffffff" />
              <circle cx="514" cy="132" r="4.5" fill="#c4b5fd" />
              <circle cx="578" cy="154" r="3.2" fill="#ffffff" />
              <circle cx="496" cy="246" r="2.8" fill="#ddd6fe" />
              <circle cx="568" cy="228" r="3.4" fill="#ffffff" />
            </g>
          </g>
        </svg>
      );

    /* 11. Comet Hush — serene distant comet gliding above a curved dusk horizon */
    case 'comet-hush':
      return (
        <svg
          viewBox="0 0 640 320"
          preserveAspectRatio="xMidYMax slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f5f3ff" stopOpacity="0.12" />
              <stop offset="56%" stopColor="#c7d2fe" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#3730a3" stopOpacity="0.66" />
            </linearGradient>
            <linearGradient id={`${uid}-tail`} x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="28%" stopColor="#ddd6fe" stopOpacity="0.68" />
              <stop offset="68%" stopColor="#818cf8" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
            </linearGradient>
          </defs>

          <rect width="640" height="320" fill={`url(#${uid}-bg)`} />

          {/* Quiet distant dusk landscape arc */}
          <path
            d="M 0 276 Q 210 232 420 264 T 640 248 L 640 320 L 0 320 Z"
            fill="#312e81"
            fillOpacity="0.28"
          />

          {/* Gliding serene comet */}
          <g className="sf-cosmic-comet-glide" style={delay(1.1)}>
            <path
              d="M 522 120 L 296 206 L 314 222 L 526 126 Z"
              fill={`url(#${uid}-tail)`}
            />
            <circle cx="524" cy="123" r="14" fill="#c4b5fd" fillOpacity="0.34" />
            <circle cx="524" cy="123" r="5" fill="#ffffff" />
          </g>

          <g className="sf-cosmic-star-twinkle" style={delay(3.4)}>
            <circle cx="378" cy="86" r="1.4" fill="#ffffff" />
            <circle cx="456" cy="72" r="1.2" fill="#e0e7ff" />
            <circle cx="584" cy="158" r="1.5" fill="#ffffff" />
            <circle cx="242" cy="164" r="1.1" fill="#c7d2fe" />
          </g>
        </svg>
      );

    /* 12. Titan Mist — warm dusk-amber & twilight lavender cloud strata over ringed horizon */
    case 'titan-mist':
      return (
        <svg
          viewBox="0 0 640 320"
          preserveAspectRatio="xMidYMax slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.14" />
              <stop offset="52%" stopColor="#fde68a" stopOpacity="0.3" />
              <stop offset="78%" stopColor="#c4b5fd" stopOpacity="0.46" />
              <stop offset="100%" stopColor="#4338ca" stopOpacity="0.64" />
            </linearGradient>
            <radialGradient id={`${uid}-sun`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.92" />
              <stop offset="48%" stopColor="#f59e0b" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="640" height="320" fill={`url(#${uid}-bg)`} />

          {/* Warm Titan horizon glow */}
          <circle
            cx="504"
            cy="214"
            r="112"
            fill={`url(#${uid}-sun)`}
            className="sf-cosmic-nebula-glide"
            style={delay(0.5)}
          />

          {/* Faint distant Saturn ring arc in the golden-lavender mist */}
          <ellipse
            cx="504"
            cy="218"
            rx="154"
            ry="28"
            transform="rotate(-12 504 218)"
            fill="none"
            stroke="#fef3c7"
            strokeWidth="2.4"
            strokeOpacity="0.58"
            className="sf-cosmic-ring-breathe"
            style={delay(2)}
          />

          {/* Soft atmospheric cloud strata */}
          <g className="sf-cosmic-drift-x" style={delay(1.3)}>
            <path
              d="M 120 264 Q 320 226 520 250 T 660 236 L 660 324 L 120 324 Z"
              fill="#6366f1"
              fillOpacity="0.22"
            />
          </g>
          <g className="sf-cosmic-drift-y" style={delay(4.1)}>
            <path
              d="M 0 288 Q 220 254 440 278 T 660 266 L 660 324 L 0 324 Z"
              fill="#312e81"
              fillOpacity="0.26"
            />
          </g>
        </svg>
      );
  }
};

export const CosmicCardBackdrop: React.FC<CosmicCardBackdropProps> = ({
  variant,
  intensity = 'balanced',
  scrim = 'top-left',
  surface = 'auto',
  phase = 0,
  className = '',
}) => {
  const rawId = useId();
  const uid = rawId.replace(/:/g, '');

  const delay = (offset: number): React.CSSProperties => ({
    animationDelay: `${-((phase * 4.3 + offset) % 36).toFixed(2)}s`,
  });

  return (
    <div
      aria-hidden="true"
      className={`sf-cosmic-backdrop-layer pointer-events-none select-none absolute inset-0 -z-[1] overflow-hidden rounded-[inherit] transition-opacity duration-500 ${INTENSITY_OPACITY[intensity]} ${className}`}
    >
      {renderScene(variant, { uid, delay })}

      {surface === 'dark' ? (
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{ background: DARK_SCRIM_GRADIENTS[scrim] }}
        />
      ) : (
        <>
          {/* Light Mode Legibility Scrim — preserves crisp white reading zone while opening serene horizon contrast */}
          <div
            className="absolute inset-0 dark:hidden transition-opacity duration-300"
            style={{ background: LIGHT_SCRIM_GRADIENTS[scrim] }}
          />

          {/* Dark Mode Glass Scrim — keeps bright cosmic highlights soft & legible under white typography */}
          <div
            className="hidden dark:block absolute inset-0 transition-opacity duration-300"
            style={{ background: DARK_SCRIM_GRADIENTS[scrim] }}
          />
        </>
      )}
    </div>
  );
};
