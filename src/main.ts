import './style.css';
import { GAME_CONFIG } from './game/config';
import { createInitialState, formatScore, restartGame, startGame, stepGame, togglePause } from './game/engine';
import { deriveGameEvents } from './game/events';
import { renderGame } from './game/renderer';
import { SeededRandom } from './game/random';
import type { GameState, InputState } from './game/types';
import { ThemeAudio } from './theme/audio';
import { decodeImage, validateAudioFile, validateImageFile } from './theme/assets';
import { createDefaultTheme } from './theme/defaultTheme';
import { createEffectInstances, updateEffectInstances, type EffectInstance } from './theme/effects';
import type { RuntimeImageAsset, RuntimeTheme } from './theme/rendering';
import type { AssetSlot, ThemeConfig } from './theme/types';
import { loadBlob, loadTheme, saveBlob, saveTheme } from './theme/storage';

const canvas = requireElement<HTMLCanvasElement>('#gameCanvas');
const scoreLabel = requireElement<HTMLElement>('#scoreLabel');
const highScoreLabel = requireElement<HTMLElement>('#highScoreLabel');
const statusLabel = requireElement<HTMLElement>('#statusLabel');
const startButton = requireElement<HTMLButtonElement>('#startButton');
const pauseButton = requireElement<HTMLButtonElement>('#pauseButton');
const resetThemeButton = requireElement<HTMLButtonElement>('#resetThemeButton');
const themeStatus = requireElement<HTMLElement>('#themeStatus');
const runnerStandInput = requireElement<HTMLInputElement>('#runnerStandInput');
const runnerJumpInput = requireElement<HTMLInputElement>('#runnerJumpInput');
const runnerDuckInput = requireElement<HTMLInputElement>('#runnerDuckInput');
const obstacleSmallInput = requireElement<HTMLInputElement>('#obstacleSmallInput');
const obstacleLargeInput = requireElement<HTMLInputElement>('#obstacleLargeInput');
const obstacleBirdInput = requireElement<HTMLInputElement>('#obstacleBirdInput');
const sceneBackgroundInput = requireElement<HTMLInputElement>('#sceneBackgroundInput');
const sceneGroundInput = requireElement<HTMLInputElement>('#sceneGroundInput');
const sceneCloudInput = requireElement<HTMLInputElement>('#sceneCloudInput');
const sceneMoonInput = requireElement<HTMLInputElement>('#sceneMoonInput');
const sceneStarInput = requireElement<HTMLInputElement>('#sceneStarInput');
const decorCollectibleInput = requireElement<HTMLInputElement>('#decorCollectibleInput');
const jumpEffectInput = requireElement<HTMLInputElement>('#jumpEffectInput');
const landEffectInput = requireElement<HTMLInputElement>('#landEffectInput');
const duckEffectInput = requireElement<HTMLInputElement>('#duckEffectInput');
const fastDropEffectInput = requireElement<HTMLInputElement>('#fastDropEffectInput');
const scoreEffectInput = requireElement<HTMLInputElement>('#scoreEffectInput');
const crashEffectInput = requireElement<HTMLInputElement>('#crashEffectInput');
const jumpAudioInput = requireElement<HTMLInputElement>('#jumpAudioInput');
const landAudioInput = requireElement<HTMLInputElement>('#landAudioInput');
const scoreAudioInput = requireElement<HTMLInputElement>('#scoreAudioInput');
const fastDropAudioInput = requireElement<HTMLInputElement>('#fastDropAudioInput');
const crashAudioInput = requireElement<HTMLInputElement>('#crashAudioInput');
const transformSlotSelect = requireElement<HTMLSelectElement>('#transformSlotSelect');
const scaleInput = requireElement<HTMLInputElement>('#scaleInput');
const offsetXInput = requireElement<HTMLInputElement>('#offsetXInput');
const offsetYInput = requireElement<HTMLInputElement>('#offsetYInput');
const opacityInput = requireElement<HTMLInputElement>('#opacityInput');
const fitModeSelect = requireElement<HTMLSelectElement>('#fitModeSelect');

const ctx = requireCanvasContext(canvas);

const random = new SeededRandom(Date.now());
const highScoreKey = 'any-t-rex-high-score';
let highScore = readHighScore();
let state: GameState = createInitialState(random);
let lastFrame = performance.now();
let input: InputState = {};
let theme: ThemeConfig = createDefaultTheme();
let activeEffects: EffectInstance[] = [];
let runtimeImages: Partial<Record<AssetSlot, RuntimeImageAsset>> = {};
let effectImages: Record<string, HTMLImageElement> = {};
const themeAudio = new ThemeAudio();

resizeCanvas();
void initializeTheme();
render();

