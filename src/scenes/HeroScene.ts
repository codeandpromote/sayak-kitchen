import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { BaseScene } from './BaseScene';

const DRACO_DECODER = 'https://www.gstatic.com/draco/versioned/decoders/1.5.6/';

/**
 * HeroScene
 * - Round table, centered at origin, with a plated dinner sitting on top.
 * - Warm key "lamp" light above-right, cool rim light below-left, soft hemi fill.
 * - Group rotates slowly; camera breathes on the Y axis.
 * - Fog matches --black so meshes dissolve into the page background.
 */
export class HeroScene extends BaseScene {
  declare camera: THREE.PerspectiveCamera;

  private group = new THREE.Group();
  private rotationSpeed = 0.15;

  async load(onProgress?: (f: number) => void): Promise<void> {
    const width = window.innerWidth;
    const height = window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 100);
    this.camera.position.set(0, 1.9, 5);
    this.camera.lookAt(0, 0.7, 0);

    this.scene.fog = new THREE.Fog(0x1a0f0a, 9, 32);
    this.scene.background = null;

    const ambient = new THREE.AmbientLight(0xffe4c2, 0.28);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0x8a6232, 0x2a1a15, 0.85);
    this.scene.add(hemi);

    const warmKey = new THREE.PointLight(0xffb06a, 5.2, 28, 1.2);
    warmKey.position.set(2, 3, 2);
    this.scene.add(warmKey);

    const coolRim = new THREE.PointLight(0x8fa8ff, 1.45, 22, 1.3);
    coolRim.position.set(-3, 1.5, -2);
    this.scene.add(coolRim);

    const fill = new THREE.DirectionalLight(0xfff0d6, 0.55);
    fill.position.set(0, 2, 5);
    this.scene.add(fill);

    this.scene.add(this.group);

    // --- Models -----------------------------------------------------------
    const loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath(DRACO_DECODER);
    loader.setDRACOLoader(draco);

    const assets: Array<{
      url: string;
      position: [number, number, number];
      scale?: number;
      rotationY?: number;
    }> = [
      { url: '/models/Round Table.glb', position: [0, 0, 0], scale: 1 },
      { url: '/models/Dinner.glb', position: [0, 0.96, 0], scale: 1 },
      { url: '/models/Menu.glb', position: [0.55, 0.96, 0.35], scale: 0.7, rotationY: -0.35 },
      { url: '/models/Chef Knife.glb', position: [-0.55, 0.96, 0.3], scale: 0.8, rotationY: 0.6 }
    ];

    const totalSteps = assets.length;
    let completed = 0;

    await Promise.all(
      assets.map(async (a) => {
        try {
          const gltf = await loader.loadAsync(a.url);
          const root = gltf.scene;
          root.position.set(...a.position);
          if (a.scale !== undefined) root.scale.setScalar(a.scale);
          if (a.rotationY !== undefined) root.rotation.y = a.rotationY;

          root.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (!mesh.isMesh) return;
            mesh.castShadow = false;
            mesh.receiveShadow = false;
            const mat = mesh.material as THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[];
            const mats = Array.isArray(mat) ? mat : [mat];
            for (const m of mats) {
              if (m && 'roughness' in m) {
                m.roughness = Math.min(1, (m.roughness ?? 0.8) * 0.85);
                m.envMapIntensity = 1.1;
              }
            }
          });

          this.group.add(root);
        } catch (err) {
          // a missing optional prop shouldn't break the hero — log and continue
          // eslint-disable-next-line no-console
          console.warn('HeroScene: failed to load', a.url, err);
        } finally {
          completed += 1;
          onProgress?.(completed / totalSteps);
        }
      })
    );

    // Slight downward offset so the table sits a touch below center
    this.group.position.y = -0.4;

    this.loaded = true;
  }

  update(dt: number, t: number): void {
    this.group.rotation.y += dt * this.rotationSpeed;
    if (this.camera) {
      // subtle breathing push + Y bob — slow, cinematic
      const zoom = 1 - this.progress * 0.25;
      this.camera.position.z = 5 * zoom;
      this.camera.position.y = 1.9 + Math.sin(t * 0.4) * 0.09;
      this.camera.lookAt(0, 0.7, 0);
    }
  }

  override resize(width: number, height: number): void {
    if (this.camera) {
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
    }
  }
}
