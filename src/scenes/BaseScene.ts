import * as THREE from 'three';

export abstract class BaseScene {
  scene: THREE.Scene = new THREE.Scene();
  camera!: THREE.Camera;
  loaded = false;
  /** Scroll-driven value 0..1, written by main.ts ScrollTrigger scrub. */
  progress = 0;

  abstract load(onProgress?: (f: number) => void): Promise<void>;
  abstract update(dt: number, t: number): void;

  onActivate(): void {}
  onDeactivate(): void {}

  resize(width: number, height: number): void {
    if (this.camera instanceof THREE.PerspectiveCamera) {
      const narrow = width < 720;
      this.camera.aspect = width / height;
      const baseFov = (this.camera.userData.baseFov as number) ?? this.camera.fov;
      this.camera.userData.baseFov = baseFov;
      this.camera.fov = narrow ? baseFov * 1.35 : baseFov;
      this.camera.updateProjectionMatrix();
    }
  }

  /** Standard cinematic camera: 35mm equivalent, matches hero. */
  protected makeCamera(fov = 35): THREE.PerspectiveCamera {
    const cam = new THREE.PerspectiveCamera(fov, window.innerWidth / window.innerHeight, 0.1, 100);
    this.camera = cam;
    return cam;
  }

  /** Standard warm+cool lighting rig shared across scenes. */
  protected addStandardLights(opts?: {
    warmColor?: number;
    warmIntensity?: number;
    warmPos?: [number, number, number];
    coolColor?: number;
    coolIntensity?: number;
    coolPos?: [number, number, number];
    hemiSky?: number;
    hemiGround?: number;
    hemiIntensity?: number;
    ambientIntensity?: number;
  }): {
    warm: THREE.PointLight;
    cool: THREE.PointLight;
    hemi: THREE.HemisphereLight;
    ambient: THREE.AmbientLight;
  } {
    const o = opts ?? {};

    const ambient = new THREE.AmbientLight(0xffe4c2, o.ambientIntensity ?? 0.28);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(
      o.hemiSky ?? 0x8a6232,
      o.hemiGround ?? 0x2a1a15,
      o.hemiIntensity ?? 0.85
    );
    this.scene.add(hemi);

    const warm = new THREE.PointLight(o.warmColor ?? 0xffb06a, o.warmIntensity ?? 5.2, 28, 1.2);
    warm.position.set(...(o.warmPos ?? [2, 3, 2]));
    this.scene.add(warm);

    const cool = new THREE.PointLight(o.coolColor ?? 0x8fa8ff, o.coolIntensity ?? 1.45, 22, 1.3);
    cool.position.set(...(o.coolPos ?? [-3, 1.5, -2]));
    this.scene.add(cool);

    return { warm, cool, hemi, ambient };
  }

  /** Atmospheric fog — far enough that nothing dissolves until the edge of the set. */
  protected addBlackFog(near = 9, far = 32): void {
    this.scene.fog = new THREE.Fog(0x1a0f0a, near, far);
    this.scene.background = null;
  }

  /** Tweak common GLTF materials to sit nicely in our warm-cool rig. */
  protected tuneRoot(root: THREE.Object3D): void {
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
  }

  dispose(): void {
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) m?.dispose();
      }
    });
  }
}
