import * as THREE from 'three';
import type { SceneManager } from './SceneManager';
import type { SceneKey } from '../types';

interface HotspotConfig {
  key: string;
  scene: SceneKey;
  worldPos: THREE.Vector3;
  quote: string;
  num: string;
}

/**
 * Hotspots
 * Projects a world-space anchor point for each scene into screen space
 * every frame and parks a pulsing DOM dot there. Clicking opens a modal
 * with an original quote.
 */
export class Hotspots {
  private manager: SceneManager;
  private v = new THREE.Vector3();
  private configs: HotspotConfig[];
  private els = new Map<string, HTMLElement>();

  constructor(manager: SceneManager) {
    this.manager = manager;
    this.configs = [
      {
        key: 'market',
        scene: 'ingredients',
        num: '01',
        worldPos: new THREE.Vector3(0, 1.0, 0),
        quote: 'Good cooking starts at a stall at dawn, where you ask the onion grower how his week has been.'
      },
      {
        key: 'prep',
        scene: 'prep',
        num: '02',
        worldPos: new THREE.Vector3(0, 1.8, 0),
        quote: 'Silence is the ingredient you will not find written on any recipe card. Keep a jar of it by the stove.'
      },
      {
        key: 'fire',
        scene: 'fire',
        num: '03',
        worldPos: new THREE.Vector3(0, 1.1, 0),
        quote: 'You do not argue with a pan. You watch it, you learn what it wants, and you meet it there.'
      },
      {
        key: 'craft',
        scene: 'craft',
        num: '04',
        worldPos: new THREE.Vector3(0, 0.8, 0),
        quote: 'A plate is never assembled. It is earned, one small decision stacked on top of another.'
      },
      {
        key: 'rush',
        scene: 'rush',
        num: '05',
        worldPos: new THREE.Vector3(0, 1.4, 0),
        quote: 'From outside the line it looks like violence. From inside, it is only a rhythm the prep laid down.'
      },
      {
        key: 'plate',
        scene: 'plate',
        num: '06',
        worldPos: new THREE.Vector3(0, 1.0, 0),
        quote: 'The plate leaves the pass and is no longer yours. The last thing a cook learns is how to let go.'
      }
    ];

    // Cache element refs
    document.querySelectorAll<HTMLElement>('[data-hotspot]').forEach((el) => {
      const k = el.getAttribute('data-hotspot');
      if (k) this.els.set(k, el);
    });

    // Click handlers
    for (const c of this.configs) {
      const el = this.els.get(c.key);
      if (!el) continue;
      el.addEventListener('click', () => this.openModal(c));
    }

    // Modal close handlers
    document.querySelectorAll<HTMLElement>('[data-insight-modal-close]').forEach((el) => {
      el.addEventListener('click', () => this.closeModal());
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.closeModal();
    });
  }

  /** Called each frame before renderer.render. */
  update(): void {
    const active = this.manager.active;
    for (const c of this.configs) {
      const el = this.els.get(c.key);
      if (!el) continue;
      if (c.scene !== active) {
        el.style.setProperty('--opacity', '0');
        continue;
      }
      const scene = this.manager.scenes.get(c.scene);
      if (!scene?.camera) continue;
      this.v.copy(c.worldPos).project(scene.camera);
      const x = (this.v.x * 0.5 + 0.5) * window.innerWidth;
      const y = (-this.v.y * 0.5 + 0.5) * window.innerHeight;
      el.style.setProperty('--x', `${x}px`);
      el.style.setProperty('--y', `${y}px`);
      el.style.setProperty('--opacity', this.v.z > 1 ? '0' : '1');
    }
  }

  private openModal(c: HotspotConfig): void {
    const modal = document.querySelector<HTMLElement>('[data-insight-modal]');
    const qEl = document.querySelector<HTMLElement>('[data-insight-quote]');
    const nEl = document.querySelector<HTMLElement>('[data-insight-num]');
    if (!modal || !qEl || !nEl) return;
    qEl.textContent = `“${c.quote}”`;
    nEl.textContent = c.num;
    modal.setAttribute('aria-hidden', 'false');
  }

  private closeModal(): void {
    const modal = document.querySelector<HTMLElement>('[data-insight-modal]');
    modal?.setAttribute('aria-hidden', 'true');
  }
}
