import * as THREE from 'three';
import { BaseScene } from './BaseScene';
import { safeLoadGLTF } from '../core/Loaders';

/**
 * ResetScene
 * - Build, serve, clear — the plate is assembled layer by layer, eaten, left
 *   dirty, then cleared. The table is the only constant.
 * - All objects live on the kitchen table at y ~= 1.0. Each food layer has a
 *   fade-in window, a hold, and a fade-out window. The top cover layers share
 *   the same vanishing frame (the plate is eaten) while the plate itself
 *   crossfades with a dirty plate, which then fades out to an empty table.
 */
interface ResetLayer {
  root: THREE.Object3D;
  fadeInStart: number;
  fadeInEnd: number;
  fadeOutStart: number;
  fadeOutEnd: number;
  baseY: number;
  dropFrom: number;
}

export class ResetScene extends BaseScene {
  declare camera: THREE.PerspectiveCamera;
  private group = new THREE.Group();
  private layers: ResetLayer[] = [];

  async load(onProgress?: (f: number) => void): Promise<void> {
    this.makeCamera(38);
    this.camera.position.set(2, 1.9, 3.2);
    this.camera.lookAt(0, 1.0, 0);

    this.addBlackFog(8, 26);
    this.addStandardLights({
      warmIntensity: 4.8,
      coolIntensity: 1.3,
      hemiIntensity: 0.8,
      ambientIntensity: 0.28
    });

    this.scene.add(this.group);

    // Spec: url, baseY, scale, fade windows, dropFrom. Table is always-on.
    // The plate uses a long hold (0.3 -> 0.70) then fades out as the dirty
    // plate fades in, so they crossfade cleanly at ~0.77.
    const specs: Array<{
      url: string;
      baseY: number;
      scale: number;
      windows: [number, number, number, number];
      dropFrom: number;
      alwaysOn?: boolean;
    }> = [
      // Table — always on, no fade
      { url: '/models/Kitchen Table.glb', baseY: 0, scale: 1.15, windows: [0, 0, 1.01, 1.02], dropFrom: 0, alwaysOn: true },
      // Plate — fades in 0.15->0.30, holds, fades out 0.70->0.85 (crossfades with dirty plate)
      { url: '/models/Plate.glb', baseY: 1.0, scale: 1.0, windows: [0.15, 0.30, 0.70, 0.85], dropFrom: 0 },
      // Burger bun bottom — drops in
      { url: '/models/Burger buns.glb', baseY: 1.05, scale: 0.85, windows: [0.30, 0.40, 0.55, 0.65], dropFrom: 1.2 },
      // Patty
      { url: '/models/Burger patty.glb', baseY: 1.08, scale: 0.85, windows: [0.35, 0.45, 0.55, 0.65], dropFrom: 1.0 },
      // Cheese
      { url: '/models/Cheese slice.glb', baseY: 1.11, scale: 0.85, windows: [0.40, 0.50, 0.55, 0.65], dropFrom: 0.9 },
      // Top bun
      { url: '/models/Burger bun top.glb', baseY: 1.16, scale: 0.85, windows: [0.45, 0.55, 0.55, 0.65], dropFrom: 1.1 },
      // Dirty plate — crossfades in with plate out, then fades out to leave the empty table
      { url: '/models/Dirty Plate.glb', baseY: 1.0, scale: 1.0, windows: [0.70, 0.80, 0.90, 1.0], dropFrom: 0 }
    ];

    const total = specs.length;
    let done = 0;

    for (const spec of specs) {
      const gltf = await safeLoadGLTF(spec.url);
      done += 1;
      onProgress?.(done / total);
      if (!gltf) continue;
      const root = gltf.scene;
      root.position.set(0, spec.baseY + spec.dropFrom, 0);
      root.scale.setScalar(spec.scale);
      this.tuneRoot(root);

      if (spec.alwaysOn) {
        // Leave fully opaque; update() will not touch this root
        this.group.add(root);
        continue;
      }

      // Start hidden; the per-frame layerState call will stage it in.
      this.setOpacity(root, 0);
      this.group.add(root);
      this.layers.push({
        root,
        fadeInStart: spec.windows[0],
        fadeInEnd: spec.windows[1],
        fadeOutStart: spec.windows[2],
        fadeOutEnd: spec.windows[3],
        baseY: spec.baseY,
        dropFrom: spec.dropFrom
      });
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

  private updateLayer(layer: ResetLayer): void {
    const p = this.progress;
    let alpha = 0;
    if (p < layer.fadeInStart) alpha = 0;
    else if (p < layer.fadeInEnd) {
      const denom = Math.max(0.0001, layer.fadeInEnd - layer.fadeInStart);
      alpha = (p - layer.fadeInStart) / denom;
    } else if (p < layer.fadeOutStart) alpha = 1;
    else if (p < layer.fadeOutEnd) {
      const denom = Math.max(0.0001, layer.fadeOutEnd - layer.fadeOutStart);
      alpha = 1 - (p - layer.fadeOutStart) / denom;
    } else alpha = 0;

    // Smoothstep the fade for a softer edge
    const eased = alpha * alpha * (3 - 2 * alpha);

    // Drop tracks the same fade-in ramp: starts at dropFrom, lands at 0.
    const denomIn = Math.max(0.0001, layer.fadeInEnd - layer.fadeInStart);
    const dropProgress = p < layer.fadeInEnd ? (p - layer.fadeInStart) / denomIn : 1;
    const dropClamped = Math.max(0, Math.min(1, dropProgress));
    const dropEased = dropClamped * dropClamped * (3 - 2 * dropClamped);
    const yOffset = THREE.MathUtils.lerp(layer.dropFrom, 0, dropEased);

    layer.root.position.y = layer.baseY + yOffset;
    this.setOpacity(layer.root, eased);
  }

  update(_dt: number, t: number): void {
    for (const layer of this.layers) this.updateLayer(layer);

    // Slow push-in on z, subtle orbit on x, gentle y breathing.
    const p = this.progress;
    const z = THREE.MathUtils.lerp(4.0, 2.8, p);
    this.camera.position.x = Math.sin(t * 0.12 + p * 0.8) * 2.5;
    this.camera.position.z = z;
    this.camera.position.y = 1.9 + Math.sin(t * 0.35) * 0.08;
    this.camera.lookAt(0, 1.0, 0);
  }

  /** World anchor above the plate — unused for hotspots but consistent with siblings. */
  get hotspotPosition(): THREE.Vector3 {
    return new THREE.Vector3(0, 1.2, 0);
  }
}
