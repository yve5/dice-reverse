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
  }

  create() {
    const game = new Game();
    game.make_map();

    this.cameras.main.setBackgroundColor('#ffffff');
    this.drawBoard(game);
  }

  drawBoard(game) {
    const graphics = this.add.graphics();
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
