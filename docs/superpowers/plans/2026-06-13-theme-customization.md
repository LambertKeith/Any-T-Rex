# Theme Customization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a local theme editor that lets players upload and tune custom visuals, audio, and action effects without changing gameplay rules.

**Architecture:** Keep the engine DOM-free and add a theme layer between game state and Canvas rendering. Theme metadata is validated JSON; uploaded images and audio are decoded in the browser, stored in IndexedDB, resolved with built-in fallbacks, and consumed by renderer/effect/audio adapters.

**Tech Stack:** TypeScript, Vite, Vitest, Canvas 2D, IndexedDB, HTML file inputs, Web Audio/HTMLAudioElement.

---

## File Structure

- Create `src/theme/types.ts`: slot ids, theme schema, transforms, validation types.
- Create `src/theme/defaultTheme.ts`: default theme metadata and fallback effect definitions.
- Create `src/theme/schema.ts`: pure validation and normalization.
- Create `src/theme/effects.ts`: gameplay event to transient effect instances.
- Create `src/theme/assets.ts`: browser-side file validation and decode helpers.
- Create `src/theme/storage.ts`: IndexedDB persistence for metadata and blobs.
- Create `src/theme/audio.ts`: audio slot loading, playback, unlock, and fallback handling.
- Create `src/game/events.ts`: derive gameplay events from previous/current `GameState`.
- Modify `src/game/renderer.ts`: accept resolved theme/effects and render custom assets when present.
- Modify `src/main.ts`: load/save theme, open editor, wire uploads, feed effects/audio.
- Modify `src/style.css`: add compact theme editor panel styles.
- Modify `index.html`: add theme editor panel shell.
- Modify `README.md`: document customization.
- Test `tests/theme/schema.test.ts`.
- Test `tests/theme/effects.test.ts`.
- Test `tests/game/events.test.ts`.

## Implementation Status

Completed in the current implementation:

- Theme schema, defaults, validation, and normalization.
- Gameplay event derivation for jump, land, duck, fast drop, score milestone, and crash.
- Runtime effect instances with fallback and uploaded frame support.
- File validation and browser-side image decoding.
- IndexedDB metadata/blob persistence.
- Theme audio playback after user interaction.
- Canvas rendering for uploaded runner, obstacle, scene, decor, and effect assets.
- Theme editor inputs for image, effect, audio, and image transform controls.
- README and user-facing theme customization documentation.
- Unit coverage for engine, game events, theme schema, and effects.

Deferred after first version:

- Dedicated thumbnail previews.
- Audio volume controls in the editor UI.
- Per-effect duration/transform UI.
- IndexedDB blob garbage collection.
- Marketplace, accounts, cloud sync, scripted effects, and full keyframe timelines.

## Task 1: Theme Schema and Defaults

**Files:**
- Create: `src/theme/types.ts`
- Create: `src/theme/defaultTheme.ts`
- Create: `src/theme/schema.ts`
- Test: `tests/theme/schema.test.ts`

- [ ] **Step 1: Write failing schema tests**

