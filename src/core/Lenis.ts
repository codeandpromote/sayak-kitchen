import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export interface LenisBundle {
  lenis: Lenis;
}

/**
 * Init Lenis smooth scroll and sync its RAF loop with GSAP's ticker.
 * ScrollTrigger is notified on every Lenis scroll so pinned sections stay accurate.
 */
export function initLenis(): LenisBundle {
  const lenis = new Lenis({
    duration: 1.6,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    wheelMultiplier: 0.85,
    touchMultiplier: 1.1,
    smoothWheel: true,
    syncTouch: true
  });

  lenis.on('scroll', ScrollTrigger.update);

  gsap.ticker.add((time) => {
    // gsap.ticker time is in seconds; lenis.raf expects ms
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  return { lenis };
}
