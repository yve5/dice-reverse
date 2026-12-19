// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { Game } from './Game';

const makeBattleFixture = (thirdTerritory = false) => {
  const game = new Game();
  game.pmax = 2;
  game.jun = [0, 1];

  game.player = Array.from({ length: 8 }, () => ({
    area_c: 0,
    area_tc: 0,
    dice_c: 0,
    dice_jun: 0,
    stock: 0,
  }));

  [[1, 0, 4], [2, 1, 2], ...(thirdTerritory ? [[3, 1, 1]] : [])].forEach(
    ([index, arm, dice]) => {
      game.adat[index].size = 1;
      game.adat[index].arm = arm;
      game.adat[index].dice = dice;
      game.historyArm[index] = arm;
      game.historyDice[index] = dice;
    }
  );

  game.adat[1].join[2] = 1;
  game.adat[2].join[1] = 1;
  if (thirdTerritory) {
    game.adat[2].join[3] = 1;
    game.adat[3].join[2] = 1;
  }
  game.player[0].area_tc = 1;
  game.player[1].area_tc = thirdTerritory ? 2 : 1;
  return game;
};

describe('shared game behavior used by CreateJS and Phaser', () => {
  it('initializes the board topology, player order, history, and combat dice', () => {
    const game = new Game();

    expect(game.cellMax).toBe(28 * 32);
    expect(game.join).toHaveLength(game.cellMax);
    expect(game.join[0].dir).toHaveLength(6);
    expect(game.adat).toHaveLength(32);
    expect(game.jun).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(game.battle[0].usedice).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(game.historyIndex).toBe(0);
  });

  it('starts a new map with the selected player count and a valid first turn', () => {
    let seed = 17;
    const random = vi.spyOn(Math, 'random').mockImplementation(() => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    });
    const game = new Game();
    try {
      game.setPlayerCount(2);
      game.makeMap();
      game.startGame();

      const occupied = game.adat.filter((area) => area.size > 0);
      expect(occupied.length).toBeGreaterThan(1);
      expect(new Set(occupied.map((area) => area.arm))).toEqual(
        new Set([0, 1])
      );
      expect([0, 1]).toContain(game.getCurrentPlayer());
      expect(game.historyIndex).toBe(0);
    } finally {
      random.mockRestore();
    }
  });

  it('keeps attack selection, victory state, and successful history replay aligned', () => {
    const game = makeBattleFixture();
    game.selectAttackFrom(1, 0);
    expect(game.selectAttackTarget(2, 0)).toBe(true);
    game.battle[0].sum = 18;
    game.battle[1].sum = 7;

    const outcome = game.resolveBattle();
    expect(outcome).toEqual({
      defeat: 1,
      humanEliminated: false,
      activePlayers: 1,
    });
    expect(game.adat[1].dice).toBe(1);
    expect(game.adat[2]).toMatchObject({ arm: 0, dice: 3 });

    game.restoreHistoryStart();
    const replay = game.replayAttack(0);
    expect(replay).toEqual({ from: 1, to: 2, success: true });
    expect(game.adat[1].dice).toBe(1);
    expect(game.adat[2]).toMatchObject({ arm: 0, dice: 3 });
  });

  it('keeps failed attacks, elimination state, and failed replay aligned', () => {
    const game = makeBattleFixture(true);
    game.selectAttackFrom(1, 0);
    expect(game.selectAttackTarget(2, 0)).toBe(true);
    game.battle[0].sum = 4;
    game.battle[1].sum = 20;

    const outcome = game.resolveBattle();
    expect(game.player[0].area_tc).toBe(1);
    expect(game.player[1].area_tc).toBe(2);
    expect(outcome).toEqual({
      defeat: 0,
      humanEliminated: false,
      activePlayers: 2,
    });
    expect(game.adat[1].dice).toBe(1);
    expect(game.adat[2]).toMatchObject({ arm: 1, dice: 2 });

    game.restoreHistoryStart();
    const replay = game.replayAttack(0);
    expect(replay).toEqual({ from: 1, to: 2, success: false });
    expect(game.adat[1].dice).toBe(1);
    expect(game.adat[2]).toMatchObject({ arm: 1, dice: 2 });
  });

  it('reports human elimination when the last territory is conquered', () => {
    const game = makeBattleFixture();
    game.adat[2].dice = 4;
    game.selectAttackFrom(2, 1);
    expect(game.selectAttackTarget(1, 1)).toBe(true);
    game.battle[0].sum = 20;
    game.battle[1].sum = 3;

    const outcome = game.resolveBattle();
    expect(outcome).toEqual({
      defeat: 1,
      humanEliminated: true,
      activePlayers: 1,
    });
  });

  it('applies each reinforcement once, records it, and advances to the next active player', () => {
    const game = makeBattleFixture();
    game.player[1].area_tc = 1;
    game.startReinforcement();
    expect(game.player[0].stock).toBe(1);
    expect(game.placeReinforcement()).toBe(1);
    expect(game.adat[1].dice).toBe(5);
    expect(game.player[0].stock).toBe(0);
    expect(game.history[0]).toMatchObject({ from: 1, to: 0 });
    expect(game.placeReinforcement()).toBe(-1);
    game.restoreHistoryStart();
    expect(game.adat[1].dice).toBe(4);
    expect(game.replayReinforcement(0)).toBe(1);
    expect(game.adat[1].dice).toBe(5);
    expect(game.nextPlayer()).toBe(1);
  });

  it('skips eliminated players when advancing and wraps to the first active player', () => {
    const game = makeBattleFixture();
    game.pmax = 3;
    game.jun = [0, 1, 2];
    game.ban = 0;
    game.player[1].area_tc = 0;
    game.player[2].area_tc = 1;

    expect(game.nextPlayer()).toBe(2);
    expect(game.ban).toBe(2);
    game.player[0].area_tc = 1;
    expect(game.nextPlayer()).toBe(0);
    expect(game.ban).toBe(0);
  });

  it('caps reinforcement stock and refuses placement when the player has no eligible territory', () => {
    const game = makeBattleFixture();
    game.player[0].stock = game.stockMax;
    expect(game.startReinforcement()).toBe(game.stockMax);

    game.player[0].stock = 1;
    game.adat[1].dice = 8;
    expect(game.placeReinforcement()).toBe(-1);
    expect(game.player[0].stock).toBe(1);

    game.adat[1].dice = 4;
    game.player[0].stock = 0;
    expect(game.placeReinforcement()).toBe(-1);
  });

  it('validates attack sources and targets before recording a selection', () => {
    const game = makeBattleFixture();

    expect(game.canAttackFrom(-1, 0)).toBe(false);
    expect(game.canAttackFrom(game.areaMax, 0)).toBe(false);
    expect(game.canAttackFrom(1, 1)).toBe(false);
    game.adat[1].dice = 1;
    expect(game.canAttackFrom(1, 0)).toBe(false);
    game.adat[1].dice = 4;
    expect(game.selectAttackFrom(1, 0)).toBe(true);
    expect(game.selectAttackFrom(2, 0)).toBe(false);

    expect(game.canAttackTarget(-1, 2, 0)).toBe(false);
    expect(game.canAttackTarget(1, game.areaMax, 0)).toBe(false);
    expect(game.canAttackTarget(1, 1, 0)).toBe(false);
    expect(game.canAttackTarget(1, 2, 1)).toBe(false);
    game.adat[2].join[1] = 0;
    expect(game.selectAttackTarget(2, 0)).toBe(false);
    game.adat[2].join[1] = 1;
    expect(game.selectAttackTarget(2, 0)).toBe(true);
    expect(game.areaTo).toBe(2);
  });

  it('rolls and sums only the attacking and defending dice available to each side', () => {
    const game = makeBattleFixture();
    game.selectAttackFrom(1, 0);
    game.selectAttackTarget(2, 0);
    let randomCall = 0;
    const random = vi.spyOn(Math, 'random').mockImplementation(() => {
      randomCall += 1;
      return randomCall <= 16 ? 0 : 0.5;
    });

    try {
      game.prepareBattle();
    } finally {
      random.mockRestore();
    }

    expect(game.battle[0]).toMatchObject({ arm: 0, dmax: 4 });
    expect(game.battle[1]).toMatchObject({ arm: 1, dmax: 2 });
    game.battle.forEach((side) => {
      const expectedSum = side.usedice
        .filter((die) => die < side.dmax)
        .reduce((sum, die) => sum + 1 + side.deme[die], 0);
      expect(side.sum).toBe(expectedSum);
    });
    expect(game.battle[0].deme).toEqual(Array(8).fill(0));
    expect(game.battle[0].fin).toEqual(Array(8).fill(false));
  });

  it('restores only occupied territories and records history entries in order', () => {
    const game = new Game();
    game.adat[1].size = 1;
    game.adat[1].arm = 4;
    game.adat[1].dice = 2;
    game.adat[2].size = 0;
    game.historyArm[1] = 0;
    game.historyDice[1] = 6;
    game.historyArm[2] = 3;
    game.historyDice[2] = 5;

    expect(game.restoreHistoryStart()).toEqual([1]);
    expect(game.adat[1]).toMatchObject({ arm: 0, dice: 6 });
    expect(game.adat[2]).toMatchObject({ arm: 0, dice: 0 });
    game.addToHistory(1, 2, 1);
    game.addToHistory(3, 0, 0);
    expect(game.historyIndex).toBe(2);
    expect(game.history).toMatchObject([
      { from: 1, to: 2, res: 1 },
      { from: 3, to: 0, res: 0 },
    ]);
  });

  it('creates perimeter line data while walking same-area neighboring cells', () => {
    const game = new Game();
    game.cells[5] = 1;
    game.cells[6] = 1;
    game.join[5].dir[1] = 6;
    game.join[6].dir[4] = 5;

    game.setAreaLine(5, 0);

    expect(game.adat[1].line_cel[0]).toBe(5);
    expect(game.adat[1].line_dir[0]).toBe(0);
    expect(game.adat[1].line_cel[1]).toBe(6);
    expect(game.adat[1].line_dir[1]).toBe(5);
  });

  it('returns no computer attack when there is no eligible neighboring target', () => {
    const game = makeBattleFixture();
    game.jun = [0, 1];
    game.ban = 0;
    game.adat[1].join[2] = 0;
    game.adat[2].join[1] = 0;

    expect(game.chooseComputerAttack()).toBe(0);
  });

  it('chooses a weaker neighboring territory for an available computer attack', () => {
    const game = makeBattleFixture();
    game.jun = [0, 1];
    game.ban = 0;
    game.adat[1].dice = 5;
    game.adat[2].dice = 2;

    game.chooseComputerAttack();

    expect(game.areaFrom).toBe(1);
    expect(game.areaTo).toBe(2);
    expect(game.player[0].area_c).toBe(1);
    expect(game.player[0].dice_c).toBe(5);
  });

  it('rejects attacks that do not involve the leading player', () => {
    const game = makeBattleFixture(true);
    game.pmax = 3;
    game.jun = [0, 1, 2];
    game.ban = 0;
    game.adat[1].dice = 3;
    game.adat[2].dice = 2;
    game.adat[3].arm = 2;
    game.adat[3].dice = 8;
    game.adat[1].join[2] = 1;

    expect(game.chooseComputerAttack()).toBe(0);
  });

  it('handles equal strength targets according to ranking and the random tie break', () => {
    const rankedGame = makeBattleFixture();
    rankedGame.adat[1].dice = 4;
    rankedGame.adat[2].dice = 4;
    rankedGame.adat[3].size = 1;
    rankedGame.adat[3].arm = 1;
    rankedGame.adat[3].dice = 5;
    expect(rankedGame.chooseComputerAttack()).toBeUndefined();
    expect(rankedGame.areaFrom).toBe(1);
    expect(rankedGame.areaTo).toBe(2);

    const tieGame = new Game();
    tieGame.pmax = 3;
    tieGame.jun = [2, 0, 1];
    tieGame.ban = 0;
    tieGame.player = Array.from({ length: 8 }, () => ({
      area_c: 0,
      dice_c: 0,
      dice_jun: 0,
    }));
    [
      [1, 0, 3],
      [2, 1, 3],
      [3, 2, 3],
    ].forEach(([index, arm, dice]) => {
      tieGame.adat[index].size = 1;
      tieGame.adat[index].arm = arm;
      tieGame.adat[index].dice = dice;
    });
    tieGame.adat[3].join[2] = 1;
    tieGame.adat[2].join[3] = 1;
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      expect(tieGame.chooseComputerAttack()).toBe(0);
    } finally {
      random.mockRestore();
    }
  });

  it('returns zero from map generation when its first penetration fails', () => {
    const game = new Game();
    game.percolate = vi.fn(() => 0);
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);

    try {
      game.makeMap();
    } finally {
      random.mockRestore();
    }

    expect(game.percolate).toHaveBeenCalledOnce();
    expect(game.adat.every((area) => area.size === 0)).toBe(true);
  });

  it('stops map growth when every cell has already been assigned and distributes dice up to the cap', () => {
    const game = new Game();
    game.pmax = 1;
    game.putDice = 9;
    game.percolate = vi.fn(() => {
      game.cells.fill(1);
      game.rcel.fill(0);
      return game.cellMax;
    });
    game.setAreaLine = vi.fn();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);

    try {
      game.makeMap();
    } finally {
      random.mockRestore();
    }

    expect(game.percolate).toHaveBeenCalledOnce();
    expect(game.adat[1].size).toBe(game.cellMax);
    expect(game.adat[1].dice).toBe(8);
  });

  it('grows a connected territory and marks its surrounding cells as candidates', () => {
    const game = new Game();
    game.join[10].dir = [11, -1, -1, -1, -1, -1];
    game.join[11].dir = [12, -1, -1, 10, -1, -1];
    game.join[12].dir = [13, -1, -1, 11, -1, -1];
    game.join[13].dir = [14, -1, -1, -1, -1, -1];

    const added = game.percolate(10, 2, 1);

    expect(game.cells.slice(10, 14)).toEqual([1, 1, 1, 1]);
    expect(added).toBeGreaterThanOrEqual(4);
    expect(game.rcel[14]).toBe(1);

    game.join[20].dir = [-1, -1, -1, -1, -1, -1];
    expect(game.percolate(20, 8, 2)).toBe(1);
  });

  it('filters computer attacks with too many enemy dice and exercises tie-break outcomes', () => {
    const game = makeBattleFixture(true);
    game.adat[1].dice = 2;
    game.adat[2].dice = 5;
    game.adat[3].size = 1;
    game.adat[3].arm = 0;
    game.adat[3].dice = 1;
    game.adat[1].join[3] = 1;
    game.jun = [0, 1];
    game.ban = 0;
    expect(game.chooseComputerAttack()).toBe(0);

    const random = vi.spyOn(Math, 'random').mockReturnValue(0.5);
    try {
      const tieGame = new Game();
      tieGame.jun = [0, 1];
      tieGame.ban = 0;
      tieGame.player = Array.from({ length: 8 }, () => ({
        area_c: 0,
        dice_c: 0,
        dice_jun: 0,
      }));
      [
        [1, 0, 3],
        [2, 1, 3],
        [3, 2, 3],
      ].forEach(([index, arm, dice]) => {
        tieGame.adat[index].size = 1;
        tieGame.adat[index].arm = arm;
        tieGame.adat[index].dice = dice;
      });
      tieGame.adat[1].join[2] = 1;
      tieGame.adat[2].join[1] = 1;
      expect(tieGame.chooseComputerAttack()).toBeUndefined();
      expect(tieGame.areaFrom).toBe(1);
      expect(tieGame.areaTo).toBe(2);
    } finally {
      random.mockRestore();
    }
  });
});