window.addEventListener('resize', resizeCanvas);
window.addEventListener('keydown', handleKeyDown);
window.addEventListener('keyup', handleKeyUp);
canvas.addEventListener('pointerdown', handlePrimaryAction);
startButton.addEventListener('click', handlePrimaryAction);
pauseButton.addEventListener('click', () => {
  state = togglePause(state);
  render();
});
resetThemeButton.addEventListener('click', resetTheme);
runnerStandInput.addEventListener('change', () => void handleImageUpload(runnerStandInput, 'runner.stand'));
runnerJumpInput.addEventListener('change', () => void handleImageUpload(runnerJumpInput, 'runner.jump'));
runnerDuckInput.addEventListener('change', () => void handleImageUpload(runnerDuckInput, 'runner.duck'));
obstacleSmallInput.addEventListener('change', () => void handleImageUpload(obstacleSmallInput, 'obstacle.small'));
obstacleLargeInput.addEventListener('change', () => void handleImageUpload(obstacleLargeInput, 'obstacle.large'));
obstacleBirdInput.addEventListener('change', () => void handleImageUpload(obstacleBirdInput, 'obstacle.bird'));
sceneBackgroundInput.addEventListener('change', () => void handleImageUpload(sceneBackgroundInput, 'scene.background'));
sceneGroundInput.addEventListener('change', () => void handleImageUpload(sceneGroundInput, 'scene.ground'));
sceneCloudInput.addEventListener('change', () => void handleImageUpload(sceneCloudInput, 'scene.cloud'));
sceneMoonInput.addEventListener('change', () => void handleImageUpload(sceneMoonInput, 'scene.moon'));
sceneStarInput.addEventListener('change', () => void handleImageUpload(sceneStarInput, 'scene.star'));
decorCollectibleInput.addEventListener('change', () => void handleImageUpload(decorCollectibleInput, 'decor.collectible'));
jumpEffectInput.addEventListener('change', () => void handleEffectUpload(jumpEffectInput, 'effect.jump'));
landEffectInput.addEventListener('change', () => void handleEffectUpload(landEffectInput, 'effect.land'));
duckEffectInput.addEventListener('change', () => void handleEffectUpload(duckEffectInput, 'effect.duck'));
fastDropEffectInput.addEventListener('change', () => void handleEffectUpload(fastDropEffectInput, 'effect.fastDrop'));
scoreEffectInput.addEventListener('change', () => void handleEffectUpload(scoreEffectInput, 'effect.scoreMilestone'));
crashEffectInput.addEventListener('change', () => void handleEffectUpload(crashEffectInput, 'effect.crash'));
jumpAudioInput.addEventListener('change', () => void handleAudioUpload(jumpAudioInput, 'audio.jump'));
landAudioInput.addEventListener('change', () => void handleAudioUpload(landAudioInput, 'audio.land'));
scoreAudioInput.addEventListener('change', () => void handleAudioUpload(scoreAudioInput, 'audio.scoreMilestone'));
fastDropAudioInput.addEventListener('change', () => void handleAudioUpload(fastDropAudioInput, 'audio.fastDrop'));
crashAudioInput.addEventListener('change', () => void handleAudioUpload(crashAudioInput, 'audio.crash'));
transformSlotSelect.addEventListener('change', syncTransformControlsFromTheme);
scaleInput.addEventListener('input', () => void applyTransformControls());
offsetXInput.addEventListener('input', () => void applyTransformControls());
offsetYInput.addEventListener('input', () => void applyTransformControls());
opacityInput.addEventListener('input', () => void applyTransformControls());
fitModeSelect.addEventListener('change', () => void applyTransformControls());

requestAnimationFrame(tick);

function tick(now: number): void {
  const deltaMs = Math.min(48, now - lastFrame);
  lastFrame = now;
  const previousState = state;
  state = stepGame(state, deltaMs, input, { random, config: GAME_CONFIG });
  const events = deriveGameEvents(previousState, state);
  activeEffects = updateEffectInstances([...activeEffects, ...createEffectInstances(events, theme, now)], now);
  playEventAudio(events);
  input = { ...input, jump: false };

  if (state.score > highScore) {
    highScore = state.score;
    localStorage.setItem(highScoreKey, String(highScore));
  }

  render();
  requestAnimationFrame(tick);
}

function handleKeyDown(event: KeyboardEvent): void {
  if (event.code === 'Space' || event.code === 'ArrowUp') {
    event.preventDefault();
    input = { ...input, jump: true };
    handlePrimaryAction();
  }

  if (event.code === 'ArrowDown') {
    event.preventDefault();
    input = { ...input, duck: true };
  }

  if (event.code === 'Enter') {
    event.preventDefault();
    handlePrimaryAction();
  }

  if (event.code === 'KeyP') {
    event.preventDefault();
    state = togglePause(state);
  }
}

