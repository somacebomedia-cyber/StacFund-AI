// utils/celebrate.ts
/**
 * Fires a lightweight celebration burst using canvas-confetti (dynamically imported
 * so it stays out of the initial bundle). Respects prefers-reduced-motion.
 */

export async function triggerCelebration(variant: 'onboarding' | 'submission' = 'onboarding'): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const mod = await import('canvas-confetti');
    const confetti = mod.default;
    const colors = ['#a855f7', '#6366f1', '#10b981', '#f59e0b', '#ffffff'];

    if (variant === 'submission') {
      confetti({
        particleCount: 75,
        spread: 75,
        origin: { y: 0.65 },
        colors,
        disableForReducedMotion: true,
      });
      window.setTimeout(() => {
        confetti({
          particleCount: 45,
          angle: 60,
          spread: 55,
          origin: { x: 0.1, y: 0.7 },
          colors,
          disableForReducedMotion: true,
        });
        confetti({
          particleCount: 45,
          angle: 120,
          spread: 55,
          origin: { x: 0.9, y: 0.7 },
          colors,
          disableForReducedMotion: true,
        });
      }, 220);
    } else {
      confetti({
        particleCount: 65,
        spread: 70,
        origin: { y: 0.6 },
        colors,
        disableForReducedMotion: true,
      });
    }
  } catch {
    // Celebration is purely decorative — never block user flow
  }
}