```ts
import { describe, expect, it } from 'vitest';
import { createDefaultTheme } from '../../src/theme/defaultTheme';
import { normalizeTheme, resolveImageAsset, resolveEffectConfig } from '../../src/theme/schema';

describe('theme schema', () => {
  it('creates a valid default theme with all required slots', () => {
    const theme = createDefaultTheme();

    expect(theme.version).toBe(1);
    expect(theme.images['runner.stand'].transform.fit).toBe('contain');
    expect(theme.images['obstacle.bird'].transform.opacity).toBe(1);
    expect(theme.audio['audio.crash'].volume).toBe(0.8);
    expect(theme.effects['effect.jump'].mode).toBe('fallback');
  });

  it('normalizes invalid transform values back into safe ranges', () => {
    const theme = createDefaultTheme();
    theme.images['runner.stand'].transform.scale = 99;
    theme.images['runner.stand'].transform.opacity = -3;
    theme.images['runner.stand'].transform.fit = 'bad-fit' as never;

    const normalized = normalizeTheme(theme);

    expect(normalized.images['runner.stand'].transform.scale).toBe(3);
    expect(normalized.images['runner.stand'].transform.opacity).toBe(0);
    expect(normalized.images['runner.stand'].transform.fit).toBe('contain');
  });

  it('resolves missing image assets to fallback', () => {
    const theme = createDefaultTheme();

    expect(resolveImageAsset(theme, 'runner.jump').source).toBe('fallback');
  });

  it('keeps valid user blob ids before fallback', () => {
    const theme = createDefaultTheme();
    theme.images['runner.jump'].blobId = 'blob-runner-jump';

    expect(resolveImageAsset(theme, 'runner.jump').source).toBe('user');
    expect(resolveImageAsset(theme, 'runner.jump').blobId).toBe('blob-runner-jump');
  });

  it('normalizes effect sequence frames to the supported 2-8 range', () => {
    const theme = createDefaultTheme();
    theme.effects['effect.crash'] = {
      slot: 'effect.crash',
      mode: 'sequence',
      frameBlobIds: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'],
      durationMs: 10000,
      transform: { scale: 5, offsetX: 0, offsetY: 0, opacity: 2, fit: 'contain' },
      audioSlot: 'audio.crash',
    };

    const normalized = normalizeTheme(theme);
    const effect = resolveEffectConfig(normalized, 'effect.crash');

    expect(effect.mode).toBe('sequence');
    expect(effect.frameBlobIds).toHaveLength(8);
    expect(effect.durationMs).toBe(3000);
    expect(effect.transform.scale).toBe(3);
    expect(effect.transform.opacity).toBe(1);
  });
});
```

- [ ] **Step 2: Run tests and verify RED**

Run: `pnpm test -- --run tests/theme/schema.test.ts`

Expected: FAIL because `src/theme/*` modules do not exist.

- [ ] **Step 3: Implement theme types/defaults/schema**

Create `src/theme/types.ts`:

```ts
export type AssetSlot =
  | 'runner.stand'
  | 'runner.jump'
  | 'runner.duck'
  | 'obstacle.small'
  | 'obstacle.large'
  | 'obstacle.bird'
  | 'scene.background'
  | 'scene.ground'
  | 'scene.cloud'
  | 'scene.moon'
  | 'scene.star'
  | 'decor.collectible';

export type AudioSlot = 'audio.jump' | 'audio.land' | 'audio.scoreMilestone' | 'audio.fastDrop' | 'audio.crash';

export type EffectSlot =
  | 'effect.jump'
  | 'effect.land'
  | 'effect.duck'
  | 'effect.fastDrop'
  | 'effect.scoreMilestone'
  | 'effect.crash';

export type FitMode = 'contain' | 'cover' | 'stretch';
export type AssetSource = 'user' | 'fallback';

export interface VisualTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  opacity: number;
  fit: FitMode;
}

export interface ImageAssetConfig {
  slot: AssetSlot;
  blobId?: string;
  transform: VisualTransform;
}

export interface AudioAssetConfig {
  slot: AudioSlot;
  blobId?: string;
  volume: number;
}

export interface EffectConfig {
  slot: EffectSlot;
  mode: 'fallback' | 'disabled' | 'single-image' | 'sequence';
  frameBlobIds: string[];
  durationMs: number;
  transform: VisualTransform;
  audioSlot?: AudioSlot;
}

export interface ThemeConfig {
  version: 1;
  images: Record<AssetSlot, ImageAssetConfig>;
  audio: Record<AudioSlot, AudioAssetConfig>;
  effects: Record<EffectSlot, EffectConfig>;
}

export interface ResolvedImageAsset extends ImageAssetConfig {
  source: AssetSource;
}
```

