import * as THREE from 'three';
import { BaseScene } from './BaseScene';
import { safeLoadGLTF } from '../core/Loaders';

/**
 * RecipeScene
 * - Ambient still life: jars, bottles, paper towel on a kitchen table.
 * - Camera mostly static with a slow sway — text drives the section.
 */
export class RecipeScene extends BaseScene {
  declare camera: THREE.PerspectiveCamera;
  private group = new THREE.Group();

  async load(onProgress?: (f: number) => void): Promise<void> {
    this.makeCamera(34);
    this.camera.position.set(0, 1.6, 4.2);
    this.camera.lookAt(0, 0.9, 0);

    this.addBlackFog(8, 28);
    this.addStandardLights({
      warmColor: 0xffc490,
      warmIntensity: 3.85,
      warmPos: [1.6, 2.4, 2.2],
      coolColor: 0x9ab6e8,
      coolIntensity: 0.98,
      coolPos: [-2.4, 1.2, -1.6],
      hemiSky: 0x7a5a32,
      hemiGround: 0x2a1a15,
      hemiIntensity: 0.805,
      ambientIntensity: 0.42
    });

    this.scene.add(this.group);

    const assets: Array<{ url: string; pos: [number, number, number]; scale?: number; rotY?: number }> = [
      { url: '/models/Kitchen Table.glb', pos: [0, 0, 0], scale: 1.2 },
      { url: '/models/Jars.glb',          pos: [-0.65, 0.82, 0.0], scale: 0.9, rotY: 0.2 },
      { url: '/models/Mustard Bottle.glb', pos: [-0.15, 0.82, 0.15], scale: 0.9, rotY: -0.15 },
      { url: '/models/Ketchup.glb',       pos: [0.25, 0.82, 0.1], scale: 0.9, rotY: 0.1 },
      { url: '/models/Paper Towel.glb',   pos: [0.75, 0.82, -0.1], scale: 0.9, rotY: 0.4 }
    ];

    const total = assets.length;
    let done = 0;
    await Promise.all(
      assets.map(async (a) => {
        const gltf = await safeLoadGLTF(a.url);
        done += 1;
        onProgress?.(done / total);
        if (!gltf) return;
        const root = gltf.scene;
        root.position.set(...a.pos);
        if (a.scale !== undefined) root.scale.setScalar(a.scale);
        if (a.rotY !== undefined) root.rotation.y = a.rotY;
        this.tuneRoot(root);
        this.group.add(root);
      })
    );

    this.loaded = true;
  }

  update(_dt: number, t: number): void {
    this.group.rotation.y = Math.sin(t * 0.18) * 0.06;
    this.camera.position.y = 1.6 + Math.sin(t * 0.3) * 0.05;
    this.camera.position.x = Math.sin(t * 0.22) * 0.15;
    this.camera.lookAt(0, 0.9, 0);
  }
}
