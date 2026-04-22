import * as THREE from 'three';
import { BaseScene } from './BaseScene';
import { safeLoadGLTF } from '../core/Loaders';
import flameVert from '../shaders/flame.vert.glsl?raw';
import flameFrag from '../shaders/flame.frag.glsl?raw';

/**
 * FireScene
 * - Stove with a pan on top; custom flame shader below the pan.
 * - Ember particle system rises and recycles.
 * - Camera pushes in on scroll.
 */
export class FireScene extends BaseScene {
  declare camera: THREE.PerspectiveCamera;
  private group = new THREE.Group();

  private flameMat: THREE.ShaderMaterial | null = null;
  private flameMesh: THREE.Mesh | null = null;
  private fireLight: THREE.PointLight | null = null;

  private embers: THREE.Points | null = null;
  private emberVel: Float32Array = new Float32Array(0);
  private readonly emberCount = 50;

  async load(onProgress?: (f: number) => void): Promise<void> {
    this.makeCamera(38);
    this.camera.position.set(0, 1.6, 6);
    this.camera.lookAt(0, 0.9, 0);

    this.addBlackFog(8, 28);
    this.addStandardLights({
      warmColor: 0xff9a4a,
      warmIntensity: 3.85,
      warmPos: [2, 2.5, 2],
      coolColor: 0x6a88d8,
      coolIntensity: 1.12,
      coolPos: [-3, 1.2, -2],
      hemiSky: 0x8a3420,
      hemiGround: 0x2a1a15,
      hemiIntensity: 0.875,
      ambientIntensity: 0.385
    });

    this.fireLight = new THREE.PointLight(0xff7a30, 3.8, 10, 1.6);
    this.fireLight.position.set(0, 1.0, 0.2);
    this.scene.add(this.fireLight);

    this.scene.add(this.group);

    const steps = 3;
    let done = 0;
    const step = () => { done += 1; onProgress?.(done / steps); };

    const stove = await safeLoadGLTF('/models/Stove.glb'); step();
    if (stove) {
      stove.scene.position.set(0, 0, 0);
      stove.scene.scale.setScalar(1.1);
      this.tuneRoot(stove.scene);
      this.group.add(stove.scene);
    }

    const pan = await safeLoadGLTF('/models/Pan.glb'); step();
    if (pan) {
      pan.scene.position.set(0, 1.05, 0);
      pan.scene.scale.setScalar(1.0);
      this.tuneRoot(pan.scene);
      this.group.add(pan.scene);
    }

    // Flame shader plane
    const planeGeo = new THREE.PlaneGeometry(0.6, 1.0);
    this.flameMat = new THREE.ShaderMaterial({
      vertexShader: flameVert,
      fragmentShader: flameFrag,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.6 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    this.flameMesh = new THREE.Mesh(planeGeo, this.flameMat);
    this.flameMesh.position.set(0, 1.0, 0.0);
    this.group.add(this.flameMesh);
    step();

    // Ember particles
    const positions = new Float32Array(this.emberCount * 3);
    this.emberVel = new Float32Array(this.emberCount * 3);
    for (let i = 0; i < this.emberCount; i++) {
      positions[i * 3 + 0] = (Math.random() - 0.5) * 0.5;
      positions[i * 3 + 1] = 0.9 + Math.random() * 1.2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
      this.emberVel[i * 3 + 0] = (Math.random() - 0.5) * 0.15;
      this.emberVel[i * 3 + 1] = 0.25 + Math.random() * 0.5;
      this.emberVel[i * 3 + 2] = (Math.random() - 0.5) * 0.1;
    }
    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const emberMat = new THREE.PointsMaterial({
      color: 0xff8a2a,
      size: 0.035,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.embers = new THREE.Points(emberGeo, emberMat);
    this.group.add(this.embers);

    this.loaded = true;
  }

  update(dt: number, t: number): void {
    if (this.flameMat) {
      this.flameMat.uniforms.uTime.value = t;
      this.flameMat.uniforms.uIntensity.value = 0.4 + this.progress * 0.8;
    }
    if (this.flameMesh) {
      this.flameMesh.rotation.y = Math.atan2(
        this.camera.position.x - this.flameMesh.position.x,
        this.camera.position.z - this.flameMesh.position.z
      );
      this.flameMesh.scale.y = 1 + Math.sin(t * 4.0) * 0.05;
    }
    if (this.fireLight) {
      const flicker = 0.75 + Math.sin(t * 12.0) * 0.12 + Math.sin(t * 27.0) * 0.08;
      this.fireLight.intensity = (1.8 + this.progress * 2.4) * flicker;
    }

    this.camera.position.z = 6 - this.progress * 3;
    this.camera.position.y = 1.6 + Math.sin(t * 0.45) * 0.06;
    this.camera.lookAt(0, 0.9, 0);

    if (this.embers) {
      const pos = this.embers.geometry.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      for (let i = 0; i < this.emberCount; i++) {
        arr[i * 3 + 0] += this.emberVel[i * 3 + 0] * dt;
        arr[i * 3 + 1] += this.emberVel[i * 3 + 1] * dt;
        arr[i * 3 + 2] += this.emberVel[i * 3 + 2] * dt;
        if (arr[i * 3 + 1] > 2.4) {
          arr[i * 3 + 0] = (Math.random() - 0.5) * 0.5;
          arr[i * 3 + 1] = 0.95;
          arr[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
        }
      }
      pos.needsUpdate = true;
    }
  }
}
