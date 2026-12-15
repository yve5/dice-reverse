// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BoardScene } from './Board';
import { Game } from '../components/Game';
import { SOUND_MANIFEST } from '../resources/sound';

vi.mock('phaser', () => ({
  default: {
    Scene: class Scene {
      constructor(key) {
        this.sceneKey = key;
      }
    },
  },
}));

const makeObject = () => ({ destroy: vi.fn() });

const makeScene = () => {
  const scene = new BoardScene();
  scene.scale = { width: 840, height: 840 };
  scene.add = {
    graphics: vi.fn(() => makeGraphics()),
    rectangle: vi.fn(() => makeDisplayObject()),
    text: vi.fn(() => makeDisplayObject()),
  };
  scene.cameras = { main: { setBackgroundColor: vi.fn() } };
  scene.input = { on: vi.fn() };
  scene.load = { audio: vi.fn() };
  scene.sound = { play: vi.fn() };
  scene.time = {
    delayedCall: vi.fn((delay, callback) => ({
      delay,
      callback,
      remove: vi.fn(),
    })),
  };
  scene.tweens = { killAll: vi.fn(), add: vi.fn() };
  scene.started = true;
  scene.gameState = new Game();
  return scene;
};

const makeDisplayObject = () => ({
  setOrigin: vi.fn().mockReturnThis(),
  setStrokeStyle: vi.fn().mockReturnThis(),
  setInteractive: vi.fn().mockReturnThis(),
  setFillStyle: vi.fn().mockReturnThis(),
  setAlpha: vi.fn().mockReturnThis(),
  destroy: vi.fn(),
  on: vi.fn(),
});

const makeGraphics = () => ({
  fillStyle: vi.fn().mockReturnThis(),
  lineStyle: vi.fn().mockReturnThis(),
  beginPath: vi.fn().mockReturnThis(),
  moveTo: vi.fn().mockReturnThis(),
  lineTo: vi.fn().mockReturnThis(),
  closePath: vi.fn().mockReturnThis(),
  fillPath: vi.fn().mockReturnThis(),
  strokePath: vi.fn().mockReturnThis(),
  fillRoundedRect: vi.fn().mockReturnThis(),
  strokeRoundedRect: vi.fn().mockReturnThis(),
  destroy: vi.fn(),
});

const makeArea = (overrides = {}) => ({
  size: 1,
  arm: 0,
  dice: 2,
  cpos: 0,
  line_cel: [0, 0],
  line_dir: [0, 0],
  ...overrides,
});

const makeTimer = () => ({ remove: vi.fn() });

beforeEach(() => {
  vi.restoreAllMocks();
  vi.stubGlobal('window', { location: { href: '' } });
});