function handleKeyUp(event: KeyboardEvent): void {
  if (event.code === 'Space' || event.code === 'ArrowUp') {
    input = { ...input, jump: false };
  }

  if (event.code === 'ArrowDown') {
    input = { ...input, duck: false };
  }
}

function handlePrimaryAction(): void {
  themeAudio.unlock();
  if (state.status === 'ready') {
    state = startGame(state);
    input = { ...input, jump: true };
    return;
  }

  if (state.status === 'crashed') {
    state = restartGame(state, random);
    input = { ...input, jump: true };
  }
}

function render(): void {
  renderGame(ctx, state, { highScore, theme: createRuntimeTheme() });
  scoreLabel.textContent = formatScore(state.score);
  highScoreLabel.textContent = formatScore(highScore);
  statusLabel.textContent = statusText(state.status);
  startButton.textContent = state.status === 'crashed' ? 'Restart' : state.status === 'ready' ? 'Start' : 'Jump';
  pauseButton.textContent = state.status === 'paused' ? 'Resume' : 'Pause';
}

async function handleImageUpload(inputElement: HTMLInputElement, slot: AssetSlot): Promise<void> {
  const file = inputElement.files?.[0];
  if (!file) {
    return;
  }

  const validation = validateImageFile(file);
  if (!validation.ok) {
    setThemeStatus(validation.message ?? 'Image could not be used.');
    inputElement.value = '';
    return;
  }

  try {
    const image = await decodeImage(file);
    const blobId = await saveBlob(file);
    runtimeImages = {
      ...runtimeImages,
      [slot]: { slot, image, transform: theme.images[slot].transform },
    };
    theme.images[slot].blobId = blobId;
    await saveTheme(theme);
    setThemeStatus(`${file.name} applied to ${slot}.`);
  } catch {
    setThemeStatus('Image could not be decoded. Using default fallback.');
  }
}

async function handleEffectUpload(inputElement: HTMLInputElement, slot: keyof ThemeConfig['effects']): Promise<void> {
  const files = Array.from(inputElement.files ?? []).slice(0, 8);
  if (files.length === 0) {
    return;
  }

  const invalid = files.map(validateImageFile).find((result) => !result.ok);
  if (invalid) {
    setThemeStatus(invalid.message ?? 'Effect image could not be used.');
    inputElement.value = '';
    return;
  }

  try {
    const decoded = await Promise.all(
      files.map(async (file) => ({
        id: await saveBlob(file),
        image: await decodeImage(file),
      })),
    );
    effectImages = {
      ...effectImages,
      ...Object.fromEntries(decoded.map((frame) => [frame.id, frame.image])),
    };
    theme.effects[slot] = {
      ...theme.effects[slot],
      mode: files.length >= 2 ? 'sequence' : 'single-image',
      frameBlobIds: decoded.map((frame) => frame.id),
      durationMs: 520,
    };
    await saveTheme(theme);
    setThemeStatus(`${slot} configured with ${files.length} frame${files.length > 1 ? 's' : ''}.`);
  } catch {
    setThemeStatus('Effect image could not be decoded. Using default fallback.');
  }
}

async function handleAudioUpload(inputElement: HTMLInputElement, slot: keyof ThemeConfig['audio']): Promise<void> {
  const file = inputElement.files?.[0];
  if (!file) {
    return;
  }

  const validation = validateAudioFile(file);
  if (!validation.ok) {
    setThemeStatus(validation.message ?? 'Audio could not be used.');
    inputElement.value = '';
    return;
  }

  const url = URL.createObjectURL(file);
  const blobId = await saveBlob(file);
  theme.audio[slot].blobId = blobId;
  themeAudio.setSlot(slot, url, theme.audio[slot].volume);
  await saveTheme(theme);
  setThemeStatus(`${file.name} applied to ${slot}.`);
}

function resetTheme(): void {
  theme = createDefaultTheme();
  activeEffects = [];
  runtimeImages = {};
  effectImages = {};
  void saveTheme(theme);
  runnerStandInput.value = '';
  runnerJumpInput.value = '';
  runnerDuckInput.value = '';
  obstacleSmallInput.value = '';
  obstacleLargeInput.value = '';
  obstacleBirdInput.value = '';
  sceneBackgroundInput.value = '';
  sceneGroundInput.value = '';
  sceneCloudInput.value = '';
  sceneMoonInput.value = '';
  sceneStarInput.value = '';
  decorCollectibleInput.value = '';
  jumpEffectInput.value = '';
  landEffectInput.value = '';
  duckEffectInput.value = '';
  fastDropEffectInput.value = '';
  scoreEffectInput.value = '';
  crashEffectInput.value = '';
  jumpAudioInput.value = '';
  landAudioInput.value = '';
  scoreAudioInput.value = '';
  fastDropAudioInput.value = '';
  crashAudioInput.value = '';
  syncTransformControlsFromTheme();
  setThemeStatus('Theme reset to defaults.');
}

