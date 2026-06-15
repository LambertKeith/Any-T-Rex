import type { AssetSlot, AudioAssetConfig, AudioSlot, EffectConfig, EffectSlot, ImageAssetConfig, ThemeConfig, VisualTransform } from './types';

export const ASSET_SLOTS: AssetSlot[] = [
  'runner.stand',
  'runner.jump',
  'runner.duck',
  'obstacle.small',
  'obstacle.large',
  'obstacle.bird',
  'scene.background',
  'scene.ground',
  'scene.cloud',
  'scene.moon',
  'scene.star',
  'decor.collectible',
];

export const AUDIO_SLOTS: AudioSlot[] = ['audio.jump', 'audio.land', 'audio.scoreMilestone', 'audio.fastDrop', 'audio.crash'];

export const EFFECT_SLOTS: EffectSlot[] = [
  'effect.jump',
  'effect.land',
  'effect.duck',
  'effect.fastDrop',
  'effect.scoreMilestone',
  'effect.crash',
];

export const DEFAULT_TRANSFORM: VisualTransform = {
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  opacity: 1,
  fit: 'contain',
};

export function createDefaultTheme(): ThemeConfig {
  return {
    version: 1,
    images: createImageDefaults(),
    audio: createAudioDefaults(),
    effects: createEffectDefaults(),
  };
}

function createImageDefaults(): Record<AssetSlot, ImageAssetConfig> {
  return ASSET_SLOTS.reduce(
    (images, slot) => ({
      ...images,
      [slot]: { slot, transform: { ...DEFAULT_TRANSFORM } },
    }),
    {} as Record<AssetSlot, ImageAssetConfig>,
  );
}

function createAudioDefaults(): Record<AudioSlot, AudioAssetConfig> {
  return AUDIO_SLOTS.reduce(
    (audio, slot) => ({
      ...audio,
      [slot]: { slot, volume: 0.8 },
    }),
    {} as Record<AudioSlot, AudioAssetConfig>,
  );
}

function createEffectDefaults(): Record<EffectSlot, EffectConfig> {
  return EFFECT_SLOTS.reduce(
    (effects, slot) => ({
      ...effects,
      [slot]: {
        slot,
        mode: 'fallback',
        frameBlobIds: [],
        durationMs: 420,
        transform: { ...DEFAULT_TRANSFORM },
      },
    }),
    {} as Record<EffectSlot, EffectConfig>,
  );
}