Create `src/theme/defaultTheme.ts`:

```ts
import type { AssetSlot, AudioSlot, EffectSlot, ThemeConfig, VisualTransform } from './types';

export const ASSET_SLOTS: AssetSlot[] = [
  'runner.stand',
  'runner.jump',
  'runner.duck',
  'obstacle.small',
  'obstacle.large',
  'obstacle.bird',
  'scene.background',
  'scene.ground',
  'scene.cloud',
  'scene.moon',
  'scene.star',
  'decor.collectible',
];

export const AUDIO_SLOTS: AudioSlot[] = ['audio.jump', 'audio.land', 'audio.scoreMilestone', 'audio.fastDrop', 'audio.crash'];

export const EFFECT_SLOTS: EffectSlot[] = [
  'effect.jump',
  'effect.land',
  'effect.duck',
  'effect.fastDrop',
  'effect.scoreMilestone',
  'effect.crash',
];

export const DEFAULT_TRANSFORM: VisualTransform = {
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  opacity: 1,
  fit: 'contain',
};

export function createDefaultTheme(): ThemeConfig {
  return {
    version: 1,
    images: Object.fromEntries(
      ASSET_SLOTS.map((slot) => [slot, { slot, transform: { ...DEFAULT_TRANSFORM } }]),
    ) as ThemeConfig['images'],
    audio: Object.fromEntries(AUDIO_SLOTS.map((slot) => [slot, { slot, volume: 0.8 }])) as ThemeConfig['audio'],
    effects: Object.fromEntries(
      EFFECT_SLOTS.map((slot) => [
        slot,
        {
          slot,
          mode: 'fallback',
          frameBlobIds: [],
          durationMs: 420,
          transform: { ...DEFAULT_TRANSFORM },
        },
      ]),
    ) as ThemeConfig['effects'],
  };
}
```

Create `src/theme/schema.ts`:

```ts
import { ASSET_SLOTS, AUDIO_SLOTS, createDefaultTheme, EFFECT_SLOTS } from './defaultTheme';
import type { AssetSlot, EffectConfig, EffectSlot, FitMode, ResolvedImageAsset, ThemeConfig, VisualTransform } from './types';

const FITS: FitMode[] = ['contain', 'cover', 'stretch'];

export function normalizeTheme(input: Partial<ThemeConfig> | null | undefined): ThemeConfig {
  const fallback = createDefaultTheme();
  if (!input || input.version !== 1) return fallback;

  const theme = createDefaultTheme();
  for (const slot of ASSET_SLOTS) {
    const source = input.images?.[slot];
    theme.images[slot] = {
      slot,
      blobId: typeof source?.blobId === 'string' ? source.blobId : undefined,
      transform: normalizeTransform(source?.transform),
    };
  }

  for (const slot of AUDIO_SLOTS) {
    const source = input.audio?.[slot];
    theme.audio[slot] = {
      slot,
      blobId: typeof source?.blobId === 'string' ? source.blobId : undefined,
      volume: clamp(Number(source?.volume ?? 0.8), 0, 1),
    };
  }

  for (const slot of EFFECT_SLOTS) {
    const source = input.effects?.[slot];
    theme.effects[slot] = normalizeEffect(slot, source);
  }

  return theme;
}

export function resolveImageAsset(theme: ThemeConfig, slot: AssetSlot): ResolvedImageAsset {
  const asset = theme.images[slot];
  return {
    ...asset,
    source: asset.blobId ? 'user' : 'fallback',
  };
}

export function resolveEffectConfig(theme: ThemeConfig, slot: EffectSlot): EffectConfig {
  return theme.effects[slot];
}

function normalizeEffect(slot: EffectSlot, source?: Partial<EffectConfig>): EffectConfig {
  const mode = ['fallback', 'disabled', 'single-image', 'sequence'].includes(source?.mode ?? '')
    ? source?.mode
    : 'fallback';
  const frameBlobIds = Array.isArray(source?.frameBlobIds)
    ? source.frameBlobIds.filter((id): id is string => typeof id === 'string').slice(0, 8)
    : [];
  const resolvedMode = mode === 'sequence' && frameBlobIds.length < 2 ? 'fallback' : mode === 'single-image' && frameBlobIds.length < 1 ? 'fallback' : mode;

  return {
    slot,
    mode: resolvedMode,
    frameBlobIds,
    durationMs: clamp(Number(source?.durationMs ?? 420), 120, 3000),
    transform: normalizeTransform(source?.transform),
    audioSlot: source?.audioSlot,
  };
}

function normalizeTransform(source?: Partial<VisualTransform>): VisualTransform {
  return {
    scale: clamp(Number(source?.scale ?? 1), 0.2, 3),
    offsetX: clamp(Number(source?.offsetX ?? 0), -240, 240),
    offsetY: clamp(Number(source?.offsetY ?? 0), -240, 240),
    opacity: clamp(Number(source?.opacity ?? 1), 0, 1),
    fit: FITS.includes(source?.fit as FitMode) ? (source?.fit as FitMode) : 'contain',
  };
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}
```

