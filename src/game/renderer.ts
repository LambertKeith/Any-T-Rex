import { GAME_CONFIG } from './config';
import type { GameState, Obstacle, TrexState } from './types';
import { drawFittedImage } from '../theme/rendering';
import type { RuntimeTheme } from '../theme/rendering';

export interface RenderOptions {
  highScore: number;
  theme?: RuntimeTheme;
}

const COLORS = {
  dayBg: '#f8faf7',
  nightBg: '#151923',
  dayInk: '#2d3436',
  nightInk: '#eef2f3',
  mutedDay: '#8b9494',
  mutedNight: '#9aa8bd',
  accent: '#dc5f45',
  sun: '#f5bd45',
  moon: '#d8e2f1',
};

export function renderGame(ctx: CanvasRenderingContext2D, state: GameState, options: RenderOptions): void {
  const isNight = state.isNight;
  const ink = isNight ? COLORS.nightInk : COLORS.dayInk;
  const muted = isNight ? COLORS.mutedNight : COLORS.mutedDay;

  ctx.clearRect(0, 0, GAME_CONFIG.worldWidth, GAME_CONFIG.worldHeight);
  ctx.fillStyle = isNight ? COLORS.nightBg : COLORS.dayBg;
  ctx.fillRect(0, 0, GAME_CONFIG.worldWidth, GAME_CONFIG.worldHeight);

  drawSky(ctx, state, ink, muted, options);
  drawGround(ctx, state, ink, muted, options);
  state.obstacles.forEach((obstacle) => drawObstacle(ctx, obstacle, ink, options));
  drawTrex(ctx, state.trex, state, ink, options);
  drawEffects(ctx, state, options);
  drawScore(ctx, state, options.highScore, ink, muted);
  drawOverlay(ctx, state, ink, muted);
}

