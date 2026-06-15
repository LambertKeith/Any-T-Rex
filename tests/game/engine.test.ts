import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../../src/game/config';
import {
  createInitialState,
  createObstacle,
  createStepContext,
  formatScore,
  restartGame,
  startGame,
  stepGame,
  togglePause,
} from '../../src/game/engine';
import type { GameState, RandomSource } from '../../src/game/types';

class FixedRandom implements RandomSource {
  private index = 0;

  constructor(private readonly values: number[]) {}

  next(): number {
    const value = this.values[this.index % this.values.length];
    this.index += 1;
    return value;
  }

  between(min: number, max: number): number {
    return min + (max - min) * this.next();
  }

  pick<T>(items: readonly T[]): T {
    return items[Math.floor(this.next() * items.length)];
  }
}

describe('game engine', () => {
  it('creates a ready state with the T-Rex standing on the ground', () => {
    const state = createInitialState();

    expect(state.status).toBe('ready');
    expect(state.trex.x).toBe(GAME_CONFIG.trexX);
    expect(state.trex.y + state.trex.height).toBe(GAME_CONFIG.groundY);
    expect(state.score).toBe(0);
    expect(state.obstacles).toEqual([]);
  });

  it('starts the game and applies jump physics', () => {
    let state = startGame(createInitialState());
    state = stepGame(state, 16, { jump: true });

    expect(state.status).toBe('running');
    expect(state.trex.isJumping).toBe(true);
    expect(state.trex.y).toBeLessThan(GAME_CONFIG.groundY - GAME_CONFIG.trexHeight);
    expect(state.trex.vy).toBeLessThan(0);
  });

  it('ducks on the ground and returns to full height when released', () => {
    let state = startGame(createInitialState());
    state = stepGame(state, 16, { duck: true });

    expect(state.trex.isDucking).toBe(true);
    expect(state.trex.height).toBe(GAME_CONFIG.trexDuckHeight);
    expect(state.trex.y + state.trex.height).toBe(GAME_CONFIG.groundY);

    state = stepGame(state, 16, { duck: false });

    expect(state.trex.isDucking).toBe(false);
    expect(state.trex.height).toBe(GAME_CONFIG.trexHeight);
    expect(state.trex.y + state.trex.height).toBe(GAME_CONFIG.groundY);
  });

  it('fast-drops when duck is pressed during a jump', () => {
    let normal = stepGame(startGame(createInitialState()), 16, { jump: true });
    let fastDrop = normal;

    normal = stepGame(normal, 120, {});
    fastDrop = stepGame(fastDrop, 120, { duck: true });

    expect(fastDrop.trex.vy).toBeGreaterThan(normal.trex.vy);
  });

  it('increases score and speed while running', () => {
    let state = startGame(createInitialState());
    state = stepGame(state, 1000, {});

    expect(state.score).toBeGreaterThan(0);
    expect(state.speed).toBeGreaterThan(GAME_CONFIG.initialSpeed);
    expect(formatScore(state.score)).toMatch(/^\d{5}$/);
  });

  it('spawns obstacles after the clear window', () => {
    const random = new FixedRandom([0.1, 0.2, 0.3, 0.4]);
    const state = stepGame(startGame(createInitialState(random)), 2000, {}, createStepContext(random));

    expect(state.obstacles.length).toBe(1);
    expect(state.obstacles[0].x).toBe(GAME_CONFIG.worldWidth);
  });

  it('crashes when the T-Rex collides with an obstacle', () => {
    const base = startGame(createInitialState());
    const state: GameState = {
      ...base,
      obstacles: [createObstacle('small-cactus', base.trex.x + 6, GAME_CONFIG.groundY)],
    };

    const next = stepGame(state, 16, {});

    expect(next.status).toBe('crashed');
  });

  it('restarts a crashed run', () => {
    const crashed: GameState = {
      ...startGame(createInitialState()),
      status: 'crashed',
      score: 123,
      distance: 999,
      obstacles: [createObstacle('large-cactus', 200, GAME_CONFIG.groundY)],
    };

    const next = restartGame(crashed);

    expect(next.status).toBe('running');
    expect(next.score).toBe(0);
    expect(next.distance).toBe(0);
    expect(next.obstacles).toEqual([]);
  });

  it('toggles pause only for active runs', () => {
    const running = startGame(createInitialState());
    const paused = togglePause(running);
    const resumed = togglePause(paused);

    expect(paused.status).toBe('paused');
    expect(resumed.status).toBe('running');
    expect(togglePause(createInitialState()).status).toBe('ready');
  });

  it('switches to night mode by the first distance milestone', () => {
    const state = stepGame(startGame(createInitialState()), 31000, {});

    expect(state.distance).toBeGreaterThan(GAME_CONFIG.nightEvery);
    expect(state.distance).toBeLessThan(GAME_CONFIG.nightEvery * 2);
    expect(state.isNight).toBe(true);
  });
});