function createRuntimeTheme(): RuntimeTheme {
  return {
    images: runtimeImages,
    effectImages,
    effects: activeEffects,
  };
}

function setThemeStatus(message: string): void {
  themeStatus.textContent = message;
}

function playEventAudio(events: ReturnType<typeof deriveGameEvents>): void {
  for (const event of events) {
    switch (event.type) {
      case 'jump':
        themeAudio.play('audio.jump');
        break;
      case 'land':
        themeAudio.play('audio.land');
        break;
      case 'fastDrop':
        themeAudio.play('audio.fastDrop');
        break;
      case 'scoreMilestone':
        themeAudio.play('audio.scoreMilestone');
        break;
      case 'crash':
        themeAudio.play('audio.crash');
        break;
      default:
        break;
    }
  }
}

async function initializeTheme(): Promise<void> {
  theme = await loadTheme();
  runtimeImages = {};
  effectImages = {};

  for (const [slot, asset] of Object.entries(theme.images) as [AssetSlot, ThemeConfig['images'][AssetSlot]][]) {
    if (!asset.blobId) continue;
    const blob = await loadBlob(asset.blobId);
    if (!blob) continue;
    try {
      const image = await decodeImage(new File([blob], `${slot}.asset`, { type: blob.type || 'image/png' }));
      runtimeImages[slot] = { slot, image, transform: asset.transform };
    } catch {
      theme.images[slot].blobId = undefined;
    }
  }

  for (const [slot, effect] of Object.entries(theme.effects) as [keyof ThemeConfig['effects'], ThemeConfig['effects'][keyof ThemeConfig['effects']]][]) {
    for (const frameId of effect.frameBlobIds) {
      const blob = await loadBlob(frameId);
      if (!blob) continue;
      try {
        effectImages[frameId] = await decodeImage(new File([blob], `${slot}.frame`, { type: blob.type || 'image/png' }));
      } catch {
        delete effectImages[frameId];
      }
    }
  }

  for (const [slot, asset] of Object.entries(theme.audio) as [keyof ThemeConfig['audio'], ThemeConfig['audio'][keyof ThemeConfig['audio']]][]) {
    if (!asset.blobId) continue;
    const blob = await loadBlob(asset.blobId);
    if (!blob) continue;
    themeAudio.setSlot(slot, URL.createObjectURL(blob), asset.volume);
  }

  syncTransformControlsFromTheme();
  render();
}

function syncTransformControlsFromTheme(): void {
  const slot = transformSlotSelect.value as AssetSlot;
  const transform = theme.images[slot].transform;
  scaleInput.value = String(transform.scale);
  offsetXInput.value = String(transform.offsetX);
  offsetYInput.value = String(transform.offsetY);
  opacityInput.value = String(transform.opacity);
  fitModeSelect.value = transform.fit;
}

async function applyTransformControls(): Promise<void> {
  const slot = transformSlotSelect.value as AssetSlot;
  theme.images[slot].transform = {
    scale: Number(scaleInput.value),
    offsetX: Number(offsetXInput.value),
    offsetY: Number(offsetYInput.value),
    opacity: Number(opacityInput.value),
    fit: fitModeSelect.value as ThemeConfig['images'][AssetSlot]['transform']['fit'],
  };
  const runtime = runtimeImages[slot];
  if (runtime) {
    runtimeImages = {
      ...runtimeImages,
      [slot]: { ...runtime, transform: theme.images[slot].transform },
    };
  }
  await saveTheme(theme);
  setThemeStatus(`${slot} transform updated.`);
}

function resizeCanvas(): void {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  canvas.width = Math.round(960 * dpr);
  canvas.height = Math.round(420 * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  canvas.style.height = `${Math.round(rect.width * (420 / 960))}px`;
}

function readHighScore(): number {
  const stored = Number(localStorage.getItem(highScoreKey));
  return Number.isFinite(stored) && stored > 0 ? Math.floor(stored) : 0;
}

function statusText(status: GameState['status']): string {
  switch (status) {
    case 'ready':
      return 'Space / tap to start, ArrowDown to duck.';
    case 'running':
      return 'Space jumps, ArrowDown ducks, P pauses.';
    case 'paused':
      return 'Paused. Press P or Resume.';
    case 'crashed':
      return 'Game over. Enter, Space, or tap to restart.';
  }
}

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Missing required element: ${selector}`);
  }

  return element;
}

function requireCanvasContext(targetCanvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = targetCanvas.getContext('2d');
  if (!context) {
    throw new Error('Canvas 2D context is not available.');
  }

  return context;
}
