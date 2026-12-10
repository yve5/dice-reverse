# Original CreateJS behavior inventory

This document records the legacy CreateJS behavior that served as the migration reference. The active application now starts directly in Phaser; migration progress and remaining mobile deployment work are tracked in `README.md`.

## Screens and flow

| Screen or phase | Current behavior to preserve                                                                                                                                                                                                                                                                                 |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Loading         | Loads the sound manifest on desktop, then shows the title after a short loading sequence. On touch devices, sound is disabled and the same delay is simulated.                                                                                                                                               |
| Title           | Shows the title artwork, copyright text, and a player-count selector from 2 to 8. `START` creates a map; `TOP PAGE` navigates to gamedesign.jp.                                                                                                                                                              |
| Map preview     | Shows a randomly generated board and asks “Play this board?”. `YES` starts the game; `NO` generates another board.                                                                                                                                                                                           |
| Player turn     | Shows active players and their territory/stock counts. The human selects one of their territories with more than one die, then an adjacent enemy territory to attack. Selecting the origin again cancels the selection. `END TURN` ends the human turn.                                                      |
| Computer turn   | The computer chooses a legal attack when one is available. Origin and target highlights appear with short delays, then combat runs. If no attack is selected, the computer proceeds to reinforcement.                                                                                                        |
| Reinforcement   | The current player receives stock based on their largest connected group of territories, capped at 64 stock dice. Stock dice are placed one at a time at random on owned territories with fewer than 8 dice. The turn advances when stock is exhausted or no territory can accept a die.                     |
| Combat          | Attacker and defender dice animate and roll. Only the territory's dice count contribute to each score. The attacker wins only with a strictly higher total; ties are defender wins. On success, the attacker takes the target and leaves one die at the origin. On failure, the origin is left with one die. |
| Game over       | When the human has no territories, an overlay fades in, then the message appears. `TITLE` returns to the title; `HISTORY` opens replay.                                                                                                                                                                      |
| Victory         | When one active player remains, the victory animation flashes, then `HISTORY` becomes available.                                                                                                                                                                                                             |
| History/replay  | Restores the initial board and automatically replays recorded reinforcements and attacks, including highlights and success/failure outcomes. `TITLE` returns to the title; `TOP PAGE` navigates externally.                                                                                                  |

## Game rules and state

- The board grid is 28 by 32 cells. The game supports up to 32 area slots; generated playable areas use area IDs starting at 1.
- Map generation is random. It grows regions over a hex-neighbor grid, removes regions with 5 or fewer cells, assigns remaining areas among players, then distributes starting dice. The preview can be regenerated with `NO`.
- Player count is selectable from 2 to 8. Turn order is shuffled at game start. Player 0 is the human; the remaining players are computer-controlled.
- A player can attack an adjacent enemy territory from an owned territory containing at least 2 dice. A successful attack transfers the territory and all but one die from the origin. A failed attack leaves one die at the origin.
- Combat uses six-sided dice. The total is rolled once per die in each participating territory. Equal totals favor the defender.
- Eliminated players are skipped. The game ends when the human is eliminated or only one player remains.
- History records each reinforcement and attack result. Replay reconstructs the board from its saved initial territory owners and dice counts.

## Input and responsive behavior

- The legacy game used canvas stage mouse events for pointer input and enabled CreateJS touch support when available.
- Territory selection hit-tests both the territory shape and its die sprite. The title player-count selector is also pointer/touch hit-tested.
- Buttons support hover state and activation on pointer release after a button has been selected. Preserve the current click targets and screen-specific button actions.
- The canvas uses an 840 by 840 design coordinate system and scales uniformly to fit the initial viewport. Cell spacing, text positions, and board overlays use the same scale.
- The legacy source did not register a window resize or orientation-change listener. Phaser now uses its `FIT` scale manager to resize the canvas.
- Sound is disabled when touch support is detected. Mobile migration should preserve this behavior unless a separate product change is requested.

## Audio and visual effects

- Local sound files: `button.wav`, `clear.wav`, `click.wav`, `dice.wav`, `fail.wav`, `myturn.wav`, `over.wav`, and `success.wav` under `public/sound/`.
- Sounds are played at volume 0.5. They indicate button presses, territory selection, the human turn, combat dice, attack success/failure, victory, and defeat.
- Important visual effects include source/target territory highlights, dice rolling and bouncing with shadows, delayed computer actions, game-over fade and message entrance, and the blinking victory animation.
- Territory dice, buttons, and player indicators were recreated with Phaser-native drawing helpers. The generated CreateJS artwork files were removed after the Phaser entry point was wired.

## Current migration boundaries

| Concern                                                                                    | Current source of behavior                                     | Phaser migration note                                                            |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Rules, map, players, AI choices, and history data                                          | `src/features/components/game.js` and `src/features/entities/` | Preserve semantics and data shape; keep this logic independent of Phaser scenes. |
| Screen flow, rendering, input dispatch, turn timing, combat animation, replay presentation | `src/phaser/main.js`                                           | Phaser scene is the direct browser entry point.                                  |
| Artwork                                                                                    | `src/phaser/assets.js` and Phaser scene drawing                | Phaser-native equivalents replace the generated CreateJS symbols.                |
| Sound manifest and files                                                                   | `src/features/resources/main.js`, `public/sound/`              | Preserve sound IDs and `/dice-reverse/sound/` deployment path.                   |
| Production base path                                                                       | `vite.config.js`                                               | Keep `/dice-reverse` for deployment.                                             |

### Step 2: isolate game logic

Completed. `Game` owns turn advancement, reinforcement stock and placement, attack validation and selection, combat rolls and resolution, and history restoration/replay mutations. `src/phaser/main.js` owns Phaser input, animation, sound playback, and rendering, and calls those game methods. Map generation and computer move selection remain in `Game`.

The battle dice completion flags are still advanced by the presentation loop while the dice animate. Keep that animation timing in the view during the Phaser migration; only the roll values and resulting game-state changes belong to game logic.

## Parity checklist

- [x] Loading and sound setup behave as before on desktop and touch devices.
- [x] Title, player-count selection, start, and top-page navigation work.
- [x] Map preview, regeneration, and confirmation work; map generation semantics are unchanged.
- [x] Human selection, cancellation, legal attack targeting, and end-turn behavior match.
- [x] Computer turns, delayed highlights, legal attack selection, and no-attack reinforcement match.
- [x] Reinforcement count, stock cap, random placement, and per-territory die cap match.
- [x] Combat rolls, animation, score comparison, tie handling, ownership transfer, and sounds match.
- [x] Active-player display, elimination, defeat, victory, and return actions match.
- [x] History restores the initial state and replays all reinforcements and attacks in the same order.
- [x] Canvas sizing and current touch/sound behavior match at supported viewport sizes.
- [x] `/dice-reverse` base-path and local sound URLs work in the production build.
