# Any-T-Rex Design

## Goal

Build a playable Chrome Dino style runner in this repository. The first screen is the game itself, not a landing page. It should work locally in a browser, support keyboard and touch controls, and include enough polish to feel like a complete small product.

## Product Scope

Any-T-Rex is an endless runner inspired by the offline T-Rex game:

- A pixel-style T-Rex runs on a horizontal desert track.
- The player presses Space, ArrowUp, or taps to start and jump.
- ArrowDown makes the T-Rex duck on the ground and fast-drop in the air.
- Cacti and pterodactyls scroll from right to left.
- Score increases with distance, high score persists in local storage, and speed ramps over time.
- The world alternates between day and night after distance milestones.
- Collision ends the run and shows an in-canvas restart affordance.
- A pause control is available with `P`.

## Architecture

The game is split into testable core logic and browser presentation.

- `src/game/types.ts` defines shared state and configuration types.
- `src/game/config.ts` stores tunable physics, scoring, obstacle, and visual constants.
- `src/game/random.ts` provides a deterministic seeded random generator for repeatable tests.
- `src/game/engine.ts` owns state transitions: start, jump, duck, pause, restart, scoring, speed, obstacle spawning, and collision.
- `src/game/renderer.ts` renders the state to Canvas.
- `src/main.ts` wires Canvas, input, animation loop, high score persistence, and resizing.

The engine has no DOM dependency. Tests call it directly.

## Technical Choices

- Vite for local development and static build.
- TypeScript for explicit game state contracts.
- Vitest for fast unit tests.
- HTML Canvas 2D for the primary game surface.
- CSS for surrounding UI, responsive layout, and dark/light page treatment.

No external gameplay engine is needed because this game has a small ruleset and the goal is to keep the implementation transparent.

## UX Details

The first viewport contains a centered game canvas with compact controls and status text. The design stays close to the original black-and-white pixel language, but adds restrained color accents for clarity. It avoids a marketing hero and keeps all expected controls visible around the play surface.

The Canvas scales to fit desktop and mobile widths while keeping a stable 16:7 playfield. Game logic runs in virtual pixels so collision and physics are independent from device pixel ratio.

## Testing

Unit tests cover the core engine:

- Initial state and start transition.
- Jump and gravity.
- Duck and fast-drop behavior.
- Score and speed progression.
- Obstacle spawning after the initial clear window.
- Collision ends the run.
- Restart resets the active run while preserving high score inputs at the app layer.
- Day/night toggles by score distance.

Build verification runs `pnpm test` and `pnpm build`. Browser verification opens the local Vite server and checks the game renders, starts, scores, and can restart.

