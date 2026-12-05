// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { Game } from './game';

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
      game.his_arm[index] = arm;
      game.his_dice[index] = dice;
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
  it('starts a new map with the selected player count and a valid first turn', () => {
    let seed = 17;
    const random = vi.spyOn(Math, 'random').mockImplementation(() => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    });
    const game = new Game();
    try {
      game.set_player_count(2);
      game.make_map();
      game.start_game();

      const occupied = game.adat.filter((area) => area.size > 0);
      expect(occupied.length).toBeGreaterThan(1);
      expect(new Set(occupied.map((area) => area.arm))).toEqual(new Set([0, 1]));
      expect([0, 1]).toContain(game.get_pn());
      expect(game.his_c).toBe(0);
    } finally {
      random.mockRestore();
    }
  });

  it('keeps attack selection, victory state, and successful history replay aligned', () => {
    const game = makeBattleFixture();
    game.select_attack_from(1, 0);
    expect(game.select_attack_target(2, 0)).toBe(true);
    game.battle[0].sum = 18;
    game.battle[1].sum = 7;

    const outcome = game.resolve_battle();
    expect(outcome).toEqual({ defeat: 1, humanEliminated: false, activePlayers: 1 });
    expect(game.adat[1].dice).toBe(1);
    expect(game.adat[2]).toMatchObject({ arm: 0, dice: 3 });

    game.restore_history_start();
    const replay = game.replay_attack(0);
    expect(replay).toEqual({ from: 1, to: 2, success: true });
    expect(game.adat[1].dice).toBe(1);
    expect(game.adat[2]).toMatchObject({ arm: 0, dice: 3 });
  });

  it('keeps failed attacks, elimination state, and failed replay aligned', () => {
    const game = makeBattleFixture(true);
    game.select_attack_from(1, 0);
    expect(game.select_attack_target(2, 0)).toBe(true);
    game.battle[0].sum = 4;
    game.battle[1].sum = 20;

    const outcome = game.resolve_battle();
    expect(game.player[0].area_tc).toBe(1);
    expect(game.player[1].area_tc).toBe(2);
    expect(outcome).toEqual({ defeat: 0, humanEliminated: false, activePlayers: 2 });
    expect(game.adat[1].dice).toBe(1);
    expect(game.adat[2]).toMatchObject({ arm: 1, dice: 2 });

    game.restore_history_start();
    const replay = game.replay_attack(0);
    expect(replay).toEqual({ from: 1, to: 2, success: false });
    expect(game.adat[1].dice).toBe(1);
    expect(game.adat[2]).toMatchObject({ arm: 1, dice: 2 });
  });

  it('reports human elimination when the last territory is conquered', () => {
    const game = makeBattleFixture();
    game.adat[2].dice = 4;
    game.select_attack_from(2, 1);
    expect(game.select_attack_target(1, 1)).toBe(true);
    game.battle[0].sum = 20;
    game.battle[1].sum = 3;

    const outcome = game.resolve_battle();
    expect(outcome).toEqual({ defeat: 1, humanEliminated: true, activePlayers: 1 });
  });

  it('applies each reinforcement once, records it, and advances to the next active player', () => {
    const game = makeBattleFixture();
    game.player[1].area_tc = 1;
    game.start_reinforcement();
    expect(game.player[0].stock).toBe(1);
    expect(game.place_reinforcement()).toBe(1);
    expect(game.adat[1].dice).toBe(5);
    expect(game.player[0].stock).toBe(0);
    expect(game.his[0]).toMatchObject({ from: 1, to: 0 });
    expect(game.place_reinforcement()).toBe(-1);
    game.restore_history_start();
    expect(game.adat[1].dice).toBe(4);
    expect(game.replay_reinforcement(0)).toBe(1);
    expect(game.adat[1].dice).toBe(5);
    expect(game.next_player()).toBe(1);
  });
});
