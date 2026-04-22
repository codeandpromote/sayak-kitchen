import { gsap } from 'gsap';

export interface PreloaderHandles {
  setProgress: (fraction: number) => void;
  markReady: () => Promise<void>;
}

/**
 * Manages preloader DOM: progress bar fill, percent text, and the
 * "Enter Kitchen" click-to-enter gesture. Resolves when the user clicks.
 */
export function createPreloader(onEnter: () => void): PreloaderHandles {
  const root = document.querySelector<HTMLElement>('.preloader-master');
  const bar = document.querySelector<HTMLElement>('[data-preloader-bar]');
  const num = document.querySelector<HTMLElement>('[data-preloader-num]');
  const btn = document.querySelector<HTMLButtonElement>('[data-preloader-enter]');

  if (!root || !bar || !num || !btn) {
    throw new Error('Preloader: missing required DOM nodes');
  }

  let displayed = 0;

  const setProgress = (fraction: number): void => {
    const target = Math.max(0, Math.min(1, fraction));
    gsap.to(
      { v: displayed },
      {
        v: target,
        duration: 0.4,
        ease: 'power2.out',
        onUpdate: function () {
          const v = this.targets()[0].v as number;
          displayed = v;
          bar.style.setProperty('--progress', `${(v * 100).toFixed(1)}%`);
          num.textContent = `${Math.round(v * 100)}%`;
        }
      }
    );
  };

  const markReady = async (): Promise<void> => {
    setProgress(1);
    await new Promise((r) => setTimeout(r, 400));
    btn.disabled = false;
    return new Promise<void>((resolve) => {
      const handler = () => {
        btn.removeEventListener('click', handler);
        document.body.classList.remove('is-loading');
        onEnter();
        resolve();
      };
      btn.addEventListener('click', handler, { once: true });
    });
  };

  return { setProgress, markReady };
}
