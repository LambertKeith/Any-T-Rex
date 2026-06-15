import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../../src/game/config';
import { createInitialState, createObstacle, startGame, stepGame } from '../../src/game/engine';
import { deriveGameEvents } from '../../src/game/events';
import type { GameState } from '../../src/game/types';

describe('game event derivation', () => {
  it('emits jump when runner leaves the ground', () => {
    const previous = startGame(createInitialState());
    const current = stepGame(previous, 16, { jump: true });

    expect(deriveGameEvents(previous, current).map((event) => event.type)).toContain('jump');
  });

  it('emits land when runner returns to the ground', () => {
    let previous = stepGame(startGame(createInitialState()), 16, { jump: true });
    let current = previous;

    for (let i = 0; i < 80; i += 1) {
      previous = current;
      current = stepGame(current, 16, {});
      if (previous.trex.isJumping && !current.trex.isJumping) break;
    }

    expect(deriveGameEvents(previous, current).map((event) => event.type)).toContain('land');
  });

  it('emits duck and fastDrop from duck input state transitions', () => {
    const running = startGame(createInitialState());
    const ducking = stepGame(running, 16, { duck: true });
    const airborne = stepGame(running, 16, { jump: true });
    const dropping = stepGame(airborne, 16, { duck: true });

    expect(deriveGameEvents(running, ducking).map((event) => event.type)).toContain('duck');
    expect(deriveGameEvents(airborne, dropping).map((event) => event.type)).toContain('fastDrop');
  });

  it('emits scoreMilestone when crossing a 100-point boundary', () => {
    const previous: GameState = { ...startGame(createInitialState()), score: 99 };
    const current: GameState = { ...previous, score: 100 };

    expect(deriveGameEvents(previous, current)).toContainEqual({ type: 'scoreMilestone', score: 100 });
  });

  it('emits crash once when status changes to crashed', () => {
    const previous = startGame(createInitialState());
    const current = stepGame(
      { ...previous, obstacles: [createObstacle('small-cactus', previous.trex.x + 4, GAME_CONFIG.groundY)] },
      16,
      {},
    );

    expect(deriveGameEvents(previous, current).map((event) => event.type)).toContain('crash');
    expect(deriveGameEvents(current, current).map((event) => event.type)).not.toContain('crash');
  });
});

