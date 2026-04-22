import * as THREE from 'three';

let _softDisk: THREE.CanvasTexture | null = null;

/** 64x64 radial gradient from white (center) to transparent (edge). Cached. */
export function createSoftDiskTexture(): THREE.CanvasTexture {
  if (_softDisk) return _softDisk;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    _softDisk = new THREE.CanvasTexture(canvas);
    return _softDisk;
  }
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _softDisk = tex;
  return tex;
}
