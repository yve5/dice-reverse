// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { addAreaDie, darken, fillPolygon } from './area';

const createGraphics = () => ({
  fillStyle: vi.fn().mockReturnThis(),
  lineStyle: vi.fn().mockReturnThis(),
  beginPath: vi.fn().mockReturnThis(),
  moveTo: vi.fn().mockReturnThis(),
  lineTo: vi.fn().mockReturnThis(),
  closePath: vi.fn().mockReturnThis(),
  fillPath: vi.fn().mockReturnThis(),
  strokePath: vi.fn().mockReturnThis(),
});

const createScene = () => {
  const graphics = createGraphics();
  const label = { setOrigin: vi.fn().mockReturnThis() };
  const addGraphics = vi.fn(() => graphics);
  const addText = vi.fn(() => label);

  return {
    scene: { add: { graphics: addGraphics, text: addText } },
    graphics,
    label,
    addGraphics,
    addText,
  };
};

describe('darken', () => {
  it('darkens each RGB channel and retains leading zeroes', () => {
    expect(darken(0x123456, 0.5)).toBe(0x091a2b);
  });

  it('pads colors shorter than six hexadecimal digits before darkening', () => {
    expect(darken(0x0f, 1)).toBe(0x00000f);
  });
});

describe('fillPolygon', () => {
  it('fills a polygon by connecting its points and closing the path', () => {
    const graphics = createGraphics();
    const points = [{ x: 2, y: 3 }, { x: 7, y: 5 }, { x: 4, y: 9 }];

    fillPolygon(graphics, 0xabcdef, points);

    expect(graphics.fillStyle).toHaveBeenCalledWith(0xabcdef, 1);
    expect(graphics.beginPath).toHaveBeenCalledOnce();
    expect(graphics.moveTo).toHaveBeenCalledWith(2, 3);
    expect(graphics.lineTo.mock.calls).toEqual([[7, 5], [4, 9]]);
    expect(graphics.closePath).toHaveBeenCalledOnce();
    expect(graphics.fillPath).toHaveBeenCalledOnce();
  });
});

describe('addAreaDie', () => {
  it('draws the die facets, outlined edges, and centered value label', () => {
    const fixture = createScene();

    const objects = addAreaDie(fixture.scene, {
      x: 100,
      y: 200,
      size: 40,
      color: 0x336699,
      value: 5,
      scale: 0.5,
    });

    expect(fixture.addGraphics).toHaveBeenCalledOnce();
    expect(fixture.graphics.fillStyle.mock.calls).toEqual([
      [0x336699, 1],
      [0x274f77, 1],
      [0x1f3f5e, 1],
    ]);
    expect(fixture.graphics.fillPath).toHaveBeenCalledTimes(3);
    expect(fixture.graphics.strokePath).toHaveBeenCalledTimes(2);
    expect(fixture.graphics.moveTo).toHaveBeenNthCalledWith(1, 100, 191.4);
    expect(fixture.graphics.lineTo).toHaveBeenCalledTimes(12);
    expect(fixture.addText).toHaveBeenCalledWith(100, 200.4, '5', {
      color: '#ffffff',
      fontFamily: 'Anton, Arial, sans-serif',
      fontSize: '11px',
      fontStyle: 'bold',
      stroke: '#222244',
      strokeThickness: 0.75,
    });
    expect(fixture.label.setOrigin).toHaveBeenCalledWith(0.5);
    expect(objects).toEqual([fixture.graphics, fixture.label]);
  });

  it('uses the default scale and enlarges the label when the scaled font exceeds its minimum', () => {
    const fixture = createScene();

    addAreaDie(fixture.scene, { x: 0, y: 0, size: 20, color: 0xff0000, value: 12, scale: 2 });

    expect(fixture.graphics.lineStyle).toHaveBeenCalledWith(3, 0x222244, 1);
    expect(fixture.addText).toHaveBeenCalledWith(0, 0.8, '12', expect.objectContaining({
      fontSize: '32px',
      strokeThickness: 3,
    }));

    const defaultScaleFixture = createScene();
    addAreaDie(defaultScaleFixture.scene, { x: 10, y: 20, size: 10, color: 0x0000ff, value: 1 });
    expect(defaultScaleFixture.graphics.lineStyle).toHaveBeenCalledWith(1.5, 0x222244, 1);
    expect(defaultScaleFixture.addText).toHaveBeenCalledWith(
      10,
      20.2,
      '1',
      expect.objectContaining({ fontSize: '16px' })
    );
  });
});
