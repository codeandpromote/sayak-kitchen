import { gsap } from 'gsap';

/**
 * Custom cursor. Follows mouse with quickTo for sub-frame smoothness.
 * Elements with [data-cursor-insight="..."] get a pill-style label on hover.
 */
export function initCursor(): void {
  const el = document.querySelector<HTMLElement>('.cursor-insight');
  const textEl = document.querySelector<HTMLElement>('.cursor-insight__text');
  if (!el || !textEl) return;

  // coarse pointer devices skip the cursor entirely
  if (window.matchMedia('(pointer: coarse)').matches) {
    el.style.display = 'none';
    document.body.style.cursor = 'auto';
    return;
  }

  // Start hidden off-screen
  gsap.set(el, { x: -100, y: -100 });

  const xTo = gsap.quickTo(el, 'x', { duration: 0.25, ease: 'power3.out' });
  const yTo = gsap.quickTo(el, 'y', { duration: 0.25, ease: 'power3.out' });

  window.addEventListener('mousemove', (e) => {
    xTo(e.clientX);
    yTo(e.clientY);
  });

  window.addEventListener('mouseleave', () => {
    gsap.to(el, { opacity: 0, duration: 0.2 });
  });
  window.addEventListener('mouseenter', () => {
    gsap.to(el, { opacity: 1, duration: 0.2 });
  });

  // Delegated hover for anything with data-cursor-insight
  document.addEventListener(
    'mouseover',
    (e) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('[data-cursor-insight]');
      if (!t) return;
      const label = t.getAttribute('data-cursor-insight') || '';
      textEl.textContent = label;
      document.body.classList.add('is-cursor-hover');
    },
    true
  );

  document.addEventListener(
    'mouseout',
    (e) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('[data-cursor-insight]');
      if (!t) return;
      const related = e.relatedTarget as HTMLElement | null;
      if (related && t.contains(related)) return;
      document.body.classList.remove('is-cursor-hover');
    },
    true
  );
}