- [ ] **Step 4: Run tests and verify GREEN**

Run: `pnpm test -- --run tests/theme/schema.test.ts`

Expected: PASS.

### Task 2: Gameplay Event Derivation

**Files:**
- Create: `src/game/events.ts`
- Test: `tests/game/events.test.ts`

- [ ] **Step 1: Write failing event tests**

```ts
import { describe, expect, it } from 'vitest';
import { createInitialState, createObstacle, startGame, stepGame } from '../../src/game/engine';
import { GAME_CONFIG } from '../../src/game/config';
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
      if (!previous.trex.isJumping && !current.trex.isJumping) break;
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
```

- [ ] **Step 2: Run tests and verify RED**

Run: `pnpm test -- --run tests/game/events.test.ts`

Expected: FAIL because `src/game/events.ts` does not exist.

- [ ] **Step 3: Implement event derivation**

Create `src/game/events.ts`:

```ts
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

  if (!previous.trex.isJumping && current.trex.isJumping) events.push({ type: 'jump' });
  if (previous.trex.isJumping && !current.trex.isJumping) events.push({ type: 'land' });
  if (!previous.trex.isDucking && current.trex.isDucking) events.push({ type: 'duck' });
  if (previous.trex.isJumping && current.trex.isJumping && current.trex.vy > previous.trex.vy + 0.04) events.push({ type: 'fastDrop' });

  const previousMilestone = Math.floor(previous.score / 100);
  const currentMilestone = Math.floor(current.score / 100);
  if (current.score > 0 && currentMilestone > previousMilestone) {
    events.push({ type: 'scoreMilestone', score: currentMilestone * 100 });
  }

  if (previous.status !== 'crashed' && current.status === 'crashed') events.push({ type: 'crash' });

  return events;
}
```

- [ ] **Step 4: Run tests and verify GREEN**

Run: `pnpm test -- --run tests/game/events.test.ts`

Expected: PASS.

### Task 3: Effect Instance Model

**Files:**
- Create: `src/theme/effects.ts`
- Test: `tests/theme/effects.test.ts`

- [ ] **Step 1: Write failing effect tests**

```ts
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
```

- [ ] **Step 2: Run tests and verify RED**

Run: `pnpm test -- --run tests/theme/effects.test.ts`

Expected: FAIL because `src/theme/effects.ts` does not exist.

- [ ] **Step 3: Implement effects**

Create `src/theme/effects.ts`:

```ts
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

const EVENT_TO_EFFECT: Record<GameEvent['type'], EffectSlot | undefined> = {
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
    if (!slot) return [];
    const config = theme.effects[slot];
    if (config.mode === 'disabled') return [];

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
      if (effect.frameBlobIds.length < 2) return { ...effect, frameIndex: 0 };
      const progress = Math.min(0.999, Math.max(0, (nowMs - effect.startedAtMs) / effect.durationMs));
      return {
        ...effect,
        frameIndex: Math.floor(progress * effect.frameBlobIds.length),
      };
    });
}
```

- [ ] **Step 4: Run tests and verify GREEN**

Run: `pnpm test -- --run tests/theme/effects.test.ts`

Expected: PASS.

### Task 4: Browser Asset, Storage, and Audio Adapters

**Files:**
- Create: `src/theme/assets.ts`
- Create: `src/theme/storage.ts`
- Create: `src/theme/audio.ts`

- [ ] **Step 1: Add browser helpers**

Create `src/theme/assets.ts`:

```ts
export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const AUDIO_TYPES = ['audio/mpeg', 'audio/wav', 'audio/ogg'];

export interface FileValidation {
  ok: boolean;
  message?: string;
}

export function validateImageFile(file: File): FileValidation {
  if (!IMAGE_TYPES.includes(file.type)) return { ok: false, message: 'Unsupported image type.' };
  if (file.size > 4 * 1024 * 1024) return { ok: false, message: 'Image file is larger than 4 MB.' };
  return { ok: true };
}

export function validateAudioFile(file: File): FileValidation {
  if (!AUDIO_TYPES.includes(file.type)) return { ok: false, message: 'Unsupported audio type.' };
  if (file.size > 2 * 1024 * 1024) return { ok: false, message: 'Audio file is larger than 2 MB.' };
  return { ok: true };
}

export async function decodeImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.decoding = 'async';
    image.src = url;
    await image.decode();
    return image;
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}
```

Create `src/theme/storage.ts`:

```ts
import { createDefaultTheme } from './defaultTheme';
import { normalizeTheme } from './schema';
import type { ThemeConfig } from './types';

const DB_NAME = 'any-t-rex-theme';
const DB_VERSION = 1;
const THEME_KEY = 'active-theme';

export async function openThemeDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('metadata')) db.createObjectStore('metadata');
      if (!db.objectStoreNames.contains('blobs')) db.createObjectStore('blobs');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadTheme(): Promise<ThemeConfig> {
  try {
    const db = await openThemeDb();
    const data = await getValue(db, 'metadata', THEME_KEY);
    db.close();
    return normalizeTheme(data as Partial<ThemeConfig>);
  } catch {
    return createDefaultTheme();
  }
}

export async function saveTheme(theme: ThemeConfig): Promise<void> {
  const db = await openThemeDb();
  await putValue(db, 'metadata', normalizeTheme(theme), THEME_KEY);
  db.close();
}

export async function saveBlob(blob: Blob): Promise<string> {
  const db = await openThemeDb();
  const id = `blob-${crypto.randomUUID()}`;
  await putValue(db, 'blobs', blob, id);
  db.close();
  return id;
}

export async function loadBlob(id: string): Promise<Blob | undefined> {
  const db = await openThemeDb();
  const blob = (await getValue(db, 'blobs', id)) as Blob | undefined;
  db.close();
  return blob;
}

function getValue(db: IDBDatabase, storeName: string, key: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, 'readonly').objectStore(storeName).get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function putValue(db: IDBDatabase, storeName: string, value: unknown, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, 'readwrite').objectStore(storeName).put(value, key);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}
```

Create `src/theme/audio.ts`:

```ts
import type { AudioSlot, ThemeConfig } from './types';

export class ThemeAudio {
  private unlocked = false;
  private elements = new Map<AudioSlot, HTMLAudioElement>();

  unlock(): void {
    this.unlocked = true;
  }

  setSlot(slot: AudioSlot, url: string, volume: number): void {
    const audio = new Audio(url);
    audio.preload = 'auto';
    audio.volume = volume;
    this.elements.set(slot, audio);
  }

  syncVolumes(theme: ThemeConfig): void {
    for (const [slot, audio] of this.elements) {
      audio.volume = theme.audio[slot].volume;
    }
  }

  play(slot: AudioSlot): void {
    if (!this.unlocked) return;
    const audio = this.elements.get(slot);
    if (!audio) return;
    audio.currentTime = 0;
    void audio.play().catch(() => undefined);
  }
}
```

- [ ] **Step 2: Run typecheck via build**

Run: `pnpm build`

Expected: PASS.

### Task 5: Renderer Theme Support

**Files:**
- Modify: `src/game/renderer.ts`
- Create: `src/theme/rendering.ts`

- [ ] **Step 1: Add rendering adapters**

Create `src/theme/rendering.ts`:

```ts
import type { EffectInstance } from './effects';
import type { AssetSlot, VisualTransform } from './types';

export interface RuntimeImageAsset {
  slot: AssetSlot;
  image: HTMLImageElement;
  transform: VisualTransform;
}

export interface RuntimeTheme {
  images: Partial<Record<AssetSlot, RuntimeImageAsset>>;
  effects: EffectInstance[];
}

export function drawFittedImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  transform: VisualTransform,
): void {
  ctx.save();
  ctx.globalAlpha *= transform.opacity;
  const drawWidth = width * transform.scale;
  const drawHeight = height * transform.scale;
  const drawX = x + transform.offsetX + (width - drawWidth) / 2;
  const drawY = y + transform.offsetY + (height - drawHeight) / 2;
  ctx.drawImage(image, drawX, drawY, drawWidth, drawHeight);
  ctx.restore();
}
```

- [ ] **Step 2: Modify renderer signature**

Update `RenderOptions` in `src/game/renderer.ts`:

```ts
import type { RuntimeTheme } from '../theme/rendering';

export interface RenderOptions {
  highScore: number;
  theme?: RuntimeTheme;
}
```

Use custom images before pixel fallback:

```ts
const custom = options.theme?.images['runner.duck'];
if (trex.isDucking && custom) {
  drawFittedImage(ctx, custom.image, trex.x, trex.y, trex.width, trex.height, custom.transform);
  ctx.restore();
  return;
}
```

Apply the same pattern for runner stand/jump and obstacle slots. Keep existing pixel drawing as fallback.

- [ ] **Step 3: Render fallback effects**

Add a helper in `renderer.ts`:

```ts
function drawEffects(ctx: CanvasRenderingContext2D, state: GameState, options: RenderOptions): void {
  options.theme?.effects.forEach((effect) => {
    if (effect.source === 'fallback') {
      ctx.save();
      ctx.globalAlpha = effect.transform.opacity;
      ctx.fillStyle = COLORS.accent;
      const pulse = 1 + Math.sin((state.elapsedMs - effect.startedAtMs) / 60) * 0.18;
      ctx.beginPath();
      ctx.arc(state.trex.x + 28 + effect.transform.offsetX, state.trex.y + 44 + effect.transform.offsetY, 18 * effect.transform.scale * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });
}
```

Call `drawEffects(ctx, state, options)` after drawing obstacles and before drawing overlays.

- [ ] **Step 4: Run build**

Run: `pnpm build`

Expected: PASS.

### Task 6: Theme Editor UI Wiring

**Files:**
- Modify: `index.html`
- Modify: `src/main.ts`
- Modify: `src/style.css`
- Modify: `README.md`

- [ ] **Step 1: Add panel shell**

Add to `index.html` after the controls footer:

```html
<aside class="theme-editor" id="themeEditor" aria-label="Theme editor">
  <div class="theme-editor__header">
    <h2>Theme</h2>
    <button id="resetThemeButton" type="button">Reset</button>
  </div>
  <div class="theme-grid">
    <label>Runner stand <input id="runnerStandInput" type="file" accept="image/png,image/jpeg,image/webp" /></label>
    <label>Runner jump <input id="runnerJumpInput" type="file" accept="image/png,image/jpeg,image/webp" /></label>
    <label>Jump effect <input id="jumpEffectInput" type="file" accept="image/png,image/jpeg,image/webp" multiple /></label>
    <label>Crash audio <input id="crashAudioInput" type="file" accept="audio/mpeg,audio/wav,audio/ogg" /></label>
  </div>
  <p id="themeStatus" class="theme-status">Custom assets stay in this browser.</p>
</aside>
```

- [ ] **Step 2: Add compact CSS**

Add to `src/style.css`:

```css
.theme-editor {
  border: 2px solid #252d30;
  border-radius: 8px;
  margin-top: 1rem;
  padding: 1rem;
}

.theme-editor__header {
  align-items: center;
  display: flex;
  justify-content: space-between;
}

.theme-editor h2 {
  font-size: 1rem;
  margin: 0;
}

.theme-grid {
  display: grid;
  gap: 0.75rem;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  margin-top: 0.75rem;
}

.theme-grid label {
  color: #596365;
  display: grid;
  font-size: 0.85rem;
  font-weight: 800;
  gap: 0.35rem;
}

.theme-status {
  color: #596365;
  font-size: 0.85rem;
  font-weight: 700;
  margin: 0.75rem 0 0;
}
```

- [ ] **Step 3: Wire minimal uploads in `src/main.ts`**

Add imports:

```ts
import { createDefaultTheme } from './theme/defaultTheme';
import { validateAudioFile, validateImageFile } from './theme/assets';
import { createEffectInstances, updateEffectInstances, type EffectInstance } from './theme/effects';
import { deriveGameEvents } from './game/events';
import { ThemeAudio } from './theme/audio';
import type { ThemeConfig } from './theme/types';
```

Add state:

```ts
let theme: ThemeConfig = createDefaultTheme();
let activeEffects: EffectInstance[] = [];
const themeAudio = new ThemeAudio();
```

Track previous state in `tick`:

```ts
const previousState = state;
state = stepGame(state, deltaMs, input, { random, config: GAME_CONFIG });
const events = deriveGameEvents(previousState, state);
activeEffects = updateEffectInstances([...activeEffects, ...createEffectInstances(events, theme, now)], now);
if (events.some((event) => event.type === 'crash')) themeAudio.play('audio.crash');
```

Pass effects to renderer:

```ts
renderGame(ctx, state, { highScore, theme: { images: {}, effects: activeEffects } });
```

Wire inputs with validation and status messages. Keep first pass minimal: validate files and set effect frame ids to generated in-memory ids; full IndexedDB blob wiring can follow in Task 7.

- [ ] **Step 4: Update README customization section**

Add:

```md
## 自定义主题

页面下方的 Theme 面板用于本地换肤。第一版设计目标是支持角色、障碍、场景、动作特效和音效的本地上传；上传内容只保存在浏览器中，不会发送到服务器。
```

- [ ] **Step 5: Run build**

Run: `pnpm build`

Expected: PASS.

### Task 7: Full Verification

**Files:**
- No new files unless failures require scoped fixes.

- [ ] **Step 1: Run all tests**

Run: `pnpm test`

Expected: all test files pass.

- [ ] **Step 2: Run production build**

Run: `pnpm build`

Expected: TypeScript and Vite build pass.

- [ ] **Step 3: Run local server**

Run: `pnpm dev -- --host 127.0.0.1`

Expected: Vite prints `Local: http://127.0.0.1:5173/`.

- [ ] **Step 4: Browser smoke test**

Open `http://127.0.0.1:5173/`.

Verify:

- Game renders.
- Start changes status to running.
- Score increases.
- Crash shows restart.
- Theme panel is visible.
- Invalid file type shows non-blocking message.
- Reset theme does not break gameplay.
