import * as THREE from 'three';
import { BaseScene } from './BaseScene';
import { safeLoadGLTF } from '../core/Loaders';

/**
 * IngredientsScene
 * - Six crates arranged in a semicircle; camera orbits on scroll.
 * - Each crate bobs gently on a per-mesh phase offset.
 */
export class IngredientsScene extends BaseScene {
  declare camera: THREE.PerspectiveCamera;
  private group = new THREE.Group();
  private crates: Array<{ obj: THREE.Object3D; baseY: number; phase: number }> = [];

  async load(onProgress?: (f: number) => void): Promise<void> {
    this.makeCamera(35);
    this.camera.position.set(0, 3, 8);
    this.camera.lookAt(0, 0, 0);

    this.addBlackFog(10, 36);
    this.addStandardLights({
      warmColor: 0xffb070,
      warmIntensity: 4.55,
      warmPos: [3, 4, 3],
      coolColor: 0x8fb4e8,
      coolIntensity: 1.54,
      coolPos: [-4, 2, -3],
      hemiSky: 0x8a6a3a,
      hemiGround: 0x2a1a15,
      hemiIntensity: 0.91,
      ambientIntensity: 0.42
    });

    this.scene.add(this.group);

    const urls = [
      '/models/Crate of Tomatoes.glb',
      '/models/Crate of Onions.glb',
      '/models/Crate of Carrots.glb',
      '/models/Crate of Potatoes.glb',
      '/models/Crate Lettuce.glb',
      '/models/Crate Cheese.glb'
    ];

    const total = urls.length;
    let done = 0;
    const radius = 3.2;

    await Promise.all(
      urls.map(async (url, i) => {
        const gltf = await safeLoadGLTF(url);
        done += 1;
        onProgress?.(done / total);
        if (!gltf) return;
        const root = gltf.scene;
        const angle = Math.PI * (0.15 + (i / (urls.length - 1)) * 0.7);
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius * 0.8 - 0.6;
        root.position.set(x, 0, z);
        root.rotation.y = -angle + Math.PI * 0.5;
        root.scale.setScalar(1.1);
        this.tuneRoot(root);
        this.group.add(root);
        this.crates.push({ obj: root, baseY: 0, phase: i * 0.9 });
      })
    );

    this.loaded = true;
  }

  update(_dt: number, t: number): void {
    const p = this.progress;
    const angle = p * Math.PI * 0.8;
    this.camera.position.x = Math.sin(angle) * 8;
    this.camera.position.z = Math.cos(angle) * 8;
    this.camera.position.y = 3 + Math.sin(t * 0.4) * 0.12;
    this.camera.lookAt(0, 0.4, 0);

    for (const c of this.crates) {
      c.obj.position.y = c.baseY + Math.sin(t * 0.9 + c.phase) * 0.08;
      c.obj.rotation.y += 0.0015;
    }
  }
}
