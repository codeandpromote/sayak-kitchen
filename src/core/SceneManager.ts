import * as THREE from 'three';
import { BaseScene } from '../scenes/BaseScene';
import type { SceneKey } from '../types';

const ALL_SCENE_CLASSES: string[] = [
  'is-hero-active',
  'is-ingredients-active',
  'is-prep-active',
  'is-fire-active',
  'is-craft-active',
  'is-rush-active',
  'is-plate-active',
  'is-recipe-active',
  'is-reset-active'
];

export class SceneManager {
  readonly renderer: THREE.WebGLRenderer;
  readonly canvas: HTMLCanvasElement;
  readonly clock = new THREE.Clock();
  readonly scenes = new Map<SceneKey, BaseScene>();

  active: SceneKey | null = null;
  private running = false;
  private rafId = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
  }

  onBeforeRender: (() => void) | null = null;

  register(key: SceneKey, scene: BaseScene): void {
    this.scenes.set(key, scene);
  }

  activate(key: SceneKey): void {
    if (this.active === key) return;
    const prev = this.active ? this.scenes.get(this.active) : null;
    const next = this.scenes.get(key);
    if (!next) return;

    prev?.onDeactivate();
    next.onActivate();
    this.active = key;

    const body = document.body;
    for (const cls of ALL_SCENE_CLASSES) body.classList.remove(cls);
    body.classList.add(`is-${key}-active`);

    // Make sure the camera matches the canvas on activation
    next.resize(this.canvas.clientWidth || window.innerWidth, this.canvas.clientHeight || window.innerHeight);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.clock.start();
    this.tick();
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  private tick = (): void => {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this.tick);
    const dt = this.clock.getDelta();
    const t = this.clock.getElapsedTime();
    const current = this.active ? this.scenes.get(this.active) : null;
    if (current) {
      current.update(dt, t);
      if (current.camera) {
        this.onBeforeRender?.();
        this.renderer.render(current.scene, current.camera);
      }
    }
  };

  resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);
    for (const scene of this.scenes.values()) scene.resize(w, h);
  }

  dispose(): void {
    this.stop();
    for (const s of this.scenes.values()) s.dispose();
    this.renderer.dispose();
  }
}
