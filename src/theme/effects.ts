import type { GameEvent } from '../game/events';
import type { EffectConfig, EffectSlot, ThemeConfig, VisualTransform } from './types';

export interface EffectInstance {
  id: string;
  slot: EffectSlot;
  source: 'user' | 'fallback';
  startedAtMs: number;
  durationMs: number;
  frameBlobIds: string[];
  frameIndex: number;
  transform: VisualTransform;
  audioSlot?: EffectConfig['audioSlot'];
}

const EVENT_TO_EFFECT: Record<GameEvent['type'], EffectSlot> = {
  jump: 'effect.jump',
  land: 'effect.land',
  duck: 'effect.duck',
  fastDrop: 'effect.fastDrop',
  scoreMilestone: 'effect.scoreMilestone',
  crash: 'effect.crash',
};

export function createEffectInstances(events: GameEvent[], theme: ThemeConfig, nowMs: number): EffectInstance[] {
  return events.flatMap((event, index) => {
    const slot = EVENT_TO_EFFECT[event.type];
    const config = theme.effects[slot];
    if (config.mode === 'disabled') {
      return [];
    }

    const hasUserFrames =
      (config.mode === 'single-image' && config.frameBlobIds.length >= 1) ||
      (config.mode === 'sequence' && config.frameBlobIds.length >= 2);

    return [
      {
        id: `${slot}-${nowMs}-${index}`,
        slot,
        source: hasUserFrames ? 'user' : 'fallback',
        startedAtMs: nowMs,
        durationMs: config.durationMs,
        frameBlobIds: hasUserFrames ? config.frameBlobIds : [],
        frameIndex: 0,
        transform: config.transform,
        audioSlot: config.audioSlot,
      },
    ];
  });
}

export function updateEffectInstances(effects: EffectInstance[], nowMs: number): EffectInstance[] {
  return effects
    .filter((effect) => nowMs - effect.startedAtMs <= effect.durationMs)
    .map((effect) => {
      if (effect.frameBlobIds.length < 2) {
        return { ...effect, frameIndex: 0 };
      }

      const progress = Math.min(0.999, Math.max(0, (nowMs - effect.startedAtMs) / effect.durationMs));
      return {
        ...effect,
        frameIndex: Math.floor(progress * effect.frameBlobIds.length),
      };
    });
}

