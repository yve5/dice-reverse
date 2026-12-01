# Repository guidance

## Migration work

- Treat the existing game as the behavioral reference. Preserve gameplay rules, turn order, random map generation, history and replay, input handling, sound, rendering, and responsive sizing unless the task explicitly asks to change them.
- Migrate incrementally. Keep the current app runnable while introducing replacement modules or views, and avoid a one-step rewrite that removes the existing implementation before its replacement is complete.
- Before changing a behavior-bearing area, identify its current entry points and callers. Prefer adapters or narrow interfaces at migration boundaries over broad rewrites or duplicated state.
- Keep game rules and state transitions independent from presentation where practical. Do not change their semantics as part of a rendering or framework migration.
- Preserve existing public names, data shapes, asset identifiers, and URL/base-path behavior unless a migration requirement calls for an intentional change.
- Do not remove existing files, assets, or code paths merely because the new implementation appears to replace them. Remove them only after the replacement is wired in and their callers are confirmed migrated.
- Keep changes focused on the requested migration. Avoid unrelated cleanup, dependency upgrades, formatting churn, and feature changes.
- When adding or changing automated checks, preserve the current app's expected behaviors and cover migration boundaries as well as the new implementation.

## Current application context

- This is a Vite app using browser JavaScript modules; `src/main.js` is the current application entry point.
- `src/features/components/game.js` contains game logic and state. Entities and supporting logic live under `src/features/entities/` and `src/features/utils/`; resources live under `src/features/resources/`.
- The app uses a canvas-oriented renderer and event-driven input. Keep rendering and browser integration changes separate from game-rule changes.
- The production base path is configured in `vite.config.js` as `/dice-reverse`; preserve it for deployment unless explicitly instructed otherwise.
