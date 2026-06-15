# Theme Customization Design

## Goal

Add a player-facing customization system to Any-T-Rex while preserving the existing runner gameplay. Players can replace visuals and audio, tune how uploaded assets appear, and attach custom effects to gameplay actions. The engine keeps collision, physics, speed, obstacle spacing, score, pause, restart, and game-over rules locked.

## Product Scope

The feature is a local theme editor built into the game screen. It does not require accounts, servers, or network upload.

Players can customize:

- Runner assets: standing, jumping, ducking.
- Obstacles: small ground obstacle, large ground obstacle, flying obstacle.
- Scene assets: background, ground, clouds, moon/stars/sun style, decorative sprites.
- Collectible or decorative effect sprites, when a slot exists.
- Audio: jump, land, score milestone, fast drop, crash.
- Action effects: jump, land, duck, fast drop, score milestone, crash.

Each image slot supports:

- Upload from local file.
- Preview before applying.
- Scale.
- X/Y offset.
- Opacity.
- Fit mode: contain, cover, stretch.
- Reset to default.

Each audio slot supports:

- Upload from local file.
- Preview/play test after user interaction.
- Volume.
- Reset to default.

Each action effect slot supports:

- Disabled.
- Built-in fallback effect.
- One uploaded image.
- Two to eight uploaded images as a sequence.
- Duration, scale, offset, opacity.
- Optional uploaded audio binding.

## First-Version Decisions

The first implementation should support single images and optional 2-8 frame image sequences for action effects. It should not include a full keyframe timeline, effect scripting, online asset marketplace, accounts, or cloud sync.

This keeps the user promise broad enough to support custom effects while keeping the editor understandable and testable.

## Current Implementation Status

The implemented first version supports local uploads for runner, obstacle, scene, decor, action effect, and audio slots. Image slots can be adjusted with scale, X/Y offset, opacity, and fit mode. Action effects accept one to eight uploaded images and fall back to the built-in pulse effect when no custom frames are configured. Audio slots load from local files and play only after the browser has received a user interaction.

Not implemented yet:

- Per-slot thumbnail previews outside the game canvas.
- Per-audio volume controls in the editor UI.
- Per-effect transform and duration controls in the editor UI.
- IndexedDB blob garbage collection after Reset.
- Cloud sync, accounts, marketplace, scripted effects, or timeline editing.

User-facing documentation lives in `docs/theme-customization.md`.

## Gameplay Boundary

Custom content never changes gameplay authority:

- Collision boxes remain engine-defined.
- Runner position and velocity remain engine-defined.
- Jump height, gravity, fast-drop gravity, speed, acceleration, obstacle spacing, and score factor remain engine-defined.
- Effects do not participate in collision detection.
- Effects should not obscure active obstacles beyond configured opacity limits.
- Theme loading failure must never prevent the game from starting.

## Architecture

Add a theme layer between game state and Canvas rendering.

- `theme/types.ts`: theme schema, asset slot identifiers, effect slot identifiers, transforms, validation result types.
- `theme/defaultTheme.ts`: built-in vector/pixel fallback mapping and default effect definitions.
- `theme/storage.ts`: IndexedDB-backed persistence for theme metadata, image blobs, and audio blobs.
- `theme/assets.ts`: file validation, image/audio decoding, object URL lifecycle, thumbnail generation.
- `theme/effects.ts`: effect instance creation from gameplay events and per-frame effect updates.
- `game/events.ts`: DOM-free event derivation from game state transitions, such as jump start, land, score milestone, and crash.
- `game/renderer.ts`: consume resolved theme assets and active effect instances.
- `main.ts`: wire editor UI, theme loading, theme saving, user input, and audio unlock.

The core engine remains DOM-free. It can expose enough state for event derivation, but it should not know about uploaded files, images, audio, or editor UI.

## Data Model

Theme metadata is JSON; large binary assets live separately in IndexedDB.

