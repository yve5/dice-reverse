// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { addPhaserButton } from './button';

const createScene = ({ width = 840, height = 840 } = {}) => {
  const background = {
    setStrokeStyle: vi.fn().mockReturnThis(),
    setInteractive: vi.fn().mockReturnThis(),
    on: vi.fn(),
    setFillStyle: vi.fn(),
  };
  const text = { setOrigin: vi.fn().mockReturnThis() };
  const rectangle = vi.fn(() => background);
  const addText = vi.fn(() => text);

  return {
    scene: {
      scale: { width, height },
      add: { rectangle, text: addText },
    },
    background,
    text,
    rectangle,
    addText,
  };
};

describe('addPhaserButton', () => {
  it('creates a button and label scaled to fit the scene', () => {
    const fixture = createScene({ width: 420, height: 840 });
    const onClick = vi.fn();

    const result = addPhaserButton(fixture.scene, 'Play', 100, 200, onClick);

    expect(fixture.rectangle).toHaveBeenCalledWith(100, 200, 70, 27, 0xe7e7e7);
    expect(fixture.background.setStrokeStyle).toHaveBeenCalledWith(1, 0x222244);
    expect(fixture.background.setInteractive).toHaveBeenCalledWith({ useHandCursor: true });
    expect(fixture.addText).toHaveBeenCalledWith(100, 200, 'Play', {
      color: '#111111',
      fontFamily: 'Anton, Arial, sans-serif',
      fontSize: '10px',
      fontStyle: 'bold',
    });
    expect(fixture.text.setOrigin).toHaveBeenCalledWith(0.5);
    expect(result).toEqual([fixture.background, fixture.text]);
  });

  it('uses the smallest scale dimension when the scene is taller than it is wide', () => {
    const fixture = createScene({ width: 840, height: 420 });

    addPhaserButton(fixture.scene, 'Play', 10, 20, vi.fn());

    expect(fixture.rectangle).toHaveBeenCalledWith(10, 20, 70, 27, 0xe7e7e7);
    expect(fixture.addText).toHaveBeenCalledWith(
      10,
      20,
      'Play',
      expect.objectContaining({ fontSize: '10px' })
    );
  });

  it('changes the background on pointer over, out, and down', () => {
    const fixture = createScene();
    addPhaserButton(fixture.scene, 'Play', 0, 0, vi.fn());
    const handlers = Object.fromEntries(fixture.background.on.mock.calls);

    handlers.pointerover();
    handlers.pointerout();
    handlers.pointerdown();

    expect(fixture.background.setFillStyle.mock.calls).toEqual([
      [0xffffff],
      [0xe7e7e7],
      [0xcfcfcf],
    ]);
  });

  it('resets the background and invokes the callback for a short pointer release', () => {
    const fixture = createScene();
    const onClick = vi.fn();
    addPhaserButton(fixture.scene, 'Play', 0, 0, onClick);
    const handlers = Object.fromEntries(fixture.background.on.mock.calls);

    handlers.pointerup({ getDistance: () => 11 });

    expect(fixture.background.setFillStyle).toHaveBeenCalledWith(0xffffff);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('does not invoke the callback when the pointer release reaches the distance threshold', () => {
    const fixture = createScene();
    const onClick = vi.fn();
    addPhaserButton(fixture.scene, 'Play', 0, 0, onClick);
    const handlers = Object.fromEntries(fixture.background.on.mock.calls);

    handlers.pointerup({ getDistance: () => 12 });

    expect(fixture.background.setFillStyle).toHaveBeenCalledWith(0xffffff);
    expect(onClick).not.toHaveBeenCalled();
  });
});
