import * as THREE from 'three';
import { BaseScene } from './BaseScene';
import { safeLoadGLTF } from '../core/Loaders';
import { createSoftDiskTexture } from '../core/ParticleTextures';

/**
 * PrepScene — "Mise en Place"
 * Slow orbit around a steaming pot of stew on a wooden kitchen table,
 * surrounded by prepared ingredients. Steam rises as particle points.
 */
export class PrepScene extends BaseScene {
  declare camera: THREE.PerspectiveCamera;
  private group = new THREE.Group();

  private potWorldPos = new THREE.Vector3(0, 1.6, 0);

  private steam: THREE.Points | null = null;
  private steamMat: THREE.PointsMaterial | null = null;
  private steamPositions: Float32Array = new Float32Array(0);
  private steamVel: Float32Array = new Float32Array(0);
  private steamBase: Float32Array = new Float32Array(0);
  private readonly steamCount = 80;

  async load(onProgress?: (f: number) => void): Promise<void> {
    this.makeCamera(38);
    this.camera.position.set(2.8, 2.1, 3.2);
    this.camera.lookAt(0, 1.0, 0);

    this.addBlackFog(8, 28);

    const ambient = new THREE.AmbientLight(0xffe4c2, 0.28);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0xffd4a0, 0x2a1a15, 0.85);
    this.scene.add(hemi);

    const warmKey = new THREE.PointLight(0xffb070, 5.0, 26, 1.2);
    warmKey.position.set(2.2, 3.0, 2.5);
    this.scene.add(warmKey);

    const coolRim = new THREE.PointLight(0x8fa8ff, 1.3, 20, 1.3);
    coolRim.position.set(-3, 1.5, -2);
    this.scene.add(coolRim);

    this.scene.add(this.group);

    const assets: Array<{ url: string; pos: [number, number, number]; scale: number; rotY?: number; rotZ?: number }> = [
      { url: '/models/Kitchen Table.glb',  pos: [0, 0, 0],            scale: 1.15 },
      { url: '/models/Pot of Stew.glb',    pos: [0, 1.0, 0],          scale: 1.25 },
      { url: '/models/Cutting Board.glb',  pos: [-0.9, 1.02, 0.6],    scale: 0.9,  rotY: 0.3 },
      { url: '/models/Chef Knife.glb',     pos: [-0.9, 1.08, 0.8],    scale: 0.8,  rotY: -0.4, rotZ: -0.1 },
      { url: '/models/Cut tomatoes.glb',   pos: [-0.95, 1.08, 0.5],   scale: 0.9 },
      { url: '/models/Onion cut.glb',      pos: [-0.75, 1.08, 0.45],  scale: 0.9 },
      { url: '/models/Jars.glb',           pos: [1.0, 1.02, -0.3],    scale: 0.9 },
      { url: '/models/Mustard Bottle.glb', pos: [1.25, 1.02, -0.55],  scale: 0.85 }
    ];

    const total = assets.length;
    let done = 0;
    await Promise.all(
      assets.map(async (a) => {
        try {
          const gltf = await safeLoadGLTF(a.url);
          done += 1;
          onProgress?.(done / total);
          if (!gltf) return;
          const root = gltf.scene;
          root.position.set(...a.pos);
          root.scale.setScalar(a.scale);
          if (a.rotY !== undefined) root.rotation.y = a.rotY;
          if (a.rotZ !== undefined) root.rotation.z = a.rotZ;
          this.tuneRoot(root);
          this.group.add(root);
        } catch (err) {
          // eslint-disable-next-line no-console
          console.warn('PrepScene: failed to load', a.url, err);
        }
      })
    );

    this.buildSteam();

    this.loaded = true;
  }

  private buildSteam(): void {
    const n = this.steamCount;
    this.steamPositions = new Float32Array(n * 3);
    this.steamBase = new Float32Array(n * 3);
    this.steamVel = new Float32Array(n * 3);

    for (let i = 0; i < n; i++) {
      this.seedParticle(i);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.steamPositions, 3));

    this.steamMat = new THREE.PointsMaterial({
      size: 0.08,
      color: 0xeedcc2,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      map: createSoftDiskTexture()
    });

    this.steam = new THREE.Points(geo, this.steamMat);
    this.scene.add(this.steam);
  }

  private seedParticle(i: number): void {
    const angle = Math.random() * Math.PI * 2;
    const r = Math.random() * 0.15;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    const yOff = Math.random() * 0.3;
    const baseY = 1.6 + yOff;

    this.steamBase[i * 3 + 0] = x;
    this.steamBase[i * 3 + 1] = baseY;
    this.steamBase[i * 3 + 2] = z;

    this.steamPositions[i * 3 + 0] = x;
    this.steamPositions[i * 3 + 1] = baseY;
    this.steamPositions[i * 3 + 2] = z;

    this.steamVel[i * 3 + 0] = (Math.random() - 0.5) * 0.04;
    this.steamVel[i * 3 + 1] = 0.14 + Math.random() * 0.08;
    this.steamVel[i * 3 + 2] = (Math.random() - 0.5) * 0.04;
  }

  /** World-space anchor for the hotspot system. */
  get hotspotPosition(): THREE.Vector3 {
    return this.potWorldPos;
  }

  update(dt: number, t: number): void {
    const p = this.progress;

    // Slow orbit around the pot
    this.camera.position.x = Math.sin(t * 0.15 + p * 1.2) * 3.2;
    this.camera.position.z = Math.cos(t * 0.15 + p * 1.2) * 3.2;
    this.camera.position.y = 1.9 + Math.sin(t * 0.3) * 0.08;
    this.camera.lookAt(0, 1.0, 0);

    // Advance steam particles
    if (this.steam) {
      const pos = this.steam.geometry.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      for (let i = 0; i < this.steamCount; i++) {
        const ix = i * 3;
        arr[ix + 0] += this.steamVel[ix + 0] * dt;
        arr[ix + 1] += this.steamVel[ix + 1] * dt;
        arr[ix + 2] += this.steamVel[ix + 2] * dt;

        // Subtle wobble on X/Z as steam rises
        arr[ix + 0] += Math.sin(t * 1.2 + i) * 0.0008;
        arr[ix + 2] += Math.cos(t * 1.1 + i * 0.7) * 0.0008;

        if (arr[ix + 1] > 2.6) {
          this.seedParticle(i);
          arr[ix + 0] = this.steamBase[ix + 0];
          arr[ix + 1] = this.steamBase[ix + 1];
          arr[ix + 2] = this.steamBase[ix + 2];
        }
      }
      pos.needsUpdate = true;
    }

    if (this.steamMat) {
      const fade = p > 0.6 ? THREE.MathUtils.clamp(1 - (p - 0.6) / 0.4, 0.6, 1) : 1;
      this.steamMat.opacity = 0.42 * fade;
    }
  }
}
