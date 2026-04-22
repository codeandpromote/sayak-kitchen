import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Observer } from 'gsap/Observer';
import type Lenis from 'lenis';

import { initLenis } from './core/Lenis';
import { SceneManager } from './core/SceneManager';
import { createPreloader } from './core/Preloader';
import { initCursor } from './core/Cursor';
import { AudioChapters } from './core/AudioChapters';
import { initTextReveals } from './core/TextReveals';
import { initSectionIndex } from './core/SectionIndex';
import { Hotspots } from './core/Hotspots';
import { initHorizontalMenu } from './core/HorizontalScroll';

import { HeroScene } from './scenes/HeroScene';
import { IngredientsScene } from './scenes/IngredientsScene';
import { PrepScene } from './scenes/PrepScene';
import { FireScene } from './scenes/FireScene';
import { CraftScene } from './scenes/CraftScene';
import { RushScene } from './scenes/RushScene';
import { PlateScene } from './scenes/PlateScene';
import { RecipeScene } from './scenes/RecipeScene';
import { ResetScene } from './scenes/ResetScene';

import type { SceneKey } from './types';
import { SCENE_KEYS } from './types';

import './style.css';

gsap.registerPlugin(ScrollTrigger, Observer);

async function main(): Promise<void> {
  // 1) Smooth scroll + GSAP ticker sync
  const { lenis } = initLenis();

  // 2) Custom cursor
  initCursor();

  // 3) Note (chef's letter) modal wiring
  wireNoteModal(lenis);

  // 4) WebGL canvas + scene manager
  const canvas = document.querySelector<HTMLCanvasElement>('[data-webgl]');
  if (!canvas) throw new Error('main: .webgl canvas not found');
  const sceneManager = new SceneManager(canvas);

  const hero = new HeroScene();
  const ingredients = new IngredientsScene();
  const prep = new PrepScene();
  const fire = new FireScene();
  const craft = new CraftScene();
  const rush = new RushScene();
  const plate = new PlateScene();
  const recipe = new RecipeScene();
  const reset = new ResetScene();

  sceneManager.register('hero', hero);
  sceneManager.register('ingredients', ingredients);
  sceneManager.register('prep', prep);
  sceneManager.register('fire', fire);
  sceneManager.register('craft', craft);
  sceneManager.register('rush', rush);
  sceneManager.register('plate', plate);
  sceneManager.register('recipe', recipe);
  sceneManager.register('reset', reset);

  const audio = new AudioChapters();

  // 5) Preloader — hero does real work, stubs contribute tiny constant weights
  const preloader = createPreloader(() => {
    // user clicked Enter Kitchen
    sceneManager.activate('hero');
    sceneManager.start();
    audio.activate('hero');
    // make sure ScrollTrigger picks up any layout changes
    ScrollTrigger.refresh();
  });

  // Weighted progress: hero counts for 0.7, each stub shares the remaining 0.3
  const heroWeight = 0.7;
  const stubWeight = 0.3 / 8;
  let heroFrac = 0;
  const stubFracs = new Map<SceneKey, number>();
  for (const k of SCENE_KEYS) if (k !== 'hero') stubFracs.set(k, 0);

  const pushProgress = (): void => {
    let total = heroFrac * heroWeight;
    for (const v of stubFracs.values()) total += v * stubWeight;
    preloader.setProgress(total);
  };

  const stubLoads: Array<Promise<void>> = [];
  const stubMap: Record<Exclude<SceneKey, 'hero'>, () => Promise<void>> = {
    ingredients: () => ingredients.load((f) => { stubFracs.set('ingredients', f); pushProgress(); }),
    prep:        () => prep.load(        (f) => { stubFracs.set('prep',        f); pushProgress(); }),
    fire:        () => fire.load(        (f) => { stubFracs.set('fire',        f); pushProgress(); }),
    craft:       () => craft.load(       (f) => { stubFracs.set('craft',       f); pushProgress(); }),
    rush:        () => rush.load(        (f) => { stubFracs.set('rush',        f); pushProgress(); }),
    plate:       () => plate.load(       (f) => { stubFracs.set('plate',       f); pushProgress(); }),
    recipe:      () => recipe.load(      (f) => { stubFracs.set('recipe',      f); pushProgress(); }),
    reset:       () => reset.load(       (f) => { stubFracs.set('reset',       f); pushProgress(); })
  };
  for (const fn of Object.values(stubMap)) stubLoads.push(fn());

  await Promise.all([
    hero.load((f) => {
      heroFrac = f;
      pushProgress();
    }),
    ...stubLoads
  ]);

  // 6) Scroll-driven scene activation + progress scrub
  attachSceneScrollTriggers(sceneManager, audio);

  // 7) Text reveals (word-split, scroll-triggered once)
  initTextReveals();

  // 8) Section index side rail
  initSectionIndex(lenis);

  // 8b) Horizontal-scroll menu gallery
  initHorizontalMenu();

  // 9) Hotspots (DOM dots projected from world anchors each frame)
  const hotspots = new Hotspots(sceneManager);
  sceneManager.onBeforeRender = () => hotspots.update();

  // 10) Resize
  window.addEventListener('resize', () => {
    sceneManager.resize();
    ScrollTrigger.refresh();
  });

  // 11) Refresh ScrollTrigger once custom fonts settle so triggers use final
  //     line heights and measured section offsets
  document.fonts?.ready?.then(() => {
    ScrollTrigger.refresh();
  });

  // 12) Hand off to user click
  await preloader.markReady();
}

