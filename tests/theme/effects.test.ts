import { describe, expect, it } from 'vitest';
import { createDefaultTheme } from '../../src/theme/defaultTheme';
import { createEffectInstances, updateEffectInstances } from '../../src/theme/effects';

describe('theme effects', () => {
  it('creates fallback effects for gameplay events without uploaded assets', () => {
    const theme = createDefaultTheme();
    const effects = createEffectInstances([{ type: 'jump' }], theme, 1000);

    expect(effects).toHaveLength(1);
    expect(effects[0].slot).toBe('effect.jump');
    expect(effects[0].source).toBe('fallback');
  });

  it('creates sequence effects when frames are configured', () => {
    const theme = createDefaultTheme();
    theme.effects['effect.crash'] = {
      slot: 'effect.crash',
      mode: 'sequence',
      frameBlobIds: ['a', 'b', 'c'],
      durationMs: 600,
      transform: { scale: 1, offsetX: 0, offsetY: 0, opacity: 1, fit: 'contain' },
      audioSlot: 'audio.crash',
    };

    const effects = createEffectInstances([{ type: 'crash' }], theme, 2000);

    expect(effects[0].source).toBe('user');
    expect(effects[0].frameBlobIds).toEqual(['a', 'b', 'c']);
    expect(effects[0].frameIndex).toBe(0);
  });

  it('does not create disabled effects', () => {
    const theme = createDefaultTheme();
    theme.effects['effect.duck'].mode = 'disabled';

    expect(createEffectInstances([{ type: 'duck' }], theme, 1000)).toEqual([]);
  });

  it('updates frame index and expires old effects', () => {
    const theme = createDefaultTheme();
    theme.effects['effect.jump'] = {
      slot: 'effect.jump',
      mode: 'sequence',
      frameBlobIds: ['a', 'b', 'c'],
      durationMs: 300,
      transform: { scale: 1, offsetX: 0, offsetY: 0, opacity: 1, fit: 'contain' },
    };
    const [effect] = createEffectInstances([{ type: 'jump' }], theme, 0);

    expect(updateEffectInstances([effect], 150)[0].frameIndex).toBe(1);
    expect(updateEffectInstances([effect], 400)).toEqual([]);
  });
});

