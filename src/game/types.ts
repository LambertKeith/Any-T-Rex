export type GameStatus = 'ready' | 'running' | 'paused' | 'crashed';

export type ObstacleKind = 'small-cactus' | 'large-cactus' | 'bird';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TrexState extends Rect {
  vy: number;
  isJumping: boolean;
  isDucking: boolean;
}

export interface Obstacle extends Rect {
  kind: ObstacleKind;
  passed: boolean;
  animationOffset: number;
}

export interface Cloud {
  x: number;
  y: number;
  width: number;
  speed: number;
}

export interface RandomSource {
  next(): number;
  between(min: number, max: number): number;
  pick<T>(items: readonly T[]): T;
}

export interface GameState {
  status: GameStatus;
  trex: TrexState;
  obstacles: Obstacle[];
  clouds: Cloud[];
  elapsedMs: number;
  distance: number;
  score: number;
  speed: number;
  spawnTimerMs: number;
  nextSpawnMs: number;
  isNight: boolean;
  flashTimerMs: number;
}

export interface InputState {
  jump?: boolean;
  duck?: boolean;
}

export interface GameConfig {
  worldWidth: number;
  worldHeight: number;
  groundY: number;
  trexX: number;
  trexWidth: number;
  trexHeight: number;
  trexDuckHeight: number;
  gravity: number;
  jumpVelocity: number;
  fastDropGravity: number;
  initialSpeed: number;
  maxSpeed: number;
  acceleration: number;
  scoreFactor: number;
  clearTimeMs: number;
  minSpawnMs: number;
  maxSpawnMs: number;
  nightEvery: number;
  scoreFlashMs: number;
}
