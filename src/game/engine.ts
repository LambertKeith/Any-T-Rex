import { GAME_CONFIG } from './config';
import { SeededRandom } from './random';
import type { GameConfig, GameState, InputState, Obstacle, ObstacleKind, RandomSource, Rect, TrexState } from './types';

const OBSTACLE_SPECS: Record<ObstacleKind, { width: number; height: number; yOffset: number }> = {
  'small-cactus': { width: 28, height: 54, yOffset: 0 },
  'large-cactus': { width: 46, height: 72, yOffset: 0 },
  bird: { width: 56, height: 40, yOffset: 88 },
};

export interface StepContext {
  random: RandomSource;
  config: GameConfig;
}

export function createStepContext(random: RandomSource = new SeededRandom(), config: GameConfig = GAME_CONFIG): StepContext {
  return { random, config };
}

export function createInitialState(random: RandomSource = new SeededRandom(), config: GameConfig = GAME_CONFIG): GameState {
  const trex = createStandingTrex(config);

  return {
    status: 'ready',
    trex,
    obstacles: [],
    clouds: createClouds(random, config),
    elapsedMs: 0,
    distance: 0,
    score: 0,
    speed: config.initialSpeed,
    spawnTimerMs: 0,
    nextSpawnMs: random.between(config.minSpawnMs, config.maxSpawnMs),
    isNight: false,
    flashTimerMs: 0,
  };
}

export function startGame(state: GameState): GameState {
  if (state.status === 'running') {
    return state;
  }

  return {
    ...state,
    status: 'running',
  };
}

export function restartGame(_state: GameState, random: RandomSource = new SeededRandom(), config: GameConfig = GAME_CONFIG): GameState {
  return startGame(createInitialState(random, config));
}

export function togglePause(state: GameState): GameState {
  if (state.status === 'running') {
    return { ...state, status: 'paused' };
  }

  if (state.status === 'paused') {
    return { ...state, status: 'running' };
  }

  return state;
}

export function stepGame(
  state: GameState,
  deltaMs: number,
  input: InputState = {},
  context: StepContext = createStepContext(),
): GameState {
  if (state.status !== 'running') {
    return state;
  }

  const config = context.config;
  const elapsedMs = state.elapsedMs + deltaMs;
  const speed = Math.min(config.maxSpeed, state.speed + config.acceleration * deltaMs);
  const trex = updateTrex(state.trex, deltaMs, input, config);
  const distance = state.distance + speed * deltaMs * config.scoreFactor;
  const score = Math.floor(distance);
  const flashTimerMs = updateScoreFlash(state.score, score, state.flashTimerMs, deltaMs, config);
  const clouds = updateClouds(state.clouds, deltaMs, speed, config);
  const spawnResult = updateObstacles(state, elapsedMs, speed, deltaMs, context);
  const nextState: GameState = {
    ...state,
    trex,
    clouds,
    obstacles: spawnResult.obstacles,
    elapsedMs,
    distance,
    score,
    speed,
    spawnTimerMs: spawnResult.spawnTimerMs,
    nextSpawnMs: spawnResult.nextSpawnMs,
    isNight: Math.floor(distance / config.nightEvery) % 2 === 1,
    flashTimerMs,
  };

  if (nextState.obstacles.some((obstacle) => collides(trex, obstacle))) {
    return { ...nextState, status: 'crashed' };
  }

  return nextState;
}

export function createObstacle(kind: ObstacleKind, x: number, groundY: number = GAME_CONFIG.groundY): Obstacle {
  const spec = OBSTACLE_SPECS[kind];

  return {
    kind,
    x,
    y: groundY - spec.height - spec.yOffset,
    width: spec.width,
    height: spec.height,
    passed: false,
    animationOffset: 0,
  };
}

export function formatScore(score: number): string {
  return Math.max(0, Math.floor(score)).toString().padStart(5, '0').slice(-5);
}

function createStandingTrex(config: GameConfig): TrexState {
  return {
    x: config.trexX,
    y: config.groundY - config.trexHeight,
    width: config.trexWidth,
    height: config.trexHeight,
    vy: 0,
    isJumping: false,
    isDucking: false,
  };
}

