import Phaser from 'phaser';
import { BoardScene } from './scenes/Board';
import { VIEW_WIDTH, VIEW_HEIGHT } from './resources/constants';

export const phaserGame = new Phaser.Game({
  type: Phaser.CANVAS,
  canvas: document.getElementById('myCanvas'),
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
