import { gsap } from 'gsap';
import SplitType from 'split-type';

const SELECTORS = [
  '.hero__title__h1',
  '.hero__subt__text',
  '.section__title',
  '.section__subt',
  '.section__body',
  '.parag',
  '.recipe__text',
  '.footer__eyebrow',
  '.footer__mark'
].join(',');

/**
 * Word-split reveal: each word gets wrapped, clipped by an overflow:hidden parent,
 * and swept up on scroll enter. Applied once per element.
 */
export function initTextReveals(): void {
  const nodes = document.querySelectorAll<HTMLElement>(SELECTORS);

  nodes.forEach((el) => {
    if (el.dataset.splitDone === '1') return;
    el.dataset.splitDone = '1';

    const split = new SplitType(el, { types: 'words', wordClass: 'word' });
    const words = split.words ?? [];

    words.forEach((word) => {
      const w = word as HTMLElement;
      const wrap = document.createElement('span');
      wrap.style.overflow = 'hidden';
      wrap.style.display = 'inline-block';
      wrap.style.verticalAlign = 'baseline';
      wrap.style.lineHeight = '1';
      w.parentNode?.insertBefore(wrap, w);
      wrap.appendChild(w);
      w.style.display = 'inline-block';
      w.style.willChange = 'transform, opacity';
    });

    gsap.fromTo(
      words,
      { yPercent: 120, opacity: 0 },
      {
        yPercent: 0,
        opacity: 1,
        stagger: 0.04,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 85%',
          once: true
        }
      }
    );
  });
}
