export function addPlayerIndicator(
  scene,
  { x, y, color, territories, stock, active, scale }
) {
  const objects = [];
  const badgeSize = 28 * scale;
  const badgeX = x - 20 * scale;
  const badgeY = y - badgeSize / 2;
  const graphics = scene.add.graphics();

  if (active) {
    graphics
      .lineStyle(3 * scale, 0xff0000, 1)
      .strokeCircle(x - 6 * scale, y, 20 * scale);
  }

  graphics
    .fillStyle(color, 1)
    .lineStyle(2 * scale, 0x222244, 1)
    .fillRoundedRect(badgeX, badgeY, badgeSize, badgeSize, 4 * scale)
    .strokeRoundedRect(badgeX, badgeY, badgeSize, badgeSize, 4 * scale);
  objects.push(graphics);
  objects.push(
    scene.add
      .text(x + 12 * scale, y - 5 * scale, String(territories), {
        color: '#000000',
        fontFamily: 'Anton, Arial, sans-serif',
        fontSize: `${22 * scale}px`,
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5)
  );

  if (stock > 0) {
    objects.push(
      scene.add
        .text(x + 12 * scale, y + 18 * scale, String(stock), {
          color: '#000000',
          fontFamily: 'Anton, Arial, sans-serif',
          fontSize: `${14 * scale}px`,
        })
        .setOrigin(0, 0.5)
    );
  }
  return objects;
}