function updateTrex(trex: TrexState, deltaMs: number, input: InputState, config: GameConfig): TrexState {
  const onGround = trex.y + trex.height >= config.groundY - 0.001;
  let height = trex.height;
  let y = trex.y;
  let vy = trex.vy;
  let isJumping = trex.isJumping;
  let isDucking = false;

  if (input.jump && onGround) {
    height = config.trexHeight;
    y = config.groundY - height;
    vy = config.jumpVelocity;
    isJumping = true;
  } else if (input.duck && onGround) {
    height = config.trexDuckHeight;
    y = config.groundY - height;
    isDucking = true;
  } else if (onGround) {
    height = config.trexHeight;
    y = config.groundY - height;
  }

  if (!onGround || isJumping) {
    const gravity = input.duck ? config.fastDropGravity : config.gravity;
    vy += gravity * deltaMs;
    y += vy * deltaMs;
  }

  if (y + height >= config.groundY) {
    y = config.groundY - height;
    vy = 0;
    isJumping = false;
  }

  return {
    ...trex,
    y,
    height,
    vy,
    isJumping,
    isDucking,
  };
}

function updateScoreFlash(previousScore: number, score: number, previousFlashMs: number, deltaMs: number, config: GameConfig): number {
  if (score > 0 && Math.floor(score / 100) > Math.floor(previousScore / 100)) {
    return config.scoreFlashMs;
  }

  return Math.max(0, previousFlashMs - deltaMs);
}

function updateClouds(clouds: GameState['clouds'], deltaMs: number, speed: number, config: GameConfig): GameState['clouds'] {
  return clouds.map((cloud, index) => {
    let x = cloud.x - cloud.speed * speed * deltaMs;
    if (x + cloud.width < 0) {
      x = config.worldWidth + index * 210;
    }

    return { ...cloud, x };
  });
}

function updateObstacles(
  state: GameState,
  elapsedMs: number,
  speed: number,
  deltaMs: number,
  context: StepContext,
): Pick<GameState, 'obstacles' | 'spawnTimerMs' | 'nextSpawnMs'> {
  const config = context.config;
  let spawnTimerMs = state.spawnTimerMs + deltaMs;
  let nextSpawnMs = state.nextSpawnMs;
  const obstacles = state.obstacles
    .map((obstacle) => ({
      ...obstacle,
      x: obstacle.x - speed * deltaMs,
      animationOffset: obstacle.animationOffset + deltaMs,
    }))
    .filter((obstacle) => obstacle.x + obstacle.width > -20);

  if (elapsedMs >= config.clearTimeMs && spawnTimerMs >= nextSpawnMs) {
    obstacles.push(createObstacle(pickObstacleKind(speed, context.random), config.worldWidth, config.groundY));
    spawnTimerMs = 0;
    nextSpawnMs = context.random.between(config.minSpawnMs, config.maxSpawnMs);
  }

  return { obstacles, spawnTimerMs, nextSpawnMs };
}

function pickObstacleKind(speed: number, random: RandomSource): ObstacleKind {
  const kinds: ObstacleKind[] = speed > 0.72 ? ['small-cactus', 'large-cactus', 'bird'] : ['small-cactus', 'large-cactus'];
  return random.pick(kinds);
}

function createClouds(random: RandomSource, _config: GameConfig): GameState['clouds'] {
  return Array.from({ length: 4 }, (_, index) => ({
    x: 180 + index * 230 + random.between(-30, 40),
    y: random.between(56, 132),
    width: random.between(62, 112),
    speed: random.between(0.02, 0.05),
  }));
}

function collides(a: Rect, b: Rect): boolean {
  const insetA = shrinkRect(a, 8);
  const insetB = shrinkRect(b, 5);

  return (
    insetA.x < insetB.x + insetB.width &&
    insetA.x + insetA.width > insetB.x &&
    insetA.y < insetB.y + insetB.height &&
    insetA.y + insetA.height > insetB.y
  );
}

function shrinkRect(rect: Rect, inset: number): Rect {
  return {
    x: rect.x + inset,
    y: rect.y + inset,
    width: Math.max(1, rect.width - inset * 2),
    height: Math.max(1, rect.height - inset * 2),
  };
}
