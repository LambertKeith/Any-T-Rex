import { ASSET_SLOTS, AUDIO_SLOTS, createDefaultTheme, EFFECT_SLOTS } from './defaultTheme';
import type { AssetSlot, EffectConfig, EffectSlot, FitMode, ResolvedImageAsset, ThemeConfig, VisualTransform } from './types';

const FITS: FitMode[] = ['contain', 'cover', 'stretch'];
const MODES = ['fallback', 'disabled', 'single-image', 'sequence'];

export function normalizeTheme(input: Partial<ThemeConfig> | null | undefined): ThemeConfig {
  if (!input || input.version !== 1) {
    return createDefaultTheme();
  }

  const theme = createDefaultTheme();

  for (const slot of ASSET_SLOTS) {
    const source = input.images?.[slot];
    theme.images[slot] = {
      slot,
      blobId: typeof source?.blobId === 'string' ? source.blobId : undefined,
      transform: normalizeTransform(source?.transform),
    };
  }

  for (const slot of AUDIO_SLOTS) {
    const source = input.audio?.[slot];
    theme.audio[slot] = {
      slot,
      blobId: typeof source?.blobId === 'string' ? source.blobId : undefined,
      volume: clamp(Number(source?.volume ?? 0.8), 0, 1),
    };
  }

  for (const slot of EFFECT_SLOTS) {
    theme.effects[slot] = normalizeEffect(slot, input.effects?.[slot]);
  }

  return theme;
}

export function resolveImageAsset(theme: ThemeConfig, slot: AssetSlot): ResolvedImageAsset {
  const asset = theme.images[slot];

  return {
    ...asset,
    source: asset.blobId ? 'user' : 'fallback',
  };
}

export function resolveEffectConfig(theme: ThemeConfig, slot: EffectSlot): EffectConfig {
  return theme.effects[slot];
}

function normalizeEffect(slot: EffectSlot, source?: Partial<EffectConfig>): EffectConfig {
  const sourceMode = source?.mode ?? 'fallback';
  const mode = MODES.includes(sourceMode) ? sourceMode : 'fallback';
  const frameBlobIds = Array.isArray(source?.frameBlobIds)
    ? source.frameBlobIds.filter((id): id is string => typeof id === 'string').slice(0, 8)
    : [];
  const resolvedMode =
    mode === 'sequence' && frameBlobIds.length < 2
      ? 'fallback'
      : mode === 'single-image' && frameBlobIds.length < 1
        ? 'fallback'
        : mode;

  return {
    slot,
    mode: resolvedMode as EffectConfig['mode'],
    frameBlobIds,
    durationMs: clamp(Number(source?.durationMs ?? 420), 120, 3000),
    transform: normalizeTransform(source?.transform),
    audioSlot: source?.audioSlot,
  };
}

function normalizeTransform(source?: Partial<VisualTransform>): VisualTransform {
  return {
    scale: clamp(Number(source?.scale ?? 1), 0.2, 3),
    offsetX: clamp(Number(source?.offsetX ?? 0), -240, 240),
    offsetY: clamp(Number(source?.offsetY ?? 0), -240, 240),
    opacity: clamp(Number(source?.opacity ?? 1), 0, 1),
    fit: FITS.includes(source?.fit as FitMode) ? (source?.fit as FitMode) : 'contain',
  };
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }

  return Math.min(max, Math.max(min, value));
}

