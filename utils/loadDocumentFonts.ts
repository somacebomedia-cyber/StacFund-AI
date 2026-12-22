// utils/loadDocumentFonts.ts
/**
 * Lazily injects export-only Google Font families (Lato, Cormorant Garamond,
 * Unbounded, Source Serif 4) the first time a document/pitch studio opens.
 * Keeps initial landing and dashboard first paint free of 4 render-blocking
 * font stylesheets on mobile 3G/4G connections.
 */

const STUDIO_FONTS_LINK_ID = 'stacfund-studio-fonts-css';
const STUDIO_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Lato:wght@300;400;700;900&family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400&family=Unbounded:wght@400;600;700;800&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;0,8..60,700;1,8..60,400&display=swap';

let loadPromise: Promise<void> | null = null;

export function ensureDocumentFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  if (loadPromise) return loadPromise;

  loadPromise = new Promise<void>((resolve) => {
    const existing = document.getElementById(STUDIO_FONTS_LINK_ID) as HTMLLinkElement | null;
    if (existing) {
      resolve();
      return;
    }

    const link = document.createElement('link');
    link.id = STUDIO_FONTS_LINK_ID;
    link.rel = 'stylesheet';
    link.href = STUDIO_FONTS_HREF;
    link.onload = () => {
      if (document.fonts && typeof document.fonts.ready?.then === 'function') {
        document.fonts.ready.then(() => resolve()).catch(() => resolve());
      } else {
        resolve();
      }
    };
    link.onerror = () => resolve();
    document.head.appendChild(link);
  });

  return loadPromise;
}
