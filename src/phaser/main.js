import Phaser from 'phaser';
import { Game, GAME_XMAX, GAME_YMAX } from '../features/components/game';

const VIEW_WIDTH = 840;
const VIEW_HEIGHT = 840;
const CELL_WIDTH = 27;
const CELL_HEIGHT = 18;
const BOARD_TOP = 50;
const AREA_COLORS = [
  0xb37ffe,
  0xb3ff01,
  0x009302,
  0xff7ffe,
  0xff7f01,
  0xb3fffe,
  0xffff01,
  0xff5858,
];

class BoardScene extends Phaser.Scene {
  constructor() {
    super('BoardScene');
    this.boardObjects = [];
    this.uiObjects = [];
  }

  create() {
    this.gameState = new Game();
    this.started = false;
    this.historyMode = false;
    this.historyTimer = null;
    this.cameras.main.setBackgroundColor('#ffffff');
    this.showTitle();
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
    const scale = Math.min(
      this.scale.width / VIEW_WIDTH,
      this.scale.height / VIEW_HEIGHT
    );
    const width = 140 * scale;
    const height = 54 * scale;
    const background = this.add
      .rectangle(x, y, width, height, 0xe7e7e7)
      .setStrokeStyle(2 * scale, 0x222244)
      .setInteractive({ useHandCursor: true });
    const text = this.add
      .text(x, y, label, {
        color: '#111111',
        fontFamily: 'Anton, Arial, sans-serif',
        fontSize: `${20 * scale}px`,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    background.on('pointerover', () => background.setFillStyle(0xffffff));
    background.on('pointerout', () => background.setFillStyle(0xe7e7e7));
    background.on('pointerdown', () => background.setFillStyle(0xcfcfcf));
    background.on('pointerup', (pointer) => {
      background.setFillStyle(0xffffff);
      if (pointer.getDistance() < 12) {
        onClick();
      }
    });

    this.addUiObject(background);
    this.addUiObject(text);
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
        background.setFillStyle(this.gameState.pmax === count ? 0x222244 : 0xe7e7e7);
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
    this.stopHistoryPlayback();
    this.historyMode = false;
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
    BoardScene.clearObjects(this.boardObjects);
    BoardScene.clearObjects(this.uiObjects);
    this.historyMode = false;
    const playerCount = this.gameState.pmax;
    this.gameState = new Game();
    this.gameState.set_player_count(playerCount);
    this.gameState.make_map();
    this.started = false;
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
    BoardScene.clearObjects(this.uiObjects);
    this.drawGameState();
    this.addButton('END TURN', 740, 688, () => this.endTurn());
    this.addButton('TITLE', 740, 760, () => this.showTitle());
  }

  endTurn() {
    this.gameState.start_reinforcement();
    while (this.gameState.place_reinforcement() >= 0) {
      // Apply each stock die through the existing game rule.
    }
    this.gameState.next_player();
    this.drawGameState();

    const activePlayers = this.gameState.jun.filter(
      (player) => this.gameState.player[player].area_tc > 0
    ).length;
    if (this.gameState.player[this.gameState.user].area_tc === 0) {
      this.showEndScreen('gameover');
    } else if (activePlayers === 1) {
      this.showEndScreen('win');
    }
  }

  showEndScreen(result) {
    this.stopHistoryPlayback();
    BoardScene.clearObjects(this.uiObjects);

    if (result === 'gameover') {
      this.addUiObject(
        this.add.rectangle(VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_WIDTH - 20, 360, 0x000000)
      );
      this.addUiText('G A M E O V E R', VIEW_WIDTH / 2, VIEW_HEIGHT / 2, {
        color: '#ffffff',
        fontSize: '64px',
      });
      this.addButton('TITLE', VIEW_WIDTH / 2 - 100, VIEW_HEIGHT / 2 + 160, () => this.showTitle());
      this.addButton('HISTORY', VIEW_WIDTH / 2 + 100, VIEW_HEIGHT / 2 + 160, () => this.showHistory());
      return;
    }

    const winText = this.addUiText('YOU WIN!', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 70, {
      color: '#ffcc00',
      fontSize: '72px',
      fontStyle: 'bold',
      stroke: '#222244',
      strokeThickness: 6,
    });
    this.tweens.add({
      targets: winText,
      scale: 1.15,
      duration: 450,
      yoyo: true,
      repeat: 2,
    });
    this.addButton('HISTORY', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 70, () => this.showHistory());
  }

  showHistory() {
    this.stopHistoryPlayback();
    this.historyMode = true;
    BoardScene.clearObjects(this.uiObjects);
    this.gameState.restore_history_start();
    this.drawGameState();
    this.addUiText('HISTORY', VIEW_WIDTH / 2, 28, {
      fontSize: '22px',
      fontStyle: 'bold',
    });
    this.addButton('TITLE', VIEW_WIDTH / 2 - 100, VIEW_HEIGHT * 0.88, () => this.showTitle());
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
      this.gameState.replay_attack(index);
    }
    this.drawGameState();
    this.historyTimer = this.time.delayedCall(250, () => this.replayHistoryStep(index + 1));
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
        cellX[cell] = boardLeft + column * cellWidth + (row % 2 ? cellWidth / 2 : 0);
        cellY[cell] = boardTop + row * cellHeight;
      }
    }