function drawSky(ctx: CanvasRenderingContext2D, state: GameState, ink: string, muted: string, options: RenderOptions): void {
  const background = options.theme?.images['scene.background'];
  ctx.save();
  if (background) {
    drawFittedImage(ctx, background.image, 0, 0, GAME_CONFIG.worldWidth, GAME_CONFIG.worldHeight, background.transform);
  }
  ctx.fillStyle = muted;

  if (state.isNight) {
    const star = options.theme?.images['scene.star'];
    for (let i = 0; i < 18; i += 1) {
      const x = (i * 79 + Math.floor(state.distance * 0.2)) % GAME_CONFIG.worldWidth;
      const y = 36 + ((i * 37) % 112);
      if (star) {
        drawFittedImage(ctx, star.image, x - 4, y - 4, 10, 10, star.transform);
      } else {
        ctx.fillRect(x, y, i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 3 : 2);
      }
    }
    const moon = options.theme?.images['scene.moon'];
    if (moon) {
      drawFittedImage(ctx, moon.image, 780, 46, 64, 64, moon.transform);
    } else {
      ctx.fillStyle = COLORS.moon;
      ctx.beginPath();
      ctx.arc(810, 72, 25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.nightBg;
      ctx.beginPath();
      ctx.arc(822, 63, 22, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = COLORS.sun;
    ctx.beginPath();
    ctx.arc(812, 76, 24, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  const collectible = options.theme?.images['decor.collectible'];
  if (collectible) {
    const x = 620 - (state.distance % 520);
    drawFittedImage(ctx, collectible.image, x, 178, 34, 34, collectible.transform);
  }
  const cloudImage = options.theme?.images['scene.cloud'];
  state.clouds.forEach((cloud) => {
    if (cloudImage) {
      drawFittedImage(ctx, cloudImage.image, cloud.x, cloud.y, cloud.width, 36, cloudImage.transform);
      return;
    }
    ctx.beginPath();
    ctx.moveTo(cloud.x, cloud.y + 18);
    ctx.lineTo(cloud.x + cloud.width, cloud.y + 18);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cloud.x + 18, cloud.y + 18, 15, Math.PI, 0);
    ctx.arc(cloud.x + 42, cloud.y + 12, 20, Math.PI, 0);
    ctx.arc(cloud.x + 72, cloud.y + 18, 15, Math.PI, 0);
    ctx.stroke();
  });

  ctx.restore();
}

function drawGround(ctx: CanvasRenderingContext2D, state: GameState, ink: string, muted: string, options: RenderOptions): void {
  const ground = options.theme?.images['scene.ground'];
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, GAME_CONFIG.groundY + 2);
  ctx.lineTo(GAME_CONFIG.worldWidth, GAME_CONFIG.groundY + 2);
  ctx.stroke();

  ctx.strokeStyle = muted;
  ctx.lineWidth = 2;
  const offset = state.distance % 90;
  for (let x = -offset; x < GAME_CONFIG.worldWidth; x += 90) {
    if (ground) {
      drawFittedImage(ctx, ground.image, x, GAME_CONFIG.groundY + 8, 44, 22, ground.transform);
      continue;
    }
    ctx.beginPath();
    ctx.moveTo(x, GAME_CONFIG.groundY + 22);
    ctx.lineTo(x + 28, GAME_CONFIG.groundY + 22);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTrex(ctx: CanvasRenderingContext2D, trex: TrexState, state: GameState, ink: string, options: RenderOptions): void {
  ctx.save();
  ctx.fillStyle = ink;
  const runningFrame = Math.floor(state.elapsedMs / 110) % 2;

  if (trex.isDucking) {
    const custom = options.theme?.images['runner.duck'];
    if (custom) {
      drawFittedImage(ctx, custom.image, trex.x, trex.y, trex.width, trex.height, custom.transform);
      ctx.restore();
      return;
    }
    pixelRect(ctx, trex.x + 4, trex.y + 8, 60, 24);
    pixelRect(ctx, trex.x + 52, trex.y + 2, 28, 20);
    pixelRect(ctx, trex.x + 73, trex.y + 12, 10, 8);
    pixelRect(ctx, trex.x - 8, trex.y + 26, 20, 7);
    pixelRect(ctx, trex.x + 18, trex.y + 30, 9, 18);
    pixelRect(ctx, trex.x + 46, trex.y + 30, 9, 18);
  } else {
    const custom = options.theme?.images[trex.isJumping ? 'runner.jump' : 'runner.stand'];
    if (custom) {
      drawFittedImage(ctx, custom.image, trex.x, trex.y, trex.width, trex.height, custom.transform);
      ctx.restore();
      return;
    }
    pixelRect(ctx, trex.x + 12, trex.y + 20, 30, 38);
    pixelRect(ctx, trex.x + 32, trex.y + 4, 28, 28);
    pixelRect(ctx, trex.x + 54, trex.y + 13, 10, 8);
    pixelRect(ctx, trex.x + 7, trex.y + 48, 12, 14);
    pixelRect(ctx, trex.x - 2, trex.y + 35, 14, 8);
    pixelRect(ctx, trex.x + 18, trex.y + 58, 9, runningFrame === 0 || trex.isJumping ? 18 : 12);
    pixelRect(ctx, trex.x + 38, trex.y + 58, 9, runningFrame === 1 || trex.isJumping ? 18 : 12);
  }

  ctx.fillStyle = state.isNight ? COLORS.nightBg : COLORS.dayBg;
  pixelRect(ctx, trex.x + 49, trex.y + 12, 5, 5);
  ctx.restore();
}

function drawObstacle(ctx: CanvasRenderingContext2D, obstacle: Obstacle, ink: string, options: RenderOptions): void {
  ctx.save();
  ctx.fillStyle = ink;
  const custom = options.theme?.images[obstacleSlot(obstacle)];
  if (custom) {
    drawFittedImage(ctx, custom.image, obstacle.x, obstacle.y, obstacle.width, obstacle.height, custom.transform);
    ctx.restore();
    return;
  }

  if (obstacle.kind === 'bird') {
    const flap = Math.floor(obstacle.animationOffset / 140) % 2 === 0 ? -9 : 8;
    pixelRect(ctx, obstacle.x + 18, obstacle.y + 16, 26, 12);
    pixelRect(ctx, obstacle.x + 40, obstacle.y + 12, 10, 10);
    pixelRect(ctx, obstacle.x + 18, obstacle.y + 18, 8, flap > 0 ? 24 : 8);
    pixelRect(ctx, obstacle.x + 5, obstacle.y + 16 + flap, 24, 7);
    pixelRect(ctx, obstacle.x + 28, obstacle.y + 16 - flap, 24, 7);
  } else {
    const isLarge = obstacle.kind === 'large-cactus';
    pixelRect(ctx, obstacle.x + obstacle.width * 0.35, obstacle.y, isLarge ? 16 : 12, obstacle.height);
    pixelRect(ctx, obstacle.x + 4, obstacle.y + 22, 12, isLarge ? 30 : 24);
    pixelRect(ctx, obstacle.x + obstacle.width - 13, obstacle.y + 14, 12, isLarge ? 36 : 24);
    pixelRect(ctx, obstacle.x + 4, obstacle.y + 22, 24, 10);
    pixelRect(ctx, obstacle.x + obstacle.width - 25, obstacle.y + 14, 24, 10);
  }

  ctx.restore();
}

function drawEffects(ctx: CanvasRenderingContext2D, state: GameState, options: RenderOptions): void {
  options.theme?.effects.forEach((effect) => {
    const image = effect.frameBlobIds[effect.frameIndex] ? options.theme?.effectImages[effect.frameBlobIds[effect.frameIndex]] : undefined;
    if (image) {
      drawFittedImage(
        ctx,
        image,
        state.trex.x + 8,
        state.trex.y - 18,
        76,
        76,
        effect.transform,
      );
      return;
    }

    if (effect.source !== 'fallback') {
      return;
    }

    const ageMs = state.elapsedMs - effect.startedAtMs;
    const progress = Math.max(0, Math.min(1, ageMs / effect.durationMs));
    const pulse = 1 + Math.sin(progress * Math.PI) * 0.3;
    ctx.save();
    ctx.globalAlpha = effect.transform.opacity * (1 - progress * 0.45);
    ctx.fillStyle = COLORS.accent;
    ctx.beginPath();
    ctx.arc(
      state.trex.x + 28 + effect.transform.offsetX,
      state.trex.y + 44 + effect.transform.offsetY,
      18 * effect.transform.scale * pulse,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.restore();
  });
}

function obstacleSlot(obstacle: Obstacle): 'obstacle.small' | 'obstacle.large' | 'obstacle.bird' {
  if (obstacle.kind === 'bird') {
    return 'obstacle.bird';
  }

  return obstacle.kind === 'large-cactus' ? 'obstacle.large' : 'obstacle.small';
}

function drawScore(ctx: CanvasRenderingContext2D, state: GameState, highScore: number, ink: string, muted: string): void {
  ctx.save();
  ctx.textAlign = 'right';
  ctx.font = '700 24px "Courier New", monospace';
  ctx.fillStyle = state.flashTimerMs > 0 ? COLORS.accent : ink;
  ctx.fillText(state.score.toString().padStart(5, '0'), 902, 50);
  ctx.fillStyle = muted;
  ctx.font = '700 18px "Courier New", monospace';
  ctx.fillText(`HI ${highScore.toString().padStart(5, '0')}`, 902, 80);
  ctx.restore();
}

function drawOverlay(ctx: CanvasRenderingContext2D, state: GameState, ink: string, muted: string): void {
  if (state.status === 'running') {
    return;
  }

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = ink;
  ctx.font = '700 26px system-ui, sans-serif';

  if (state.status === 'ready') {
    ctx.fillText('Press Space or Tap', GAME_CONFIG.worldWidth / 2, 150);
    ctx.fillStyle = muted;
    ctx.font = '500 18px system-ui, sans-serif';
    ctx.fillText('Jump over cacti, duck under low flyers.', GAME_CONFIG.worldWidth / 2, 184);
  }

  if (state.status === 'paused') {
    ctx.fillText('Paused', GAME_CONFIG.worldWidth / 2, 150);
    ctx.fillStyle = muted;
    ctx.font = '500 18px system-ui, sans-serif';
    ctx.fillText('Press P to resume.', GAME_CONFIG.worldWidth / 2, 184);
  }

  if (state.status === 'crashed') {
    ctx.fillText('Game Over', GAME_CONFIG.worldWidth / 2, 146);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.strokeRect(GAME_CONFIG.worldWidth / 2 - 21, 168, 42, 42);
    ctx.beginPath();
    ctx.moveTo(GAME_CONFIG.worldWidth / 2 - 8, 181);
    ctx.lineTo(GAME_CONFIG.worldWidth / 2 + 9, 189);
    ctx.lineTo(GAME_CONFIG.worldWidth / 2 - 8, 198);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = muted;
    ctx.font = '500 18px system-ui, sans-serif';
    ctx.fillText('Enter, Space, or tap to retry.', GAME_CONFIG.worldWidth / 2, 238);
  }

  ctx.restore();
}

function pixelRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number): void {
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
}