```ts
type AssetSlot =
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

type AudioSlot =
  | 'audio.jump'
  | 'audio.land'
  | 'audio.scoreMilestone'
  | 'audio.fastDrop'
  | 'audio.crash';

type EffectSlot =
  | 'effect.jump'
  | 'effect.land'
  | 'effect.duck'
  | 'effect.fastDrop'
  | 'effect.scoreMilestone'
  | 'effect.crash';

interface VisualTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  opacity: number;
  fit: 'contain' | 'cover' | 'stretch';
}

interface ImageAssetConfig {
  slot: AssetSlot;
  blobId?: string;
  transform: VisualTransform;
}

interface AudioAssetConfig {
  slot: AudioSlot;
  blobId?: string;
  volume: number;
}

interface EffectConfig {
  slot: EffectSlot;
  mode: 'fallback' | 'disabled' | 'single-image' | 'sequence';
  frameBlobIds: string[];
  durationMs: number;
  transform: VisualTransform;
  audioSlot?: AudioSlot;
}
```

## Fallback Rules

Resolution order:

1. Use the user-configured asset if metadata is valid and the blob decodes.
2. If user asset is missing, invalid, too large, or fails to decode, use the built-in fallback for that slot.
3. If the effect slot is disabled, skip the effect and render only base gameplay.
4. If audio cannot decode or playback is blocked, continue silently and show a non-blocking status message.
5. If theme metadata is corrupted, discard it and restore the default theme.

Suggested first-version limits:

- Images: `PNG`, `JPG`, `WebP`; maximum 4 MB per file; decode into a capped preview canvas when needed.
- Effect sequences: 2-8 frames.
- Audio: `MP3`, `WAV`, `OGG`; maximum 2 MB per file.
- Theme total size warning at 20 MB.

## UI Design

The game remains the first screen. Add a compact customization panel that can open without replacing the play surface.

Panel structure:

- Tabs: Runner, Obstacles, Scene, Effects, Audio.
- Each tab contains slot rows with upload, preview, reset, and controls.
- Image slots show scale, offset X/Y, opacity, fit mode.
- Effect slots show mode, frame uploader, duration, transform controls, audio binding, and preview trigger.
- Audio slots show upload, test button, volume, reset.
- A global Reset Theme action restores defaults.

The panel should use dense controls rather than a marketing-style layout. Preview should happen on the existing game canvas or a small slot preview, not on a separate decorative page.

## Event and Effect Behavior

The renderer should receive active effects created from gameplay events:

- `jump`: emitted when jump input starts from grounded state.
- `land`: emitted when runner transitions from airborne to grounded.
- `duck`: emitted when runner starts ducking on the ground.
- `fastDrop`: emitted when duck input is held while airborne.
- `scoreMilestone`: emitted when score crosses each 100-point boundary.
- `crash`: emitted once when status transitions to crashed.

Effects are transient render objects:

- `startedAtMs`
- `durationMs`
- `slot`
- `frameIndex`
- `positionAnchor`
- `transform`
- `opacity`

They expire automatically after duration. They never mutate game state.

## Storage and Privacy

All uploaded assets stay in the browser. No server upload, account, analytics, or telemetry is required.

Use IndexedDB for blobs and theme metadata. Local storage can keep only small keys such as active theme id or migration version.

Object URLs created for previews must be revoked when assets are replaced or the page unloads.

## Error Handling

Use non-blocking messages:

- Unsupported file type.
- File too large.
- Image could not be decoded.
- Audio could not be decoded.
- Audio playback requires user interaction.
- Theme restored because saved data was invalid.

The game should continue running with default assets whenever possible.

## Testing

Unit tests:

- Theme schema validation accepts valid themes.
- Invalid metadata falls back to default.
- Asset slot resolution chooses user asset before fallback.
- Missing blobs fall back per slot.
- Effect slots create single-image and sequence effects.
- Disabled effect slots produce no effect.
- Game event derivation emits jump, land, duck, fast drop, score milestone, and crash at the correct transitions.

Browser verification:

- Upload image to runner slot and see it on Canvas.
- Adjust scale/offset and see preview update.
- Upload two-frame jump effect and see it play on jump.
- Remove uploaded effect and confirm fallback effect appears.
- Upload crash audio, trigger crash, and confirm playback after user interaction.
- Reload page and confirm theme persists.
- Corrupt or remove stored blob and confirm default fallback.
