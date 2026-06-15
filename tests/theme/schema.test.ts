import { describe, expect, it } from 'vitest';
import { createDefaultTheme } from '../../src/theme/defaultTheme';
import { normalizeTheme, resolveEffectConfig, resolveImageAsset } from '../../src/theme/schema';

describe('theme schema', () => {
  it('creates a valid default theme with all required slots', () => {
    const theme = createDefaultTheme();

    expect(theme.version).toBe(1);
    expect(theme.images['runner.stand'].transform.fit).toBe('contain');
    expect(theme.images['obstacle.bird'].transform.opacity).toBe(1);
    expect(theme.audio['audio.crash'].volume).toBe(0.8);
    expect(theme.effects['effect.jump'].mode).toBe('fallback');
  });

  it('normalizes invalid transform values back into safe ranges', () => {
    const theme = createDefaultTheme();
    theme.images['runner.stand'].transform.scale = 99;
    theme.images['runner.stand'].transform.opacity = -3;
    theme.images['runner.stand'].transform.fit = 'bad-fit' as never;

    const normalized = normalizeTheme(theme);

    expect(normalized.images['runner.stand'].transform.scale).toBe(3);
    expect(normalized.images['runner.stand'].transform.opacity).toBe(0);
    expect(normalized.images['runner.stand'].transform.fit).toBe('contain');
  });

  it('resolves missing image assets to fallback', () => {
    const theme = createDefaultTheme();

    expect(resolveImageAsset(theme, 'runner.jump').source).toBe('fallback');
  });

  it('keeps valid user blob ids before fallback', () => {
    const theme = createDefaultTheme();
    theme.images['runner.jump'].blobId = 'blob-runner-jump';

    expect(resolveImageAsset(theme, 'runner.jump').source).toBe('user');
    expect(resolveImageAsset(theme, 'runner.jump').blobId).toBe('blob-runner-jump');
  });

  it('normalizes effect sequence frames to the supported 2-8 range', () => {
    const theme = createDefaultTheme();
    theme.effects['effect.crash'] = {
      slot: 'effect.crash',
      mode: 'sequence',
      frameBlobIds: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'],
      durationMs: 10000,
      transform: { scale: 5, offsetX: 0, offsetY: 0, opacity: 2, fit: 'contain' },
      audioSlot: 'audio.crash',
    };

    const normalized = normalizeTheme(theme);
    const effect = resolveEffectConfig(normalized, 'effect.crash');

    expect(effect.mode).toBe('sequence');
    expect(effect.frameBlobIds).toHaveLength(8);
    expect(effect.durationMs).toBe(3000);
    expect(effect.transform.scale).toBe(3);
    expect(effect.transform.opacity).toBe(1);
  });
});

