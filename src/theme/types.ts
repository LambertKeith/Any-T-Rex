export type AssetSlot =
  | 'runner.stand'
  | 'runner.jump'
  | 'runner.duck'
  | 'obstacle.small'
  | 'obstacle.large'
  | 'obstacle.bird'
  | 'scene.background'
  | 'scene.ground'
  | 'scene.cloud'
  | 'scene.moon'
  | 'scene.star'
  | 'decor.collectible';

export type AudioSlot = 'audio.jump' | 'audio.land' | 'audio.scoreMilestone' | 'audio.fastDrop' | 'audio.crash';

export type EffectSlot =
  | 'effect.jump'
  | 'effect.land'
  | 'effect.duck'
  | 'effect.fastDrop'
  | 'effect.scoreMilestone'
  | 'effect.crash';

export type FitMode = 'contain' | 'cover' | 'stretch';
export type AssetSource = 'user' | 'fallback';

export interface VisualTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  opacity: number;
  fit: FitMode;
}

export interface ImageAssetConfig {
  slot: AssetSlot;
  blobId?: string;
  transform: VisualTransform;
}

export interface AudioAssetConfig {
  slot: AudioSlot;
  blobId?: string;
  volume: number;
}

export interface EffectConfig {
  slot: EffectSlot;
  mode: 'fallback' | 'disabled' | 'single-image' | 'sequence';
  frameBlobIds: string[];
  durationMs: number;
  transform: VisualTransform;
  audioSlot?: AudioSlot;
}

export interface ThemeConfig {
  version: 1;
  images: Record<AssetSlot, ImageAssetConfig>;
  audio: Record<AudioSlot, AudioAssetConfig>;
  effects: Record<EffectSlot, EffectConfig>;
}

export interface ResolvedImageAsset extends ImageAssetConfig {
  source: AssetSource;
}

