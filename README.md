# Dice Reverse

This repository contains a reverse engineering study about a dice war.

## Migration to Phaser

Migrate incrementally, keeping the current game as the behavioral reference and runnable while Phaser is introduced.

Update the progress percentage as each step advances. Use 0%, 25%, 50%, 75%, or 100%; mark a step 100% only when its goal is complete and verified.

| ID  | Step                                 | Goal                                                                                                                                                                           | Progress |
| --- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------: |
| 1   | Inventory current behavior           | Document screens, buttons, rules, turn order, map generation, history and replay, sounds, touch controls, resizing, and visual states.                                         | 100%     |
| 2   | Isolate game logic                   | Keep rules and state in `src/features/components/game.js` and related entities. Define a clear boundary between game logic and rendering in `src/main.js`.                     | 0%       |
| 3   | Introduce Phaser alongside CreateJS  | Add a Phaser entry point or scene and keep the existing CreateJS game available during migration.                                                                              | 0%       |
| 4   | Migrate rendering in pieces          | Replace the board, dice, indicators, buttons, and end-game screens progressively. Adapt or recreate `public/areadice.js` and `public/mc.js`, which are generated for CreateJS. | 0%       |
| 5   | Replace CreateJS services separately | Migrate touch input, resizing, animation, and sound, preserving their current behavior.                                                                                        | 0%       |
| 6   | Check feature parity at each step    | Compare both versions through new games, turns, battles, game end, history and replay, sound, touch input, and resizing. Fix behavior differences before continuing.           | 0%       |
| 7   | Switch only after parity             | Make Phaser the main entry point once all existing behaviors are present. Remove CreateJS and its generated files only after confirming they have no remaining callers.        | 0%       |
| 8   | Prepare mobile deployment            | Stabilize the Phaser web version, then add Capacitor and verify layout, safe areas, and touch controls on Android and iOS devices.                                             | 0%       |
