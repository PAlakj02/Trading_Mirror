import { useEffect } from 'react';
import Lenis from 'lenis';

// The single Lenis instance for the page, kept here so scrollToTop() can
// reset it, the browser's own window.scrollTo alone gets overridden by
// Lenis's internally tracked scroll position.
let activeLenis: Lenis | null = null;

/** Jump (no animation) to the top of the page. Used on every page/screen
 *  change: the app swaps sections in place instead of loading new URLs, so
 *  without this a new page would open at the previous page's scroll depth. */
export function scrollToTop() {
  if (activeLenis) activeLenis.scrollTo(0, { immediate: true, force: true });
  window.scrollTo(0, 0);
}

/** Eases the whole document's scroll instead of the default jumpy browser
 *  scroll, purely a scroll-physics upgrade, no layout or DOM changes. */
export function useSmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const lenis = new Lenis({
      duration: 1.0,
      easing: (t: number) => 1 - Math.pow(1 - t, 3),
    });
    activeLenis = lenis;

    let rafId: number;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      if (activeLenis === lenis) activeLenis = null;
    };
  }, []);
}
