import type { GameState } from './types';

export type GameEvent =
  | { type: 'jump' }
  | { type: 'land' }
  | { type: 'duck' }
  | { type: 'fastDrop' }
  | { type: 'scoreMilestone'; score: number }
  | { type: 'crash' };

export function deriveGameEvents(previous: GameState, current: GameState): GameEvent[] {
  const events: GameEvent[] = [];

  if (!previous.trex.isJumping && current.trex.isJumping) {
    events.push({ type: 'jump' });
  }

  if (previous.trex.isJumping && !current.trex.isJumping) {
    events.push({ type: 'land' });
  }

  if (!previous.trex.isDucking && current.trex.isDucking) {
    events.push({ type: 'duck' });
  }

  if (previous.trex.isJumping && current.trex.isJumping && current.trex.vy > previous.trex.vy + 0.04) {
    events.push({ type: 'fastDrop' });
  }

  const previousMilestone = Math.floor(previous.score / 100);
  const currentMilestone = Math.floor(current.score / 100);
  if (current.score > 0 && currentMilestone > previousMilestone) {
    events.push({ type: 'scoreMilestone', score: currentMilestone * 100 });
  }

  if (previous.status !== 'crashed' && current.status === 'crashed') {
    events.push({ type: 'crash' });
  }

  return events;
}

