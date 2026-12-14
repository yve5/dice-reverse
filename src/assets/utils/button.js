export function addPhaserButton(scene, label, x, y, onClick) {
  const scale = Math.min(scene.scale.width / 840, scene.scale.height / 840);
  const background = scene.add
    .rectangle(x, y, 140 * scale, 54 * scale, 0xe7e7e7)
    .setStrokeStyle(2 * scale, 0x222244)
    .setInteractive({ useHandCursor: true });

  const text = scene.add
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
    if (pointer.getDistance() < 12) onClick();
  });

  return [background, text];
}
