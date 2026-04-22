import * as THREE from 'three';
import { BaseScene } from './BaseScene';
import { safeLoadGLTF } from '../core/Loaders';

/**
 * CraftScene
 * - Burger assembly: layers drop in on scroll thresholds with a slight Y drop + fade.
 * - Camera orbits 0..90deg around the plate as progress rolls.
 */
interface Layer {
  obj: THREE.Object3D;
  threshold: number;
  baseY: number;
}

export class CraftScene extends BaseScene {
  declare camera: THREE.PerspectiveCamera;
  private group = new THREE.Group();
  private layers: Layer[] = [];

  async load(onProgress?: (f: number) => void): Promise<void> {
    this.makeCamera(38);
    this.camera.position.set(0, 1.4, 4.2);
    this.camera.lookAt(0, 0.5, 0);

    this.addBlackFog(7, 26);
    this.addStandardLights({
      warmColor: 0xffa858,
      warmIntensity: 5.95,
      warmPos: [2, 3.2, 2.2],
      coolColor: 0x8fa8ff,
      coolIntensity: 1.54,
      coolPos: [-2.5, 1.3, -1.8],
      hemiSky: 0x8a6232,
      hemiGround: 0x2a1a15,
      hemiIntensity: 0.91,
      ambientIntensity: 0.42
    });

    this.scene.add(this.group);

    const plate = await safeLoadGLTF('/models/Plate.glb');
    if (plate) {
      plate.scene.position.set(0, 0, 0);
      plate.scene.scale.setScalar(1.1);
      this.tuneRoot(plate.scene);
      this.group.add(plate.scene);
    }

    const layerSpecs: Array<{ url: string; threshold: number; baseY: number; scale?: number }> = [
      { url: '/models/burger bun bottom.glb', threshold: 0.0,  baseY: 0.10, scale: 1.0 },
      { url: '/models/Vegie burger patty.glb', threshold: 0.2, baseY: 0.25, scale: 1.0 },
      { url: '/models/Cheese slice.glb',       threshold: 0.4, baseY: 0.36, scale: 1.0 },
      { url: '/models/Lettuce cut.glb',        threshold: 0.55, baseY: 0.44, scale: 1.0 },
      { url: '/models/Cut tomatoes.glb',       threshold: 0.7,  baseY: 0.52, scale: 1.0 },
      { url: '/models/Onion rings.glb',        threshold: 0.8,  baseY: 0.60, scale: 1.0 },
      { url: '/models/Burger bun top.glb',     threshold: 0.9,  baseY: 0.72, scale: 1.0 }
    ];

    const total = layerSpecs.length + 1;
    let done = 1;
    onProgress?.(done / total);

    for (const spec of layerSpecs) {
      const gltf = await safeLoadGLTF(spec.url);
      done += 1;
      onProgress?.(done / total);
      if (!gltf) continue;
      const root = gltf.scene;
      root.position.set(0, spec.baseY + 1.2, 0);
      if (spec.scale) root.scale.setScalar(spec.scale);
      this.tuneRoot(root);
      this.setOpacity(root, 0);
      this.group.add(root);
      this.layers.push({ obj: root, threshold: spec.threshold, baseY: spec.baseY });
    }

    this.loaded = true;
  }

  private setOpacity(root: THREE.Object3D, alpha: number): void {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!m) continue;
        m.transparent = true;
        m.opacity = alpha;
        m.depthWrite = alpha > 0.95;
      }
      mesh.visible = alpha > 0.01;
    });
  }

  private updateLayer(layer: Layer): void {
    const window = 0.1;
    const k = THREE.MathUtils.clamp((this.progress - layer.threshold) / window, 0, 1);
    const eased = k * k * (3 - 2 * k);
    layer.obj.position.y = layer.baseY + (1 - eased) * 1.2;
    this.setOpacity(layer.obj, eased);
  }

  update(_dt: number, t: number): void {
    for (const layer of this.layers) this.updateLayer(layer);

    const angle = this.progress * Math.PI * 0.5;
    const r = 4.2;
    this.camera.position.x = Math.sin(angle) * r;
    this.camera.position.z = Math.cos(angle) * r;
    this.camera.position.y = 1.4 + Math.sin(t * 0.4) * 0.05;
    this.camera.lookAt(0, 0.45, 0);
  }
}
