import Phaser from 'phaser';

class MigrationScene extends Phaser.Scene {
  constructor() {
    super('MigrationScene');
  }

  create() {
    const { width, height } = this.scale;

    this.cameras.main.setBackgroundColor('#17212b');

    this.add
      .text(width / 2, height / 2 - 48, 'Dice Reverse', {
        color: '#ffffff',
        fontFamily: 'Arial, sans-serif',
        fontSize: '48px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height / 2 + 20, 'Phaser migration entry point', {
        color: '#b7c5d3',
        fontFamily: 'Arial, sans-serif',
        fontSize: '24px',
      })
      .setOrigin(0.5);
  }
}

const canvas = document.getElementById('myCanvas');

export const phaserGame = new Phaser.Game({
  type: Phaser.CANVAS,
  canvas,
  width: 840,
  height: 840,
  backgroundColor: '#17212b',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [MigrationScene],
});
