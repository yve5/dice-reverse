import Phaser from 'phaser';
import { containsPoint } from '../features/utils';
import { Game } from '../features/components/game';
import { SOUND_MANIFEST } from '../features/resources/sound';
import { addAreaDie, addPhaserButton, addPlayerIndicator } from './assets';
import {
  GAME_XMAX,
  GAME_YMAX,
  VIEW_WIDTH,
  VIEW_HEIGHT,
  CELL_WIDTH,
  CELL_HEIGHT,
  BOARD_TOP,
  AREA_COLORS,
} from '../features/resources/constants';

class BoardScene extends Phaser.Scene {
  constructor() {
    super('BoardScene');
    this.boardObjects = [];
    this.uiObjects = [];
    this.soundsEnabled = false;
    this.areaHitPolygons = [];
    this.highlightedAreas = [];
    this.selectedArea = -1;
    this.turnPhase = 'title';
    this.turnTimer = null;
  }

  preload() {
    // Let Phaser unlock the audio context after the first user interaction.
    this.soundsEnabled = true;
    SOUND_MANIFEST.forEach(({ id, src }) => this.load.audio(id, src));
  }

  create() {
    this.gameState = new Game();
    this.started = false;
    this.historyMode = false;
    this.historyTimer = null;
    this.cameras.main.setBackgroundColor('#ffffff');
    this.input.on('pointerdown', this.handleBoardPointerDown, this);
    this.showTitle();
  }

  clearTurnTimer() {
    if (this.turnTimer) {
      this.turnTimer.remove();
      this.turnTimer = null;
    }
  }

  scheduleTurn(delay, callback) {
    this.clearTurnTimer();
    this.turnTimer = this.time.delayedCall(delay, () => {
      this.turnTimer = null;
      callback();
    });
  }

  stopHistoryPlayback() {
    if (this.historyTimer) {
      this.historyTimer.remove();
      this.historyTimer = null;
    }
  }

  static clearObjects(objects) {
    objects.forEach((object) => object.destroy());
    objects.length = 0;
  }

  addBoardObject(object) {
    this.boardObjects.push(object);
    return object;
  }

  addUiObject(object) {
    this.uiObjects.push(object);
    return object;
  }

  addButton(label, x, y, onClick) {
    addPhaserButton(this, label, x, y, () => {
      this.playGameSound('button');
      onClick();
    }).forEach((object) => this.addUiObject(object));
  }

