import type { SceneKey } from '../types';

/**
 * Stub. Phase 3+ will cross-fade chapter audio beds on scene activation.
 * Kept as a no-op class so main.ts can wire it without conditional plumbing.
 */
export class AudioChapters {
  activate(_key: SceneKey): void {
    // no-op for now
  }

  setMasterVolume(_v: number): void {
    // no-op
  }

  dispose(): void {
    // no-op
  }
}
