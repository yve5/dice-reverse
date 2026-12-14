// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { addPlayerIndicator } from './indicator';

const createScene = () => {
  const graphics = {
    lineStyle: vi.fn().mockReturnThis(),
    strokeCircle: vi.fn().mockReturnThis(),
    fillStyle: vi.fn().mockReturnThis(),
    fillRoundedRect: vi.fn().mockReturnThis(),
    strokeRoundedRect: vi.fn().mockReturnThis(),
  };
  const addGraphics = vi.fn(() => graphics);
  const label = { setOrigin: vi.fn().mockReturnThis() };
  const stockLabel = { setOrigin: vi.fn().mockReturnThis() };
  const addText = vi.fn()
    .mockReturnValueOnce(label)
    .mockReturnValueOnce(stockLabel);

  return {
    scene: { add: { graphics: addGraphics, text: addText } },
    graphics,
    addGraphics,
    addText,
    label,
    stockLabel,
  };
};

const player = (overrides = {}) => ({
  x: 100,
  y: 80,
  color: 0x336699,
  territories: 3,
  stock: 2,
  active: false,
  scale: 0.5,
  ...overrides,
});

describe('addPlayerIndicator', () => {
  it('draws an inactive player badge, territory count, and reinforcement stock', () => {
    const fixture = createScene();

    const objects = addPlayerIndicator(fixture.scene, player());

    expect(fixture.addGraphics).toHaveBeenCalledOnce();
    expect(fixture.graphics.strokeCircle).not.toHaveBeenCalled();
    expect(fixture.graphics.fillStyle).toHaveBeenCalledWith(0x336699, 1);
    expect(fixture.graphics.lineStyle).toHaveBeenCalledWith(1, 0x222244, 1);
    expect(fixture.graphics.fillRoundedRect).toHaveBeenCalledWith(90, 73, 14, 14, 2);
    expect(fixture.graphics.strokeRoundedRect).toHaveBeenCalledWith(90, 73, 14, 14, 2);
    expect(fixture.addText).toHaveBeenNthCalledWith(1, 106, 77.5, '3', {
      color: '#000000',
      fontFamily: 'Anton, Arial, sans-serif',
      fontSize: '11px',
      fontStyle: 'bold',
    });
    expect(fixture.label.setOrigin).toHaveBeenCalledWith(0, 0.5);
    expect(fixture.addText).toHaveBeenNthCalledWith(2, 106, 89, '2', {
      color: '#000000',
      fontFamily: 'Anton, Arial, sans-serif',
      fontSize: '7px',
    });
    expect(fixture.stockLabel.setOrigin).toHaveBeenCalledWith(0, 0.5);
    expect(objects).toEqual([fixture.graphics, fixture.label, fixture.stockLabel]);
  });

  it('draws the active player ring and omits the stock label when stock is zero', () => {
    const fixture = createScene();

    const objects = addPlayerIndicator(
      fixture.scene,
      player({ active: true, stock: 0, scale: 1 })
    );

    expect(fixture.graphics.lineStyle).toHaveBeenNthCalledWith(1, 3, 0xff0000, 1);
    expect(fixture.graphics.strokeCircle).toHaveBeenCalledWith(94, 80, 20);
    expect(fixture.graphics.lineStyle).toHaveBeenNthCalledWith(2, 2, 0x222244, 1);
    expect(fixture.addText).toHaveBeenCalledOnce();
    expect(objects).toEqual([fixture.graphics, fixture.label]);
  });
});