describe('BoardScene setup and shared helpers', () => {
  it('initializes its scene state, loads sounds, and registers pointer input', () => {
    const scene = new BoardScene();
    expect(scene.sceneKey).toBe('BoardScene');
    expect(scene.boardObjects).toEqual([]);
    expect(scene.uiObjects).toEqual([]);
    expect(scene.soundsEnabled).toBe(false);
    expect(scene.turnPhase).toBe('title');

    scene.load = { audio: vi.fn() };
    scene.preload();
    expect(scene.soundsEnabled).toBe(true);
    expect(scene.load.audio.mock.calls).toEqual(
      SOUND_MANIFEST.map(({ id, src }) => [id, src])
    );

    scene.cameras = { main: { setBackgroundColor: vi.fn() } };
    scene.input = { on: vi.fn() };
    scene.showTitle = vi.fn();
    scene.create();
    expect(scene.cameras.main.setBackgroundColor).toHaveBeenCalledWith(
      '#ffffff'
    );
    expect(scene.input.on).toHaveBeenCalledWith(
      'pointerdown',
      scene.handleBoardPointerDown,
      scene
    );
    expect(scene.showTitle).toHaveBeenCalledOnce();
    expect(scene.gameState).toBeInstanceOf(Game);
  });

  it('clears timers only when present and runs scheduled callbacks after clearing old timers', () => {
    const scene = makeScene();
    scene.clearTurnTimer();
    const oldTimer = makeTimer();
    scene.turnTimer = oldTimer;
    scene.clearTurnTimer();
    expect(oldTimer.remove).toHaveBeenCalledOnce();
    expect(scene.turnTimer).toBeNull();

    const oldHistoryTimer = makeTimer();
    scene.historyTimer = oldHistoryTimer;
    scene.stopHistoryPlayback();
    scene.stopHistoryPlayback();
    expect(oldHistoryTimer.remove).toHaveBeenCalledOnce();
    expect(scene.historyTimer).toBeNull();

    const callback = vi.fn();
    const previousTimer = makeTimer();
    scene.turnTimer = previousTimer;
    const timer = { callback: null, remove: vi.fn() };
    scene.time.delayedCall = vi.fn((delay, fn) => {
      timer.delay = delay;
      timer.callback = fn;
      return timer;
    });
    scene.scheduleTurn(83, callback);
    expect(previousTimer.remove).toHaveBeenCalledOnce();
    expect(timer.delay).toBe(83);
    timer.callback();
    expect(scene.turnTimer).toBeNull();
    expect(callback).toHaveBeenCalledOnce();
  });

  it('clears tracked objects and returns objects added through either helper', () => {
    const boardObject = makeObject();
    const uiObject = makeObject();
    const scene = makeScene();
    expect(scene.addBoardObject(boardObject)).toBe(boardObject);
    expect(scene.addUiObject(uiObject)).toBe(uiObject);
    BoardScene.clearObjects(scene.boardObjects);
    BoardScene.clearObjects(scene.uiObjects);
    expect(boardObject.destroy).toHaveBeenCalledOnce();
    expect(uiObject.destroy).toHaveBeenCalledOnce();
    expect(scene.boardObjects).toEqual([]);
    expect(scene.uiObjects).toEqual([]);
  });

  it('plays sounds only after the sound context has been enabled', () => {
    const scene = makeScene();
    scene.playGameSound('click');
    expect(scene.sound.play).not.toHaveBeenCalled();
    scene.soundsEnabled = true;
    scene.playGameSound('click');
    expect(scene.sound.play).toHaveBeenCalledWith('click', { volume: 0.5 });
  });

  it('plays the button sound and invokes the button action after a short click', () => {
    const scene = makeScene();
    const onClick = vi.fn();
    scene.soundsEnabled = true;

    scene.addButton('TEST', 10, 20, onClick);
    const buttonBackground = scene.uiObjects[0];
    const pointerUp = Object.fromEntries(
      buttonBackground.on.mock.calls
    ).pointerup;
    pointerUp({ getDistance: () => 4 });

    expect(scene.sound.play).toHaveBeenCalledWith('button', { volume: 0.5 });
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('BoardScene title and turn flow', () => {
  it('draws the title selector and responds to player count and button clicks', () => {
    const scene = makeScene();
    const added = [];
    scene.add.rectangle = vi.fn(() => {
      const object = makeDisplayObject();
      added.push(object);
      return object;
    });
    scene.add.text = vi.fn(() => makeDisplayObject());
    scene.addButton = vi.fn((label, x, y, onClick) => {
      scene.lastButton = { label, onClick };
    });
    scene.showTitle();
    expect(scene.turnPhase).toBe('title');
    expect(scene.started).toBe(false);
    expect(scene.gameState).toBeDefined();
    expect(scene.add.rectangle).toHaveBeenCalledTimes(7);
    const calls = added.map((background) =>
      Object.fromEntries(background.on.mock.calls)
    );
    calls[0].pointerover();
    expect(added[0].setFillStyle).toHaveBeenCalledWith(0xffffff);
    calls[0].pointerout();
    expect(added[0].setFillStyle).toHaveBeenCalledWith(0xe7e7e7);
    calls[0].pointerup({ getDistance: () => 11 });
    expect(scene.gameState.pmax).toBe(2);

    scene.addButton.mock.calls[1][3]();
    expect(window.location.href).toBe('https://www.gamedesign.jp/');
    scene.addButton.mock.calls[0][3]();
    expect(scene.turnPhase).toBe('preview');
  });

  it('keeps the selected player style and ignores a long selector click', () => {
    const scene = makeScene();
    scene.gameState.pmax = 4;
    scene.add.rectangle = vi.fn(() => makeDisplayObject());
    scene.add.text = vi.fn(() => makeDisplayObject());
    scene.addButton = vi.fn();
    scene.addUiText = vi.fn();
    scene.showTitle();
    const rectangles = scene.add.rectangle.mock.results.map(
      ({ value }) => value
    );
    const handlers = rectangles.map((item) =>
      Object.fromEntries(item.on.mock.calls)
    );
    handlers[2].pointerover();
    expect(rectangles[2].setFillStyle).not.toHaveBeenCalled();
    handlers[2].pointerout();
    expect(rectangles[2].setFillStyle).toHaveBeenCalledWith(0x222244);
    handlers[0].pointerup({ getDistance: () => 12 });
    expect(scene.gameState.pmax).toBe(4);
  });

  it('shows a preview and allows a new preview or a game start', () => {
    const scene = makeScene();
    scene.gameState.pmax = 3;
    scene.addButton = vi.fn((label, x, y, onClick) =>
      scene.callbacks.push(onClick)
    );
    scene.callbacks = [];
    scene.drawGameState = vi.fn();
    scene.showPreview();
    expect(scene.turnPhase).toBe('preview');
    expect(scene.gameState.pmax).toBe(3);
    expect(scene.drawGameState).toHaveBeenCalledOnce();
    scene.callbacks[1]();
    expect(scene.turnPhase).toBe('preview');
    scene.callbacks = [];
    scene.addButton.mockImplementation((label, x, y, onClick) =>
      scene.callbacks.push(onClick)
    );
    scene.showPreview();
    scene.gameState.startGame = vi.fn();
    scene.startPlayerTurn = vi.fn();
    scene.callbacks[0]();
    expect(scene.gameState.startGame).toHaveBeenCalledOnce();
    expect(scene.started).toBe(true);
    expect(scene.startPlayerTurn).toHaveBeenCalledOnce();
  });

  it('ignores endTurn outside a human turn and sends a human turn to supply', () => {
    const scene = makeScene();
    scene.startSupply = vi.fn();
    scene.turnPhase = 'computer';
    scene.endTurn();
    expect(scene.startSupply).not.toHaveBeenCalled();
    scene.turnPhase = 'human';
    scene.endTurn();
    expect(scene.startSupply).toHaveBeenCalledOnce();
  });

  it('starts human and computer turns, handling no attack and animated attack paths', () => {
    const scene = makeScene();
    scene.drawGameState = vi.fn();
    scene.addUiText = vi.fn();
    scene.addButton = vi.fn();
    scene.gameState.getCurrentPlayer = vi.fn(() => scene.gameState.user);
    scene.startPlayerTurn();
    expect(scene.turnPhase).toBe('human');
    scene.startHumanTurn();
    expect(scene.turnPhase).toBe('human');
    expect(scene.sound.play).not.toHaveBeenCalled();
    scene.soundsEnabled = true;
    scene.startHumanTurn();
    expect(scene.sound.play).toHaveBeenCalledWith('myturn', { volume: 0.5 });
    let endTurnAction;
    scene.addButton = vi.fn((label, x, y, callback) => {
      endTurnAction = callback;
    });
    scene.endTurn = vi.fn();
    scene.startHumanTurn();
    endTurnAction();
    expect(scene.endTurn).toHaveBeenCalledOnce();

    scene.started = false;
    scene.startPlayerTurn();
    expect(scene.turnPhase).toBe('human');
    scene.started = true;
    scene.gameState.getCurrentPlayer.mockReturnValue(1);
    scene.gameState.chooseComputerAttack = vi.fn(() => 0);
    scene.startSupply = vi.fn();
    scene.startPlayerTurn();
    expect(scene.turnPhase).toBe('computer');
    expect(scene.startSupply).toHaveBeenCalledOnce();

    scene.gameState.chooseComputerAttack.mockReturnValue(1);
    scene.gameState.area_from = 2;
    scene.gameState.area_to = 3;
    scene.scheduleTurn = vi.fn((delay, callback) => {
      scene.pending = callback;
    });
    scene.startPlayerTurn();
    expect(scene.highlightedAreas).toEqual([2]);
    scene.pending();
    expect(scene.highlightedAreas).toEqual([2, 3]);
    scene.pending();
    expect(scene.turnPhase).toBe('battle');
  });

  it('places supply dice until the turn is over and advances to the next player', () => {
    const scene = makeScene();
    scene.drawGameState = vi.fn();
    scene.addUiText = vi.fn();
    scene.gameState.startReinforcement = vi.fn();
    scene.scheduleTurn = vi.fn((delay, callback) => {
      scene.pending = callback;
    });
    scene.startSupply();
    expect(scene.turnPhase).toBe('supply');
    expect(scene.gameState.startReinforcement).toHaveBeenCalledOnce();
    scene.started = false;
    scene.gameState.placeReinforcement = vi.fn();
    scene.placeSupplyDie();
    expect(scene.gameState.placeReinforcement).not.toHaveBeenCalled();
    scene.started = true;
    scene.gameState.placeReinforcement = vi.fn(() => 4);
    scene.pending();
    expect(scene.drawGameState).toHaveBeenCalled();
    expect(scene.pending).toBeTypeOf('function');
    scene.gameState.placeReinforcement.mockReturnValue(-1);
    scene.gameState.nextPlayer = vi.fn();
    scene.startPlayerTurn = vi.fn();
    scene.pending();
    expect(scene.gameState.nextPlayer).toHaveBeenCalledOnce();
    expect(scene.startPlayerTurn).toHaveBeenCalledOnce();
    scene.turnPhase = 'human';
    scene.placeSupplyDie();
    expect(scene.gameState.placeReinforcement).toHaveBeenCalledTimes(2);
  });
});

describe('BoardScene pointer input and battle presentation', () => {
  it('selects an attack source, toggles it off, ignores invalid targets, and starts valid battles', () => {
    const scene = makeScene();
    scene.turnPhase = 'human';
    scene.areaHitPolygons = [
      [
        { x: 10, y: 10 },
        { x: 20, y: 10 },
        { x: 20, y: 20 },
        { x: 10, y: 20 },
      ],
      [
        { x: 0, y: 0 },
        { x: 5, y: 0 },
        { x: 5, y: 5 },
        { x: 0, y: 5 },
      ],
    ];
    scene.gameState.getCurrentPlayer = vi.fn(() => 0);
    scene.gameState.selectAttackFrom = vi.fn(() => true);
    scene.gameState.select_attack_target = vi.fn(() => false);
    scene.drawGameState = vi.fn();
    scene.handleBoardPointerDown({ x: 50, y: 50 });
    expect(scene.selectedArea).toBe(-1);

    scene.areaHitPolygons = [
      null,
      [
        { x: 0, y: 0 },
        { x: 5, y: 0 },
        { x: 5, y: 5 },
        { x: 0, y: 5 },
      ],
    ];
    scene.gameState.selectAttackFrom.mockReturnValue(false);
    scene.handleBoardPointerDown({ x: 1, y: 1 });
    expect(scene.selectedArea).toBe(-1);

    scene.gameState.selectAttackFrom.mockReturnValue(true);
    scene.handleBoardPointerDown({ x: 1, y: 1 });
    expect(scene.selectedArea).toBe(1);
    scene.handleBoardPointerDown({ x: 1, y: 1 });
    expect(scene.selectedArea).toBe(-1);

    scene.selectedArea = 0;
    scene.handleBoardPointerDown({ x: 1, y: 1 });
    expect(scene.gameState.select_attack_target).toHaveBeenCalledWith(1, 0);
    scene.gameState.select_attack_target.mockReturnValue(true);
    scene.startBattle = vi.fn();
    scene.handleBoardPointerDown({ x: 1, y: 1 });
    expect(scene.startBattle).toHaveBeenCalledOnce();
    scene.turnPhase = 'history';
    scene.handleBoardPointerDown({ x: 1, y: 1 });
    expect(scene.startBattle).toHaveBeenCalledOnce();
  });

  it('prepares a battle, displays both roll states, and resolves its delayed result', () => {
    const scene = makeScene();
    scene.gameState.battle = [
      {
        arm: 0,
        dmax: 1,
        usedice: [0, 1, 2, 3, 4, 5, 6, 7],
        deme: Array(8).fill(0),
        sum: 3,
      },
      {
        arm: 1,
        dmax: 8,
        usedice: Array(8).fill(0),
        deme: Array(8).fill(0),
        sum: 4,
      },
    ];
    scene.drawGameState = vi.fn();
    scene.resolveBattle = vi.fn();
    scene.scheduleTurn = vi.fn((delay, callback) => {
      scene.pending = callback;
    });
    scene.gameState.prepareBattle = vi.fn();
    scene.showBattleRoll(false);
    expect(scene.add.rectangle).toHaveBeenCalled();
    expect(scene.turnPhase).toBe('title');
    scene.startBattle();
    expect(scene.turnPhase).toBe('battle');
    expect(scene.gameState.prepareBattle).toHaveBeenCalledOnce();
    expect(scene.scheduleTurn).toHaveBeenCalledWith(850, expect.any(Function));
    scene.pending();
    expect(scene.scheduleTurn).toHaveBeenLastCalledWith(
      650,
      expect.any(Function)
    );
    scene.pending();
    expect(scene.resolveBattle).toHaveBeenCalledOnce();
  });

  it('shows final and rolling dice, skipping dice already used beyond the maximum', () => {
    const scene = makeScene();
    scene.gameState.battle = [
      {
        arm: 50,
        dmax: 2,
        usedice: [0, 1, 2, 3, 4, 5, 6, 7],
        deme: [0, 1, 2, 3, 4, 5, 0, 1],
        sum: 8,
      },
      {
        arm: 0,
        dmax: 0,
        usedice: Array(8).fill(0),
        deme: Array(8).fill(0),
        sum: 0,
      },
    ];
    scene.showBattleRoll(true);
    expect(scene.uiObjects.length).toBeGreaterThan(0);
    expect(scene.add.text).toHaveBeenCalledWith(
      260,
      480,
      'TOTAL 8',
      expect.any(Object)
    );
    expect(scene.add.text).toHaveBeenCalledWith(
      580,
      480,
      'TOTAL 0',
      expect.any(Object)
    );
    scene.showBattleRoll(false);
    expect(scene.add.text).toHaveBeenCalledWith(
      260,
      480,
      'ROLLING…',
      expect.any(Object)
    );
  });

  it('routes battle outcomes to game over, victory, or the next player turn', () => {
    const scene = makeScene();
    scene.drawGameState = vi.fn();
    scene.startPlayerTurn = vi.fn();
    scene.showEndScreen = vi.fn();
    scene.gameState.resolveBattle = vi.fn(() => ({
      defeat: 1,
      humanEliminated: true,
      activePlayers: 1,
    }));
    scene.resolveBattle();
    expect(scene.playGameSound).toBeDefined();
    expect(scene.showEndScreen).toHaveBeenCalledWith('gameover');
    scene.gameState.resolveBattle.mockReturnValue({
      defeat: 0,
      humanEliminated: false,
      activePlayers: 1,
    });
    scene.resolveBattle();
    expect(scene.showEndScreen).toHaveBeenLastCalledWith('win');
    scene.gameState.resolveBattle.mockReturnValue({
      defeat: 0,
      humanEliminated: false,
      activePlayers: 2,
    });
    scene.resolveBattle();
    expect(scene.startPlayerTurn).toHaveBeenCalledOnce();
  });
});

describe('BoardScene end screens and history', () => {
  it('animates game over and offers title and history actions', () => {
    const scene = makeScene();
    const buttons = [];
    scene.addButton = vi.fn((...args) => buttons.push(args));
    scene.showEndScreen('gameover');
    const panel = scene.add.rectangle.mock.results.at(-1).value;
    const message = scene.add.text.mock.results.at(-1).value;
    expect(scene.turnPhase).toBe('gameover');
    expect(scene.tweens.add).toHaveBeenCalledWith(
      expect.objectContaining({ targets: panel })
    );
    scene.tweens.add.mock.calls[0][0].onComplete();
    scene.tweens.add.mock.calls[1][0].onComplete();
    expect(buttons.map(([label]) => label)).toEqual(['TITLE', 'HISTORY']);
    scene.showTitle = vi.fn();
    scene.showHistory = vi.fn();
    buttons[0][3]();
    buttons[1][3]();
    expect(scene.showTitle).toHaveBeenCalledOnce();
    expect(scene.showHistory).toHaveBeenCalledOnce();
    expect(message.setAlpha).toHaveBeenCalled();
  });

  it('animates a win and schedules the clear sound and history button', () => {
    const scene = makeScene();
    scene.addButton = vi.fn((label, x, y, callback) => {
      scene.historyButton = callback;
    });
    scene.showEndScreen('win');
    expect(scene.turnPhase).toBe('win');
    scene.tweens.add.mock.calls[0][0].onComplete();
    expect(scene.time.delayedCall).toHaveBeenCalledWith(
      333,
      expect.any(Function)
    );
    expect(scene.time.delayedCall).toHaveBeenCalledWith(
      1333,
      expect.any(Function)
    );
    scene.time.delayedCall.mock.calls[0][1]();
    expect(scene.sound.play).not.toHaveBeenCalled();
    scene.soundsEnabled = true;
    scene.time.delayedCall.mock.calls[0][1]();
    expect(scene.sound.play).toHaveBeenCalledWith('clear', { volume: 0.5 });
    scene.time.delayedCall.mock.calls[1][1]();
    expect(scene.addButton).toHaveBeenCalledWith(
      'HISTORY',
      expect.any(Number),
      expect.any(Number),
      expect.any(Function)
    );
    scene.showHistory = vi.fn();
    scene.historyButton();
    expect(scene.showHistory).toHaveBeenCalledOnce();
  });

  it('restores and replays history entries with the correct delays and sounds', () => {
    const scene = makeScene();
    scene.gameState.restoreHistoryStart = vi.fn();
    scene.gameState.his_c = 3;
    scene.gameState.his = [
      { from: 1, to: 0 },
      { from: 2, to: 3 },
      { from: 4, to: 5 },
    ];
    scene.gameState.replayReinforcement = vi.fn();
    scene.gameState.replayAttack = vi
      .fn()
      .mockReturnValueOnce({ success: false })
      .mockReturnValueOnce({ success: true });
    scene.soundsEnabled = true;
    scene.drawGameState = vi.fn();
    scene.addButton = vi.fn();
    scene.showHistory();
    expect(scene.historyMode).toBe(true);
    expect(scene.gameState.restoreHistoryStart).toHaveBeenCalledOnce();
    expect(scene.gameState.replayReinforcement).toHaveBeenCalledWith(0);
    expect(scene.historyTimer.delay).toBe(16);
    scene.historyTimer.callback();
    expect(scene.gameState.replayAttack).toHaveBeenCalledWith(1);
    expect(scene.historyTimer.delay).toBe(250);
    scene.historyTimer.callback();
    expect(scene.gameState.replayAttack).toHaveBeenCalledWith(2);
    expect(scene.sound.play).toHaveBeenCalledWith('success', { volume: 0.5 });
    scene.historyTimer.callback();
    expect(scene.historyTimer).toBeNull();
    scene.replayHistoryStep(3);
    expect(scene.historyTimer).toBeNull();
  });

  it('opens the title or top page from history controls', () => {
    const scene = makeScene();
    scene.gameState.his_c = 0;
    scene.gameState.restoreHistoryStart = vi.fn();
    scene.drawGameState = vi.fn();
    const callbacks = [];
    scene.addButton = vi.fn((label, x, y, callback) =>
      callbacks.push(callback)
    );
    scene.showHistory();
    callbacks[0]();
    expect(scene.turnPhase).toBe('title');
    scene.showHistory();
    callbacks[1]();
    expect(window.location.href).toBe('https://www.gamedesign.jp/');
  });
});

describe('BoardScene rendering', () => {
  it('draws occupied area polygons, skips empty or malformed areas, and highlights selected areas', () => {
    const scene = makeScene();
    const polygonLine = { line_cel: [0, 0, 0], line_dir: [0, 1, 0] };
    const game = {
      adat: [
        makeArea({ size: 0 }),
        makeArea({ arm: 99, ...polygonLine }),
        makeArea({ line_cel: [], line_dir: [] }),
        makeArea(),
        makeArea({ arm: 0, ...polygonLine }),
        makeArea({ arm: 0, ...polygonLine }),
      ],
    };
    scene.highlightedAreas = [4];
    const layout = scene.drawBoard(game);
    const graphics = scene.add.graphics.mock.results[0].value;
    expect(layout.scale).toBe(1);
    expect(scene.areaHitPolygons[0]).toBeUndefined();
    expect(scene.areaHitPolygons[2]).toBeUndefined();
    expect(scene.areaHitPolygons[1]).toHaveLength(4);
    expect(graphics.fillStyle).toHaveBeenCalledWith(0x000000, 1);
    expect(graphics.fillStyle).toHaveBeenCalledWith(0xb37ffe, 1);
    expect(graphics.strokePath).toHaveBeenCalledTimes(3);
  });

  it('draws dice and indicators only for occupied areas and active players', () => {
    const scene = makeScene();
    const game = {
      adat: [makeArea({ size: 0 }), makeArea({ cpos: 0, arm: 99, dice: 4 })],
      jun: [0, 1, 2, 8],
      ban: 1,
      player: [
        { area_tc: 1, stock: 0 },
        { area_tc: 0, stock: 4 },
        { area_tc: 2, stock: 1 },
        { area_tc: 1, stock: 0 },
        { area_tc: 1, stock: 0 },
        { area_tc: 1, stock: 0 },
        { area_tc: 1, stock: 0 },
        { area_tc: 1, stock: 0 },
        { area_tc: 2, stock: 1 },
      ],
    };
    const layout = {
      cellX: [100],
      cellY: [100],
      cellWidth: 20,
      cellHeight: 18,
      scale: 0.5,
    };
    scene.drawAreaDice(game, layout);
    expect(scene.boardObjects.length).toBeGreaterThan(0);
    const before = scene.boardObjects.length;
    scene.drawPlayerIndicators(game, layout);
    expect(scene.boardObjects.length).toBeGreaterThan(before);
    scene.started = false;
    scene.historyMode = false;
    scene.turnPhase = 'human';
    scene.drawBoard = vi.fn(() => layout);
    scene.drawAreaDice = vi.fn();
    scene.drawPlayerIndicators = vi.fn();
    scene.drawGameState();
    expect(scene.drawPlayerIndicators).not.toHaveBeenCalled();
    scene.started = true;
    scene.historyMode = true;
    scene.drawGameState();
    expect(scene.drawPlayerIndicators).not.toHaveBeenCalled();
    scene.historyMode = false;
    scene.turnPhase = 'battle';
    scene.drawGameState();
    expect(scene.drawPlayerIndicators).not.toHaveBeenCalled();
    scene.turnPhase = 'human';
    scene.drawGameState();
    expect(scene.drawPlayerIndicators).toHaveBeenCalledOnce();
  });
});
