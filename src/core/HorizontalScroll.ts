import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * HorizontalScroll
 * Pins `.menu__viewport` and translates `.menu__row` on X for a classic
 * scroll-jacked gallery. Distance is recomputed on refresh so fonts loading
 * or the window resizing doesn't leave dead scroll at the end.
 */
export function initHorizontalMenu(): void {
  const section = document.querySelector<HTMLElement>('[data-menu]');
  const viewport = document.querySelector<HTMLElement>('[data-menu-viewport]');
  const row = document.querySelector<HTMLElement>('[data-menu-row]');
  const bar = document.querySelector<HTMLElement>('[data-menu-progress-bar]');
  if (!section || !viewport || !row) return;

  const getDistance = (): number => Math.max(0, row.scrollWidth - viewport.clientWidth);

  gsap.to(row, {
    x: () => -getDistance(),
    ease: 'none',
    scrollTrigger: {
      trigger: viewport,
      start: 'top top',
      end: () => `+=${getDistance()}`,
      pin: true,
      scrub: 1,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        if (bar) bar.style.width = `${self.progress * 100}%`;
      }
    }
  });

  // If the viewport resizes (fonts settling, orientation change), recompute.
  window.addEventListener('resize', () => ScrollTrigger.refresh());
}
