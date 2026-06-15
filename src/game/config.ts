import type { GameConfig } from './types';

export const GAME_CONFIG: GameConfig = {
  worldWidth: 960,
  worldHeight: 420,
  groundY: 318,
  trexX: 86,
  trexWidth: 52,
  trexHeight: 68,
  trexDuckHeight: 42,
  gravity: 0.00245,
  jumpVelocity: -0.86,
  fastDropGravity: 0.006,
  initialSpeed: 0.48,
  maxSpeed: 1.08,
  acceleration: 0.000015,
  scoreFactor: 0.025,
  clearTimeMs: 900,
  minSpawnMs: 760,
  maxSpawnMs: 1450,
  nightEvery: 700,
  scoreFlashMs: 260,
};

