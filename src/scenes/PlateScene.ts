import * as THREE from 'three';
import { BaseScene } from './BaseScene';
import { safeLoadGLTF } from '../core/Loaders';

/**
 * PlateScene
 * - The pass: round table top-down, plated dinner, tight warm spotlight.
 * - Camera tilts forward as progress advances; Menu fades in late.
 */
export class PlateScene extends BaseScene {
  declare camera: THREE.PerspectiveCamera;
  private group = new THREE.Group();
  private menu: THREE.Object3D | null = null;

  async load(onProgress?: (f: number) => void): Promise<void> {
    this.makeCamera(38);
    this.camera.position.set(0, 4.5, 0.01);
    this.camera.lookAt(0, 0.5, 0);

    this.addBlackFog(7, 26);

    const ambient = new THREE.AmbientLight(0xffe4c2, 0.28);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0x7a5a32, 0x2a1a15, 0.68);
    this.scene.add(hemi);

    const spot = new THREE.SpotLight(0xffc080, 20, 14, Math.PI * 0.22, 0.5, 1.2);
    spot.position.set(0, 4.2, 0);
    spot.target.position.set(0, 0, 0);
    this.scene.add(spot);
    this.scene.add(spot.target);

    const coolRim = new THREE.PointLight(0x8fa8ff, 1.25, 14, 1.5);
    coolRim.position.set(-3, 1.2, -2);
    this.scene.add(coolRim);

    this.scene.add(this.group);

    const steps = 4;
    let done = 0;
    const step = () => { done += 1; onProgress?.(done / steps); };

    const table = await safeLoadGLTF('/models/Round Table.glb'); step();
    if (table) {
      table.scene.position.set(0, 0, 0);
      table.scene.scale.setScalar(1.15);
      this.tuneRoot(table.scene);
      this.group.add(table.scene);
    }

    const plate = await safeLoadGLTF('/models/Plate.glb'); step();
    if (plate) {
      plate.scene.position.set(0, 0.95, 0);
      plate.scene.scale.setScalar(1.15);
      this.tuneRoot(plate.scene);
      this.group.add(plate.scene);
    }

    const food = await safeLoadGLTF('/models/Food Burger.glb'); step();
    if (food) {
      food.scene.position.set(0, 0.98, 0);
      food.scene.scale.setScalar(1.0);
      this.tuneRoot(food.scene);
      this.group.add(food.scene);
    }

    const menu = await safeLoadGLTF('/models/Menu.glb'); step();
    if (menu) {
      menu.scene.position.set(0.9, 0.96, 0.5);
      menu.scene.rotation.y = -0.4;
      menu.scene.scale.setScalar(0.75);
      this.tuneRoot(menu.scene);
      this.setOpacity(menu.scene, 0);
      this.group.add(menu.scene);
      this.menu = menu.scene;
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

  update(_dt: number, t: number): void {
    // Tilt forward: position.z 0 -> 3, look target y drops
    const p = this.progress;
    const camZ = THREE.MathUtils.lerp(0.01, 3.0, p);
    const camY = THREE.MathUtils.lerp(4.5, 3.2, p);
    this.camera.position.x = Math.sin(t * 0.25) * 0.08;
    this.camera.position.y = camY;
    this.camera.position.z = camZ;
    const lookY = THREE.MathUtils.lerp(0.5, 0.1, p);
    const lookZ = THREE.MathUtils.lerp(0, -1, p);
    this.camera.lookAt(0, lookY, lookZ);

    if (this.menu) {
      const k = THREE.MathUtils.clamp((p - 0.8) / 0.15, 0, 1);
      this.setOpacity(this.menu, k);
    }
  }
}
