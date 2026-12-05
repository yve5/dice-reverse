# Dice Reverse

This repository contains a reverse engineering study about a dice war.

## Migration

Migrate incrementally, keeping the current game as the behavioral reference and runnable while Phaser is introduced.

Update the progress percentage as each step advances. Use 0%, 25%, 50%, 75%, or 100%; mark a step 100% only when its goal is complete and verified.

| ID  | Step                                 | Progress | Goal                                                                                                                                                                    |
| --- | ------------------------------------ | -------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Inventory current behavior           |     100% | Document screens, buttons, rules, turn order, map generation, history and replay, sounds, touch controls, resizing, and visual states.                                  |
| 2   | Isolate game logic                   |     100% | Keep rules and state in `src/features/components/game.js` and related entities. Define a clear boundary between game logic and rendering in `src/main.js`.              |
| 3   | Introduce Phaser alongside CreateJS  |     100% | Add a Phaser entry point or scene and keep the existing CreateJS game available during migration.                                                                       |
| 4   | Migrate the board                    |     100% | Render the board and its cells in Phaser, preserving map layout, colors, and existing board behavior.                                                                   |
| 5   | Migrate dice and indicators          |     100% | Render dice, scores, turn indicators, and other status displays in Phaser, matching their current visual states.                                                        |
| 6   | Migrate buttons                      |     100% | Recreate the game buttons in Phaser and connect them to the existing actions without changing game rules.                                                               |
| 7   | Migrate end-game screens             |     100% | Recreate win, loss, and other end-game displays in Phaser, preserving their content and available actions.                                                              |
| 8   | Adapt generated rendering assets     |     100% | Recreate Phaser-native equivalents for the generated territory dice, buttons, and player indicators, and wire them into the Phaser scene.                                |
| 9   | Replace CreateJS services separately |     100% | Use Phaser pointer input, FIT resizing, tweens and timed events, and the existing sound manifest in the Phaser scene.                                                    |
| 10  | Check feature parity at each step    |     100% | Compare new games, turns, wins and losses, reinforcement and attack history, mouse/touch input, sound loading, and responsive canvas sizing; fix observed differences.      |
| 11  | Switch only after parity             |       0% | Make Phaser the main entry point once all existing behaviors are present. Remove CreateJS and its generated files only after confirming they have no remaining callers. |
| 12  | Prepare mobile deployment            |       0% | Stabilize the Phaser web version, then add Capacitor and verify layout, safe areas, and touch controls on Android and iOS devices.                                      |
|     | **Total**                            |  **83%** | Average progress across the 12 steps.                                                                                                                                   |
