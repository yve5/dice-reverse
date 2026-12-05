// Phaser-native replacements for the generated CreateJS symbols in mc.js and
// areadice.js. Territory outlines remain data driven from Game.adat in main.js.
export const AREA_COLORS = [
  0xb37ffe,
  0xb3ff01,
  0x009302,
  0xff7ffe,
  0xff7f01,
  0xb3fffe,
  0xffff01,
  0xff5858,
];

const darken = (color, amount) => {
  const hex = color.toString(16).padStart(6, '0');
  const red = Math.floor(parseInt(hex.slice(0, 2), 16) * amount);
  const green = Math.floor(parseInt(hex.slice(2, 4), 16) * amount);
  const blue = Math.floor(parseInt(hex.slice(4, 6), 16) * amount);
  return Number(`0x${[red, green, blue].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`);
};

const fillPolygon = (graphics, color, points) => {
  graphics.fillStyle(color, 1).beginPath().moveTo(points[0].x, points[0].y);
  points.slice(1).forEach((point) => graphics.lineTo(point.x, point.y));
  graphics.closePath().fillPath();
};

export function addAreaDie(scene, { x, y, size, color, value, scale = 1 }) {
  const width = size * scale;
  const height = size * scale;
  const centerY = y + height * 0.05;
  const top = { x, y: centerY - height * 0.48 };
  const left = { x: x - width * 0.5, y: centerY - height * 0.2 };
  const center = { x, y: centerY + height * 0.08 };
  const right = { x: x + width * 0.5, y: centerY - height * 0.2 };
  const bottom = { x, y: centerY + height * 0.48 };
  const graphics = scene.add.graphics().lineStyle(1.5 * scale, 0x222244, 1);

  fillPolygon(graphics, color, [top, left, center, right]);
  fillPolygon(graphics, darken(color, 0.78), [left, center, bottom]);
  fillPolygon(graphics, darken(color, 0.62), [center, right, bottom]);
  graphics
    .lineStyle(1.5 * scale, 0x222244, 1)
    .beginPath()
    .moveTo(top.x, top.y)
    .lineTo(left.x, left.y)
    .lineTo(bottom.x, bottom.y)
    .lineTo(right.x, right.y)
    .closePath()
    .strokePath()
    .beginPath()
    .moveTo(left.x, left.y)
    .lineTo(center.x, center.y)
    .lineTo(right.x, right.y)
    .strokePath();

  const label = scene.add
    .text(x, centerY - height * 0.03, String(value), {
      color: '#ffffff',
      fontFamily: 'Anton, Arial, sans-serif',
      fontSize: `${Math.max(11, 16 * scale)}px`,
      fontStyle: 'bold',
      stroke: '#222244',
      strokeThickness: 1.5 * scale,
    })
    .setOrigin(0.5);
  return [graphics, label];
}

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

export function addPlayerIndicator(scene, { x, y, color, territories, stock, active, scale }) {
  const objects = [];
  const badgeSize = 28 * scale;
  const badgeX = x - 20 * scale;
  const badgeY = y - badgeSize / 2;
  const graphics = scene.add.graphics();

  if (active) {
    graphics.lineStyle(3 * scale, 0xff0000, 1).strokeCircle(x - 6 * scale, y, 20 * scale);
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
