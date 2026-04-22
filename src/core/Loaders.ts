import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

const DRACO_DECODER = 'https://www.gstatic.com/draco/versioned/decoders/1.5.6/';

let _loader: GLTFLoader | null = null;
let _draco: DRACOLoader | null = null;

export function getGLTFLoader(): GLTFLoader {
  if (_loader) return _loader;
  _draco = new DRACOLoader();
  _draco.setDecoderPath(DRACO_DECODER);
  _loader = new GLTFLoader();
  _loader.setDRACOLoader(_draco);
  return _loader;
}

/** Load a GLB; returns null on failure (file missing etc.). Never throws. */
export async function safeLoadGLTF(url: string): Promise<GLTF | null> {
  try {
    const loader = getGLTFLoader();
    return await loader.loadAsync(url);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[Loaders] missing/failed:', url, err);
    return null;
  }
}