function wireNoteModal(lenis: Lenis): void {
  const note = document.querySelector<HTMLElement>('[data-note]');
  const openBtn = document.querySelector<HTMLElement>('[data-note-open]');
  const closeBtns = document.querySelectorAll<HTMLElement>('[data-note-close]');
  const fader = document.querySelector<HTMLElement>('.note__fader');
  const content = document.querySelector<HTMLElement>('.note__content');
  const parags = document.querySelectorAll<HTMLElement>('.note__parag');
  if (!note || !openBtn || !fader || !content) return;

  // Prime hidden state so the opening tween has somewhere to move from
  gsap.set(fader, { opacity: 0 });
  gsap.set(content, { y: 30, opacity: 0 });
  gsap.set(parags, { y: 20, opacity: 0 });

  let isOpen = false;

  const open = (): void => {
    if (isOpen) return;
    isOpen = true;
    note.setAttribute('aria-hidden', 'false');
    lenis.stop();
    gsap.killTweensOf([fader, content, parags]);
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.to(fader, { opacity: 1, duration: 0.4 })
      .to(content, { y: 0, opacity: 1, duration: 0.7 }, '-=0.15')
      .to(parags, { y: 0, opacity: 1, duration: 0.6, stagger: 0.08 }, '-=0.5');
  };

  const close = (): void => {
    if (!isOpen) return;
    isOpen = false;
    gsap.killTweensOf([fader, content, parags]);
    const tl = gsap.timeline({
      defaults: { ease: 'power3.in' },
      onComplete: () => {
        note.setAttribute('aria-hidden', 'true');
        lenis.start();
      }
    });
    tl.to(parags, { y: 20, opacity: 0, duration: 0.25, stagger: 0.04 })
      .to(content, { y: 30, opacity: 0, duration: 0.35 }, '-=0.15')
      .to(fader, { opacity: 0, duration: 0.3 }, '-=0.2');
  };

  openBtn.addEventListener('click', open);
  closeBtns.forEach((el) => el.addEventListener('click', close));
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });
}

function attachSceneScrollTriggers(manager: SceneManager, audio: AudioChapters): void {
  const fader = document.querySelector<HTMLElement>('[data-scene-fader]');

  const swapTo = (key: SceneKey): void => {
    if (manager.active === key) return;
    if (!fader) {
      manager.activate(key);
      audio.activate(key);
      return;
    }
    // Three-beat crossfade: rise, swap at peak, fall. GSAP kills any in-flight tween.
    gsap.killTweensOf(fader);
    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
    tl.to(fader, { opacity: 1, duration: 0.32 })
      .call(() => {
        manager.activate(key);
        audio.activate(key);
      })
      .to(fader, { opacity: 0, duration: 0.55 }, '+=0.05');
  };

  const sections = document.querySelectorAll<HTMLElement>('section[data-scene]');
  sections.forEach((el) => {
    const key = el.getAttribute('data-scene') as SceneKey | null;
    if (!key) return;

    // Activation — crossfade-swap when the section's center crosses the viewport midline.
    ScrollTrigger.create({
      trigger: el,
      start: 'top 55%',
      end: 'bottom 45%',
      onEnter: () => swapTo(key),
      onEnterBack: () => swapTo(key)
    });

    // Progress scrub — smoothed with 0.8s lerp for buttery camera/object motion.
    ScrollTrigger.create({
      trigger: el,
      start: 'top bottom',
      end: 'bottom top',
      scrub: 0.8,
      onUpdate: (self) => {
        const scene = manager.scenes.get(key);
        if (scene) scene.progress = self.progress;
      }
    });
  });
}

main().catch((err) => {
  // Surface the error so a broken scene doesn't just leave a blank page
  // eslint-disable-next-line no-console
  console.error('[Sayak\'s Kitchen] boot failed:', err);
});
