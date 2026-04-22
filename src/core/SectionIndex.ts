import type Lenis from 'lenis';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * SectionIndex
 * A fixed side rail that highlights the active chapter by finding which
 * section currently contains the viewport center, and lets the user click
 * any entry to smoothly scroll to it via Lenis.
 */
export function initSectionIndex(lenis: Lenis): void {
  const items = Array.from(
    document.querySelectorAll<HTMLElement>('.section-index__item')
  );
  if (items.length === 0) return;

  const targets = new Map<string, HTMLElement>();
  for (const item of items) {
    const key = item.getAttribute('data-target');
    if (!key) continue;
    let sel: string;
    if (key === 'recipe') sel = '.scene-recipe';
    else if (key === 'menu') sel = '[data-menu]';
    else sel = `[data-scene="${key}"]`;
    const el = document.querySelector<HTMLElement>(sel);
    if (el) targets.set(key, el);
  }

  const setActive = (key: string): void => {
    for (const item of items) {
      const match = item.getAttribute('data-target') === key;
      if (match) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    }
  };

  const syncFromScroll = (): void => {
    const mid = window.innerHeight * 0.5;
    let best: { key: string; dist: number } | null = null;
    for (const [key, el] of targets) {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) continue;
      const center = (rect.top + rect.bottom) * 0.5;
      const dist = Math.abs(center - mid);
      if (!best || dist < best.dist) best = { key, dist };
    }
    if (best) setActive(best.key);
  };

  // Click to scroll
  for (const item of items) {
    item.addEventListener('click', () => {
      const key = item.getAttribute('data-target');
      if (!key) return;
      const target = targets.get(key);
      if (!target) return;
      lenis.scrollTo(target, { offset: 0, duration: 1.6 });
    });
  }

  ScrollTrigger.create({
    trigger: document.body,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: syncFromScroll
  });

  // Initial sync
  syncFromScroll();
}
