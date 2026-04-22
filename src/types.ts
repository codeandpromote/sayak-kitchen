export type SceneKey =
  | 'hero'
  | 'ingredients'
  | 'prep'
  | 'fire'
  | 'craft'
  | 'rush'
  | 'plate'
  | 'recipe'
  | 'reset';

export const SCENE_KEYS: readonly SceneKey[] = [
  'hero',
  'ingredients',
  'prep',
  'fire',
  'craft',
  'rush',
  'plate',
  'recipe',
  'reset'
] as const;

export interface LoadProgress {
  loaded: number;
  total: number;
  fraction: number;
}
