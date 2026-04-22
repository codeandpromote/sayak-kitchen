import * as THREE from 'three';
import { BaseScene } from './BaseScene';
import { safeLoadGLTF } from '../core/Loaders';

/**
 * RushScene
 * - Wide kitchen line: fridge, cabinets, stove, oven, sink along a horizontal axis.
 * - Camera dollies right-to-left for a cinematic pan.
 */
export class RushScene extends BaseScene {
  declare camera: THREE.PerspectiveCamera;
  private group = new THREE.Group();

  async load(onProgress?: (f: number) => void): Promise<void> {
    this.makeCamera(45);
    this.camera.position.set(-6, 2.5, 6);
    this.camera.lookAt(-5, 1, 0);

    this.addBlackFog(14, 48);
    this.addStandardLights({
      warmColor: 0xffb078,
      warmIntensity: 4.2,
      warmPos: [0, 3.5, 4],
      coolColor: 0x8fa8ff,
      coolIntensity: 1.82,
      coolPos: [0, 2.5, -4],
      hemiSky: 0x7a5a32,
      hemiGround: 0x2a1a15,
      hemiIntensity: 0.84,
      ambientIntensity: 0.42
    });

    const stoveGlow = new THREE.PointLight(0xff9040, 3.2, 9, 1.4);
    stoveGlow.position.set(0, 1.3, 0.5);
    this.scene.add(stoveGlow);

    const fridgeGlow = new THREE.PointLight(0x8fbde8, 1.5, 7, 1.5);
    fridgeGlow.position.set(-4, 1.6, -0.1);
    this.scene.add(fridgeGlow);

    this.scene.add(this.group);

    const assets: Array<{ url: string; pos: [number, number, number]; scale?: number; rotY?: number }> = [
      { url: '/models/Floor Kitchen.glb',          pos: [0, 0, 0], scale: 2.4 },
      { url: '/models/Fridge.glb',                 pos: [-4.0, 0, 0], scale: 1.1 },
      { url: '/models/Kitchen Cabinet.glb',        pos: [-2.2, 0, 0], scale: 1.0 },
      { url: '/models/Kitchen Cabinet Corner.glb', pos: [-0.9, 0, 0], scale: 1.0 },
      { url: '/models/Stove.glb',                  pos: [0.4, 0, 0], scale: 1.0 },
      { url: '/models/Extractorhood.glb',          pos: [0.4, 1.8, 0], scale: 1.0 },
      { url: '/models/Oven.glb',                   pos: [2.0, 0, 0], scale: 1.0 },
      { url: '/models/Kitchen Cabinet.glb',        pos: [3.2, 0, 0], scale: 1.0 },
      { url: '/models/Kitchentable Sink.glb',      pos: [4.5, 0, 0], scale: 1.0 }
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
    const x = THREE.MathUtils.lerp(-6, 6, this.progress);
    this.camera.position.x = x;
    this.camera.position.y = 2.5 + Math.sin(t * 0.35) * 0.08;
    this.camera.position.z = 6;
    this.camera.lookAt(x + 1, 1, 0);
  }
}