  addPlayerCountSelector() {
    this.addUiText('PLAYERS', VIEW_WIDTH / 2, 550, {
      fontSize: '18px',
      fontStyle: 'bold',
    });

    for (let count = 2; count <= 8; count += 1) {
      const selected = this.gameState.pmax === count;
      const x = VIEW_WIDTH / 2 + (count - 5) * 70;
      const background = this.add
        .rectangle(x, 600, 48, 48, selected ? 0x222244 : 0xe7e7e7)
        .setStrokeStyle(2, 0x222244)
        .setInteractive({ useHandCursor: true });
      const text = this.add
        .text(x, 600, String(count), {
          color: selected ? '#ffffff' : '#111111',
          fontFamily: 'Anton, Arial, sans-serif',
          fontSize: '20px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);

      background.on('pointerover', () => {
        if (this.gameState.pmax !== count) background.setFillStyle(0xffffff);
      });
      background.on('pointerout', () => {
        background.setFillStyle(
          this.gameState.pmax === count ? 0x222244 : 0xe7e7e7
        );
      });
      background.on('pointerup', (pointer) => {
        if (pointer.getDistance() < 12) {
          this.gameState.set_player_count(count);
          this.showTitle();
        }
      });

      this.addUiObject(background);
      this.addUiObject(text);
    }
  }

  addUiText(text, x, y, style = {}) {
    return this.addUiObject(
      this.add
        .text(x, y, text, {
          color: '#111111',
          fontFamily: 'Anton, Arial, sans-serif',
          fontSize: '24px',
          ...style,
        })
        .setOrigin(0.5)
    );
  }

  showTitle() {
    this.clearTurnTimer();
    this.stopHistoryPlayback();
    this.tweens.killAll();
    this.historyMode = false;
    this.started = false;
    this.turnPhase = 'title';
    this.highlightedAreas = [];
    this.selectedArea = -1;
    BoardScene.clearObjects(this.boardObjects);
    BoardScene.clearObjects(this.uiObjects);
    this.addUiText('DICE REVERSE', VIEW_WIDTH / 2, 300, {
      fontSize: '48px',
      fontStyle: 'bold',
    });
    this.addPlayerCountSelector();
    this.addButton('START', 640, 390, () => this.showPreview());
    this.addButton('TOP PAGE', 640, 490, () => {
      window.location.href = 'https://www.gamedesign.jp/';
    });
  }

  showPreview() {
    this.clearTurnTimer();
    this.tweens.killAll();
    BoardScene.clearObjects(this.boardObjects);
    BoardScene.clearObjects(this.uiObjects);
    this.historyMode = false;
    const playerCount = this.gameState.pmax;
    this.gameState = new Game();
    this.gameState.set_player_count(playerCount);
    this.gameState.make_map();
    this.started = false;
    this.turnPhase = 'preview';
    this.highlightedAreas = [];
    this.selectedArea = -1;
    this.drawGameState();
    this.addUiText('Play this board?', 175, 688, {
      fontFamily: 'Roboto, Arial, sans-serif',
      fontSize: '24px',
    });
    this.addButton('YES', 500, 688, () => this.startGame());
    this.addButton('NO', 650, 688, () => this.showPreview());
  }

  startGame() {
    this.gameState.start_game();
    this.started = true;
    this.startPlayerTurn();
  }

  endTurn() {
    if (this.turnPhase === 'human') this.startSupply();
  }

  startPlayerTurn() {
    if (!this.started) return;
    this.clearTurnTimer();
    this.turnPhase = 'starting';
    this.selectedArea = -1;
    this.highlightedAreas = [];
    BoardScene.clearObjects(this.uiObjects);
    this.drawGameState();
    if (this.gameState.get_pn() === this.gameState.user) {
      this.startHumanTurn();
    } else {
      this.startComputerTurn();
    }
  }

  startHumanTurn() {
    this.turnPhase = 'human';
    this.playGameSound('myturn');
    this.addUiText(
      '1. Click your area. 2. Click a neighboring area to attack.',
      310,
      688,
      {
        fontFamily: 'Roboto, Arial, sans-serif',
        fontSize: '20px',
      }
    );
    this.addButton('END TURN', 740, 688, () => this.endTurn());
  }

  startComputerTurn() {
    this.turnPhase = 'computer';
    const noAttack = this.gameState.com_thinking();
    if (noAttack === 0) {
      this.startSupply();
      return;
    }
    this.highlightedAreas = [this.gameState.area_from];
    this.drawGameState();
    this.scheduleTurn(83, () => {
      this.highlightedAreas = [
        this.gameState.area_from,
        this.gameState.area_to,
      ];
      this.drawGameState();
      this.scheduleTurn(83, () => this.startBattle());
    });
  }

  startSupply() {
    this.clearTurnTimer();
    this.turnPhase = 'supply';
    this.selectedArea = -1;
    this.highlightedAreas = [];
    BoardScene.clearObjects(this.uiObjects);
    this.gameState.start_reinforcement();
    this.drawGameState();
    this.addUiText('Reinforcing territories…', VIEW_WIDTH / 2, 688, {
      fontFamily: 'Roboto, Arial, sans-serif',
      fontSize: '20px',
    });
    this.scheduleTurn(167, () => this.placeSupplyDie());
  }

  placeSupplyDie() {
    if (!this.started || this.turnPhase !== 'supply') return;
    const area = this.gameState.place_reinforcement();
    if (area < 0) {
      this.gameState.next_player();
      this.startPlayerTurn();
      return;
    }
    this.drawGameState();
    this.scheduleTurn(16, () => this.placeSupplyDie());
  }

  handleBoardPointerDown(pointer) {
    if (this.turnPhase !== 'human') return;
    let area = -1;
    for (let i = this.areaHitPolygons.length - 1; i >= 0; i -= 1) {
      const polygon = this.areaHitPolygons[i];
      if (polygon && containsPoint(polygon, pointer.x, pointer.y)) {
        area = i;
        break;
      }
    }
    if (area < 0) return;

    const player = this.gameState.get_pn();
    if (this.selectedArea < 0) {
      if (!this.gameState.select_attack_from(area, player)) return;
      this.selectedArea = area;
      this.highlightedAreas = [area];
      this.playGameSound('click');
      this.drawGameState();
      return;
    }
    if (area === this.selectedArea) {
      this.selectedArea = -1;
      this.highlightedAreas = [];
      this.drawGameState();
      return;
    }
    if (!this.gameState.select_attack_target(area, player)) return;
    this.highlightedAreas = [this.selectedArea, area];
    this.playGameSound('click');
    this.drawGameState();
    this.startBattle();
  }

  startBattle() {
    this.clearTurnTimer();
    this.turnPhase = 'battle';
    this.selectedArea = -1;
    this.highlightedAreas = [];
    this.gameState.prepare_battle();
    this.drawGameState();
    BoardScene.clearObjects(this.uiObjects);
    this.playGameSound('dice');
    this.showBattleRoll(false);
    this.scheduleTurn(850, () => {
      this.showBattleRoll(true);
      this.scheduleTurn(650, () => this.resolveBattle());
    });
  }

  showBattleRoll(showFinal) {
    BoardScene.clearObjects(this.uiObjects);
    this.addUiObject(
      this.add
        .rectangle(VIEW_WIDTH / 2, 420, 620, 250, 0xffffff, 0.96)
        .setStrokeStyle(3, 0x222244)
    );
    const centers = [260, 580];
    this.gameState.battle.forEach((side, sideIndex) => {
      const centerX = centers[sideIndex];
      const color = AREA_COLORS[side.arm] ?? 0x000000;
      this.addUiText(`PLAYER ${side.arm + 1}`, centerX, 320, {
        fontSize: '20px',
        fontStyle: 'bold',
      });
      for (let die = 0; die < 8; die += 1) {
        if (side.usedice[die] >= side.dmax) continue;
        const x = centerX + ((die % 4) - 1.5) * 42;
        const y = 375 + Math.floor(die / 4) * 48;
        const value = showFinal ? side.deme[die] + 1 : (die % 6) + 1;
        addAreaDie(this, { x, y, size: 30, color, value }).forEach((object) =>
          this.addUiObject(object)
        );
      }
      this.addUiText(
        showFinal ? `TOTAL ${side.sum}` : 'ROLLING…',
        centerX,
        480,
        {
          fontSize: '20px',
          fontStyle: 'bold',
        }
      );
    });
  }

  resolveBattle() {
    this.clearTurnTimer();
    const outcome = this.gameState.resolve_battle();
    this.playGameSound(outcome.defeat > 0 ? 'success' : 'fail');
    this.highlightedAreas = [];
    this.turnPhase = 'resolving';
    BoardScene.clearObjects(this.uiObjects);
    this.drawGameState();
    if (outcome.humanEliminated) {
      this.showEndScreen('gameover');
    } else if (outcome.activePlayers === 1) {
      this.showEndScreen('win');
    } else {
      this.startPlayerTurn();
    }
  }

  showEndScreen(result) {
    this.clearTurnTimer();
    this.stopHistoryPlayback();
    this.tweens.killAll();
    this.turnPhase = result;
    BoardScene.clearObjects(this.uiObjects);

    if (result === 'gameover') {
      const panel = this.add
        .rectangle(
          VIEW_WIDTH / 2,
          VIEW_HEIGHT / 2,
          VIEW_WIDTH - 20,
          360,
          0x000000
        )
        .setAlpha(0);
      const message = this.add
        .text(VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 120, 'G A M E O V E R', {
          color: '#ffffff',
          fontSize: '64px',
          fontFamily: 'Anton, Arial, sans-serif',
        })
        .setOrigin(0.5)
        .setAlpha(0);
      this.addUiObject(panel);
      this.addUiObject(message);
      this.tweens.add({
        targets: panel,
        alpha: 0.81,
        duration: 2700,
        onComplete: () => {
          this.playGameSound('over');
          this.tweens.add({
            targets: message,
            alpha: 1,
            y: VIEW_HEIGHT / 2 - 70,
            duration: 2667,
            onComplete: () => {
              this.addButton(
                'TITLE',
                VIEW_WIDTH / 2 - 100,
                VIEW_HEIGHT / 2 + 160,
                () => this.showTitle()
              );
              this.addButton(
                'HISTORY',
                VIEW_WIDTH / 2 + 100,
                VIEW_HEIGHT / 2 + 160,
                () => this.showHistory()
              );
            },
          });
        },
      });
      return;
    }

    const winText = this.add
      .text(VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 70, 'YOU WIN!', {
        color: '#ffcc00',
        fontFamily: 'Anton, Arial, sans-serif',
        fontSize: '72px',
        fontStyle: 'bold',
        stroke: '#222244',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setAlpha(0);
    this.addUiObject(winText);
    this.tweens.add({
      targets: winText,
      alpha: 1,
      delay: 333,
      duration: 50,
      yoyo: true,
      repeat: 3,
      onComplete: () => winText.setAlpha(1),
    });
    this.time.delayedCall(333, () => this.playGameSound('clear'));
    this.time.delayedCall(1333, () => {
      this.addButton('HISTORY', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 70, () =>
        this.showHistory()
      );
    });
  }

  playGameSound(soundId) {
    if (this.soundsEnabled) this.sound.play(soundId, { volume: 0.5 });
  }

  showHistory() {
    this.clearTurnTimer();
    this.stopHistoryPlayback();
    this.historyMode = true;
    this.turnPhase = 'history';
    BoardScene.clearObjects(this.uiObjects);
    this.gameState.restore_history_start();
    this.drawGameState();
    this.addUiText('HISTORY', VIEW_WIDTH / 2, 28, {
      fontSize: '22px',
      fontStyle: 'bold',
    });
    this.addButton('TITLE', VIEW_WIDTH / 2 - 100, VIEW_HEIGHT * 0.88, () =>
      this.showTitle()
    );
    this.addButton('TOP PAGE', VIEW_WIDTH / 2 + 100, VIEW_HEIGHT * 0.88, () => {
      window.location.href = 'https://www.gamedesign.jp/';
    });
    this.replayHistoryStep(0);
  }

  replayHistoryStep(index) {
    if (index >= this.gameState.his_c) {
      this.historyTimer = null;
      return;
    }

    const entry = this.gameState.his[index];
    if (entry.to === 0) {
      this.gameState.replay_reinforcement(index);
    } else {
      const replay = this.gameState.replay_attack(index);
      this.playGameSound(replay.success ? 'success' : 'fail');
    }
    this.drawGameState();
    const delay = entry.to === 0 ? 16 : 250;
    this.historyTimer = this.time.delayedCall(delay, () =>
      this.replayHistoryStep(index + 1)
    );
  }

  drawBoard(game) {
    const graphics = this.addBoardObject(this.add.graphics());
    const scale = Math.min(
      this.scale.width / VIEW_WIDTH,
      this.scale.height / VIEW_HEIGHT
    );
    const cellWidth = CELL_WIDTH * scale;
    const cellHeight = CELL_HEIGHT * scale;
    const bevel = 3 * scale;
    const boardLeft =
      this.scale.width / 2 - (GAME_XMAX * cellWidth) / 2 - cellWidth / 4;
    const boardTop = BOARD_TOP * scale;
    const cellX = new Array(GAME_XMAX * GAME_YMAX);
    const cellY = new Array(GAME_XMAX * GAME_YMAX);

    for (let row = 0; row < GAME_YMAX; row += 1) {
      for (let column = 0; column < GAME_XMAX; column += 1) {
        const cell = row * GAME_XMAX + column;
        cellX[cell] =
          boardLeft + column * cellWidth + (row % 2 ? cellWidth / 2 : 0);
        cellY[cell] = boardTop + row * cellHeight;
      }
    }

    const vertexX = [
      cellWidth / 2,
      cellWidth,
      cellWidth,
      cellWidth / 2,
      0,
      0,
      cellWidth / 2,
    ];
    const vertexY = [
      -bevel,
      bevel,
      cellHeight - bevel,
      cellHeight + bevel,
      cellHeight - bevel,
      bevel,
      -bevel,
    ];

    this.areaHitPolygons = [];
    game.adat.forEach((area, areaIndex) => {
      if (area.size === 0) {
        return;
      }

      const points = [];
      let index = 0;
      let cell = area.line_cel[index];
      let direction = area.line_dir[index];
      const startCell = cell;
      const startDirection = direction;

      for (let count = 0; count < area.line_cel.length; count += 1) {
        points.push({
          x: cellX[cell] + vertexX[direction],
          y: cellY[cell] + vertexY[direction],
        });

        const nextDirection = direction + 1;
        points.push({
          x: cellX[cell] + vertexX[nextDirection],
          y: cellY[cell] + vertexY[nextDirection],
        });

        index += 1;
        cell = area.line_cel[index];
        direction = area.line_dir[index];
        if (cell === startCell && direction === startDirection) {
          break;
        }
      }

      if (points.length < 3) {
        return;
      }

      this.areaHitPolygons[areaIndex] = points;
      const highlighted = this.highlightedAreas.includes(areaIndex);

      graphics
        .fillStyle(
          highlighted ? 0x000000 : (AREA_COLORS[area.arm] ?? 0x000000),
          1
        )
        .lineStyle(4 * scale, highlighted ? 0xff0000 : 0x222244, 1)
        .beginPath()
        .moveTo(points[0].x, points[0].y);

      for (let point = 1; point < points.length; point += 1) {
        graphics.lineTo(points[point].x, points[point].y);
      }

      graphics.closePath().fillPath().strokePath();
    });

    return { cellX, cellY, cellWidth, cellHeight, scale };
  }

  drawAreaDice(game, layout) {
    const { cellX, cellY, cellWidth, cellHeight, scale } = layout;
    const dieSize = 26;

    game.adat.forEach((area) => {
      if (area.size === 0) {
        return;
      }

      const cell = area.cpos;
      const centerX = cellX[cell] + cellWidth / 2;
      const centerY = cellY[cell] + cellHeight / 2;
      const color = AREA_COLORS[area.arm] ?? 0x000000;
      addAreaDie(this, {
        x: centerX,
        y: centerY,
        size: dieSize,
        color,
        value: area.dice,
        scale,
      }).forEach((object) => this.addBoardObject(object));
    });
  }

  drawPlayerIndicators(game, layout) {
    const { scale } = layout;
    const activePlayers = game.jun.filter(
      (player) => game.player[player].area_tc > 0
    );
    const spacing = 100 * scale;
    const firstX =
      this.scale.width / 2 - ((activePlayers.length - 1) * spacing) / 2;
    const indicatorY = 770 * scale;
    activePlayers.forEach((player, index) => {
      const x = firstX + index * spacing;
      const active = game.jun[game.ban] === player;
      addPlayerIndicator(this, {
        x,
        y: indicatorY,
        color: AREA_COLORS[player] ?? 0x000000,
        territories: game.player[player].area_tc,
        stock: game.player[player].stock,
        active,
        scale,
      }).forEach((object) => this.addBoardObject(object));
    });
  }

  drawGameState() {
    BoardScene.clearObjects(this.boardObjects);
    const layout = this.drawBoard(this.gameState);
    this.drawAreaDice(this.gameState, layout);
    if (this.started && !this.historyMode && this.turnPhase !== 'battle') {
      this.drawPlayerIndicators(this.gameState, layout);
    }
  }
}

const canvas = document.getElementById('myCanvas');

export const phaserGame = new Phaser.Game({
  type: Phaser.CANVAS,
  canvas,
  width: VIEW_WIDTH,
  height: VIEW_HEIGHT,
  backgroundColor: '#ffffff',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  fps: { target: 60 },
  input: { touch: { capture: true } },
  scene: [BoardScene],
});