    const vertexX = [cellWidth / 2, cellWidth, cellWidth, cellWidth / 2, 0, 0, cellWidth / 2];
    const vertexY = [-bevel, bevel, cellHeight - bevel, cellHeight + bevel, cellHeight - bevel, bevel, -bevel];

    game.adat.forEach((area) => {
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

      graphics
        .fillStyle(AREA_COLORS[area.arm] ?? 0x000000, 1)
        .lineStyle(4 * scale, 0x222244, 1)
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
    const diceGraphics = this.addBoardObject(this.add.graphics());
    const dieSize = 26 * scale;

    game.adat.forEach((area) => {
      if (area.size === 0) {
        return;
      }

      const cell = area.cpos;
      const centerX = cellX[cell] + cellWidth / 2;
      const centerY = cellY[cell] + cellHeight / 2;
      const left = centerX - dieSize / 2;
      const top = centerY - dieSize / 2;
      const color = AREA_COLORS[area.arm] ?? 0x000000;

      diceGraphics
        .fillStyle(color, 1)
        .lineStyle(2 * scale, 0x222244, 1)
        .fillRoundedRect(left, top, dieSize, dieSize, 4 * scale)
        .strokeRoundedRect(left, top, dieSize, dieSize, 4 * scale);

      this.addBoardObject(
        this.add.text(centerX, centerY, String(area.dice), {
          color: '#ffffff',
          fontFamily: 'Anton, Arial, sans-serif',
          fontSize: `${16 * scale}px`,
          fontStyle: 'bold',
          stroke: '#222244',
          strokeThickness: 1.5 * scale,
        }).setOrigin(0.5)
      );
    });
  }

  drawPlayerIndicators(game, layout) {
    const { scale } = layout;
    const activePlayers = game.jun.filter((player) => game.player[player].area_tc > 0);
    const spacing = 100 * scale;
    const firstX =
      this.scale.width / 2 - ((activePlayers.length - 1) * spacing) / 2;
    const indicatorY = 770 * scale;
    const indicatorGraphics = this.addBoardObject(this.add.graphics());

    activePlayers.forEach((player, index) => {
      const x = firstX + index * spacing;
      const color = AREA_COLORS[player] ?? 0x000000;
      const active = game.jun[game.ban] === player;
      const badgeSize = 28 * scale;
      const badgeX = x - 20 * scale;
      const badgeY = indicatorY - badgeSize / 2;

      if (active) {
        indicatorGraphics
          .lineStyle(3 * scale, 0xff0000, 1)
          .strokeCircle(x - 6 * scale, indicatorY, 20 * scale);
      }

      indicatorGraphics
        .fillStyle(color, 1)
        .lineStyle(2 * scale, 0x222244, 1)
        .fillRoundedRect(badgeX, badgeY, badgeSize, badgeSize, 4 * scale)
        .strokeRoundedRect(badgeX, badgeY, badgeSize, badgeSize, 4 * scale);

      this.addBoardObject(
        this.add.text(x + 12 * scale, indicatorY - 5 * scale, String(game.player[player].area_tc), {
          color: '#000000',
          fontFamily: 'Anton, Arial, sans-serif',
          fontSize: `${22 * scale}px`,
          fontStyle: 'bold',
        }).setOrigin(0, 0.5)
      );

      if (game.player[player].stock > 0) {
        this.addBoardObject(
          this.add.text(x + 12 * scale, indicatorY + 18 * scale, String(game.player[player].stock), {
            color: '#000000',
            fontFamily: 'Anton, Arial, sans-serif',
            fontSize: `${14 * scale}px`,
          }).setOrigin(0, 0.5)
        );
      }
    });
  }

  drawGameState() {
    BoardScene.clearObjects(this.boardObjects);
    const layout = this.drawBoard(this.gameState);
    this.drawAreaDice(this.gameState, layout);
    if (this.started && !this.historyMode) {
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
  scene: [BoardScene],
});
