import { nextCell } from '../utils';
import { GAME_XMAX, GAME_YMAX, GAME_AREA_MAX } from '../resources/constants';
import {
  Battle,
  AreaData,
  JoinData,
  PlayerData,
  HistoryData,
} from '../entities';

export const Game = function () {
  // Cell data
  this.cel_max = GAME_XMAX * GAME_YMAX;
  this.cel = new Array(this.cel_max);

  // Array with adjacent cells
  this.join = new Array(this.cel_max);
  for (let i = 0; i < this.cel_max; i += 1) {
    this.join[i] = new JoinData();
    for (let j = 0; j < 6; j += 1) {
      this.join[i].dir[j] = nextCell(i, j, GAME_XMAX, GAME_YMAX);
    }
  }

  // Area Data
  this.AREA_MAX = GAME_AREA_MAX; // Maximum number of areas
  this.adat = [];
  for (let i = 0; i < 32; i += 1) {
    this.adat[i] = new AreaData();
  }

  // Used when creating maps
  this.num = new Array(this.cel_max); // area code
  for (let i = 0; i < this.cel_max; i += 1) {
    this.num[i] = i;
  }
  this.rcel = new Array(this.cel_max); // adjacent cell

  this.next_f = new Array(this.cel_max); // Perimeter cells used during penetration
  this.alist = new Array(GAME_AREA_MAX); // Area List
  this.chk = new Array(GAME_AREA_MAX); // For area drawing lines
  this.tc = new Array(GAME_AREA_MAX); // Used for number of adjacent areas

  // game data
  this.pmax = 7; // Number of players
  this.user = 0; // user player
  this.put_dice = 3; // Average Number of Dice Placed
  this.jun = [0, 1, 2, 3, 4, 5, 6, 7]; // order of things
  this.ban = 0; // Move number The current player is player = jun[ban];
  this.area_from = 0; // attack origin
  this.area_to = 0; // target of attack
  this.defeat = 0; // 0. attack failure 1. attack success
  this.battle = [new Battle(), new Battle()];

  // Player data
  this.player = new Array(8);
  this.STOCK_MAX = 64; // Maximum number of stocks

  // COM Thinking
  this.listFrom = new Array(GAME_AREA_MAX * GAME_AREA_MAX);
  this.listTo = new Array(GAME_AREA_MAX * GAME_AREA_MAX);

  // log
  this.his = [];
  this.his_c = 0;

  // initialization
  this.his_arm = new Array(GAME_AREA_MAX);
  this.his_dice = new Array(GAME_AREA_MAX);

  // Start the game (create a map, set pmax, user, etc.)
  this.startGame = function () {
    // shuffle the order
    for (let i = 0; i < 8; i += 1) {
      this.jun[i] = i;
    }
    for (let i = 0; i < this.pmax; i += 1) {
      const r = Math.floor(Math.random() * this.pmax);
      const tmp = this.jun[i];
      this.jun[i] = this.jun[r];
      this.jun[r] = tmp;
    }
    this.ban = 0;

    // Player data creation
    for (let i = 0; i < 8; i += 1) {
      this.player[i] = new PlayerData();
    }
    for (let i = 0; i < 8; i += 1) {
      this.setAreaTc(i);
    }

    // log
    this.his_c = 0;
    for (let i = 0; i < GAME_AREA_MAX; i += 1) {
      this.his_arm[i] = this.adat[i].arm;
      this.his_dice[i] = this.adat[i].dice;
    }
  };

  // Maximum number of adjacent areas
  this.setAreaTc = function (pn) {
    this.player[pn].area_tc = 0;
    for (let i = 0; i < GAME_AREA_MAX; i += 1) {
      this.chk[i] = i;
    }

    while (1) {
      let f = 0;
      for (let i = 1; i < GAME_AREA_MAX; i += 1) {
        if (this.adat[i].size === 0) {
          continue;
        }
        if (this.adat[i].arm !== pn) {
          continue;
        }
        for (let j = 1; j < GAME_AREA_MAX; j += 1) {
          if (this.adat[j].size === 0) {
            continue;
          }
          if (this.adat[j].arm !== pn) {
            continue;
          }
          if (this.adat[i].join[j] === 0) {
            continue;
          }
          if (this.chk[j] === this.chk[i]) {
            continue;
          }
          if (this.chk[i] > this.chk[j]) {
            this.chk[i] = this.chk[j];
          } else {
            this.chk[j] = this.chk[i];
          }
          f = 1;
          break;
        }
        if (f) {
          break;
        }
      }
      if (f === 0) {
        break;
      }
    }

    for (let i = 0; i < GAME_AREA_MAX; i += 1) {
      this.tc[i] = 0;
    }

    for (let i = 1; i < GAME_AREA_MAX; i += 1) {
      if (this.adat[i].size === 0) {
        continue;
      }
      if (this.adat[i].arm !== pn) {
        continue;
      }
      this.tc[this.chk[i]] += 1;
    }
    let max = 0;
    for (let i = 0; i < GAME_AREA_MAX; i += 1) {
      if (this.tc[i] > max) {
        max = this.tc[i];
      }
    }
    this.player[pn].area_tc = max;
  };

  // Returns the current player
  this.getCurrentPlayer = function () {
    return this.jun[this.ban];
  };

  // Advance to the next active player.
  this.nextPlayer = function () {
    for (let i = 0; i < this.pmax; i += 1) {
      this.ban += 1;
      if (this.ban >= this.pmax) {
        this.ban = 0;
      }

      const pn = this.jun[this.ban];
      if (this.player[pn].area_tc) {
        break;
      }
    }
    return this.getCurrentPlayer();
  };

  // Start the reinforcement phase for the current player.
  this.startReinforcement = function () {
    const pn = this.getCurrentPlayer();
    this.setAreaTc(pn);
    this.player[pn].stock += this.player[pn].area_tc;
    if (this.player[pn].stock > this.STOCK_MAX) {
      this.player[pn].stock = this.STOCK_MAX;
    }
    return this.player[pn].stock;
  };

  // Place one stock die on a random eligible territory. Returns -1 if none can be placed.
  this.placeReinforcement = function () {
    const pn = this.getCurrentPlayer();
    const list = [];

    for (let i = 0; i < this.AREA_MAX; i += 1) {
      if (
        this.adat[i].size === 0 ||
        this.adat[i].arm !== pn ||
        this.adat[i].dice >= 8
      ) {
        continue;
      }
      list.push(i);
    }

    if (list.length === 0 || this.player[pn].stock <= 0) {
      return -1;
    }

    this.player[pn].stock -= 1;
    const area = list[Math.floor(Math.random() * list.length)];
    this.adat[area].dice += 1;
    this.addToHistory(area, 0, 0);
    return area;
  };

  this.canAttackFrom = function (area, player) {
    return (
      area >= 0 &&
      area < this.AREA_MAX &&
      this.adat[area].arm === player &&
      this.adat[area].dice > 1
    );
  };

  this.canAttackTarget = function (from, to, player) {
    return (
      from >= 0 &&
      from < this.AREA_MAX &&
      to >= 0 &&
      to < this.AREA_MAX &&
      to !== from &&
      this.adat[to].arm !== player &&
      this.adat[to].join[from] !== 0
    );
  };

  this.selectAttackFrom = function (area, player) {
    if (!this.canAttackFrom(area, player)) {
      return false;
    }
    this.area_from = area;
    return true;
  };

  this.select_attack_target = function (to, player) {
    if (!this.canAttackTarget(this.area_from, to, player)) {
      return false;
    }
    this.area_to = to;
    return true;
  };

  this.setPlayerCount = function (count) {
    this.pmax = count;
  };

  // Roll combat dice before the presentation animates them.
  this.prepareBattle = function () {
    const areas = [this.area_from, this.area_to];

    for (let i = 0; i < 2; i += 1) {
      const side = this.battle[i];
      side.arm = this.adat[areas[i]].arm;
      side.dmax = this.adat[areas[i]].dice;

      for (let j = 0; j < 8; j += 1) {
        const r = Math.floor(Math.random() * 8);
        const tmp = side.usedice[j];
        side.usedice[j] = side.usedice[r];
        side.usedice[r] = tmp;
      }

      side.sum = 0;
      for (let j = 0; j < 8; j += 1) {
        side.deme[j] = Math.floor(Math.random() * 6);
        if (side.usedice[j] < side.dmax) {
          side.sum += 1 + side.deme[j];
        }
        side.fin[j] = false;
      }
    }
  };

  // Apply the already-rolled combat result and return presentation-level outcome flags.
  this.resolveBattle = function () {
    const attacker = this.battle[0];
    const defender = this.battle[1];
    const from = this.area_from;
    const to = this.area_to;
    const attackingPlayer = this.adat[from].arm;
    const defendingPlayer = this.adat[to].arm;

    this.defeat = attacker.sum > defender.sum ? 1 : 0;
    if (this.defeat > 0) {
      this.adat[to].dice = this.adat[from].dice - 1;
      this.adat[from].dice = 1;
      this.adat[to].arm = attackingPlayer;
      this.setAreaTc(attackingPlayer);
      this.setAreaTc(defendingPlayer);
    } else {
      this.adat[from].dice = 1;
    }
    this.addToHistory(from, to, this.defeat);

    let activePlayers = 0;
    for (let i = 0; i < this.pmax; i += 1) {
      if (this.player[i].area_tc > 0) {
        activePlayers += 1;
      }
    }

    return {
      defeat: this.defeat,
      humanEliminated: this.player[this.user].area_tc === 0,
      activePlayers,
    };
  };

  this.restoreHistoryStart = function () {
    const areas = [];
    for (let i = 0; i < this.AREA_MAX; i += 1) {
      if (this.adat[i].size === 0) {
        continue;
      }
      this.adat[i].dice = this.his_dice[i];
      this.adat[i].arm = this.his_arm[i];
      areas.push(i);
    }
    return areas;
  };

  this.replayReinforcement = function (historyIndex) {
    const area = this.his[historyIndex].from;
    this.adat[area].dice += 1;
    return area;
  };

  this.replayAttack = function (historyIndex) {
    const entry = this.his[historyIndex];
    const from = entry.from;
    const to = entry.to;

    if (entry.res > 0) {
      this.adat[to].dice = this.adat[from].dice - 1;
      this.adat[from].dice = 1;
      this.adat[to].arm = this.adat[from].arm;
    } else {
      this.adat[from].dice = 1;
    }

    return { from, to, success: entry.res > 0 };
  };

  // Map creation

  this.makeMap = function () {
    let c;

    // serial number shuffle
    for (let i = 0; i < this.cel_max; i += 1) {
      const r = Math.floor(Math.random() * this.cel_max);
      const tmp = this.num[i];
      this.num[i] = this.num[r];
      this.num[r] = tmp;
    }

    // cell initialization
    for (let i = 0; i < this.cel_max; i += 1) {
      this.cel[i] = 0;
      this.rcel[i] = 0; // adjacent cell
    }

    let an = 1; // Area Number
    this.rcel[Math.floor(Math.random() * this.cel_max)] = 1; // The first cell

    while (1) {
      // Determine the starting cell for penetration
      let pos;
      let min = 9999;
      for (let i = 0; i < this.cel_max; i += 1) {
        if (this.cel[i] > 0) {
          continue;
        }
        if (this.num[i] > min) {
          continue;
        }
        if (this.rcel[i] === 0) {
          continue;
        }
        min = this.num[i];
        pos = i;
      }
      if (min === 9999) {
        break;
      }

      // Start penetration
      const ret = this.percolate(pos, 8, an);
      if (ret === 0) {
        break;
      }
      an += 1;
      if (an >= GAME_AREA_MAX) {
        break;
      }
    }

    // Eliminate cells with area 1 in the ocean.
    for (let i = 0; i < this.cel_max; i += 1) {
      if (this.cel[i] > 0) {
        continue;
      }
      let f = 0;
      let a = 0;

      for (let k = 0; k < 6; k += 1) {
        const pos = this.join[i].dir[k];
        if (pos < 0) {
          continue;
        }
        if (this.cel[pos] === 0) {
          f = 1;
        } else {
          a = this.cel[pos];
        }
      }
      if (f === 0) {
        this.cel[i] = a;
      }
    }

    // Area data initialization
    for (let i = 0; i < GAME_AREA_MAX; i += 1) {
      this.adat[i] = new AreaData();
    }

    // area
    for (let i = 0; i < this.cel_max; i += 1) {
      an = this.cel[i];
      if (an > 0) {
        this.adat[an].size += 1;
      }
    }
    // Erase an area of 10 or less.
    for (let i = 1; i < GAME_AREA_MAX; i += 1) {
      if (this.adat[i].size <= 5) {
        this.adat[i].size = 0;
      }
    }
    for (let i = 0; i < this.cel_max; i += 1) {
      an = this.cel[i];
      if (this.adat[an].size === 0) {
        this.cel[i] = 0;
      }
    }

    // Decide on a central location for the area.
    for (let i = 1; i < GAME_AREA_MAX; i += 1) {
      this.adat[i].left = GAME_XMAX;
      this.adat[i].right = -1;
      this.adat[i].top = GAME_YMAX;
      this.adat[i].bottom = -1;
      this.adat[i].len_min = 9999;
    }

    c = 0;
    for (let i = 0; i < GAME_YMAX; i += 1) {
      for (let j = 0; j < GAME_XMAX; j += 1) {
        an = this.cel[c];
        if (an > 0) {
          if (j < this.adat[an].left) {
            this.adat[an].left = j;
          }
          if (j > this.adat[an].right) {
            this.adat[an].right = j;
          }
          if (i < this.adat[an].top) {
            this.adat[an].top = i;
          }
          if (i > this.adat[an].bottom) {
            this.adat[an].bottom = i;
          }
        }
        c += 1;
      }
    }
    for (let i = 1; i < GAME_AREA_MAX; i += 1) {
      this.adat[i].cx = Math.floor(
        (this.adat[i].left + this.adat[i].right) / 2
      );
      this.adat[i].cy = Math.floor(
        (this.adat[i].top + this.adat[i].bottom) / 2
      );
    }
    c = 0;

    let len;
    let x;
    let y;

    for (let i = 0; i < GAME_YMAX; i += 1) {
      for (let j = 0; j < GAME_XMAX; j += 1) {
        an = this.cel[c];

        if (an > 0) {
          // Distance from the center of the city (try to avoid near the border)
          x = this.adat[an].cx - j;
          if (x < 0) {
            x = -x;
          }
          y = this.adat[an].cy - i;
          if (y < 0) {
            y = -y;
          }
          len = x + y;
          let f = 0;

          for (let k = 0; k < 6; k += 1) {
            const pos = this.join[c].dir[k];
            if (pos > 0) {
              const an2 = this.cel[pos];
              if (an2 !== an) {
                f = 1;
                // Create adjacent data as well
                this.adat[an].join[an2] = 1;
              }
            }
          }
          if (f) {
            len += 4;
          }
          // Use the closest distance as the central location
          if (len < this.adat[an].len_min) {
            this.adat[an].len_min = len;
            this.adat[an].cpos = i * GAME_XMAX + j;
          }
        }
        c += 1;
      }
    }

    // Decide on area troops
    for (let i = 0; i < GAME_AREA_MAX; i += 1) {
      this.adat[i].arm = -1;
    }
    let arm = 0; // a subordinate (army)
    const alist = new Array(GAME_AREA_MAX); // Area List

    while (1) {
      let ccc = 0;

      for (let i = 1; i < GAME_AREA_MAX; i += 1) {
        if (this.adat[i].size === 0) {
          continue;
        }
        if (this.adat[i].arm >= 0) {
          continue;
        }
        alist[ccc] = i;
        ccc += 1;
      }
      if (ccc === 0) {
        break;
      }
      const an2 = alist[Math.floor(Math.random() % ccc)];
      this.adat[an2].arm = arm;
      arm += 1;
      if (arm >= this.pmax) {
        arm = 0;
      }
    }

    // Create data for area drawing lines
    for (let i = 0; i < GAME_AREA_MAX; i += 1) {
      this.chk[i] = 0;
    }
    for (let i = 0; i < this.cel_max; i += 1) {
      const area = this.cel[i];
      if (area === 0) {
        continue;
      }
      if (this.chk[area] > 0) {
        continue;
      }
      for (let k = 0; k < 6; k += 1) {
        if (this.chk[area] > 0) {
          break;
        }
        const n = this.join[i].dir[k];
        if (n >= 0) {
          if (this.cel[n] !== area) {
            this.setAreaLine(i, k);
            this.chk[area] = 1;
          }
        }
      }
    }

    // dice layout
    let anum = 0;
    for (let i = 1; i < GAME_AREA_MAX; i += 1) {
      if (this.adat[i].size > 0) {
        anum += 1;
        this.adat[i].dice = 1;
      }
    }
    anum *= this.put_dice - 1;
    let p = 0; // player
    for (let i = 0; i < anum; i += 1) {
      const list = new Array(GAME_AREA_MAX);
      let ccc = 0;

      for (let j = 1; j < GAME_AREA_MAX; j += 1) {
        if (this.adat[j].size === 0) {
          continue;
        }
        if (this.adat[j].arm !== p) {
          continue;
        }
        if (this.adat[j].dice >= 8) {
          continue;
        }
        list[ccc] = j;
        ccc += 1;
      }
      if (ccc === 0) {
        break;
      }
      const an2 = list[Math.floor(Math.random() * ccc)];
      this.adat[an2].dice += 1;
      p += 1;
      if (p >= this.pmax) {
        p = 0;
      }
    }
  };

  // Penetrate and create an area.
  this.percolate = function (pt, cmax, an) {
    if (cmax < 3) {
      cmax = 3;
    }

    let opos = pt; // start cell

    // adjacent flag
    for (let i = 0; i < this.cel_max; i += 1) {
      this.next_f[i] = 0;
    }

    let c = 0; // Number of cells
    while (1) {
      this.cel[opos] = an;
      c += 1;

      // surrounding cell
      for (let iii = 0; iii < 6; iii += 1) {
        const pos = this.join[opos].dir[iii];
        if (pos < 0) {
          continue;
        }
        this.next_f[pos] = 1;
      }

      // Make the next cell the smallest serial number in the surrounding cells.
      let min = 9999;
      for (let iii = 0; iii < this.cel_max; iii += 1) {
        if (this.next_f[iii] === 0) {
          continue; // They're not adjacent.
        }
        if (this.cel[iii] > 0) {
          continue; // Already in area
        }
        if (this.num[iii] > min) {
          continue; // No minimum serial number
        }
        min = this.num[iii];
        opos = iii;
      }
      if (min === 9999) {
        break;
      }
      if (c >= cmax) {
        break; // Beyond the given area.
      }
    }

    // Add adjacent cells
    for (let iii = 0; iii < this.cel_max; iii += 1) {
      if (this.next_f[iii] === 0) {
        continue;
      }
      if (this.cel[iii] > 0) {
        continue; // Already in area
      }
      this.cel[iii] = an;
      c += 1;

      // In addition, make adjacent cells candidates for the next area.
      for (let kkk = 0; kkk < 6; kkk += 1) {
        const pos = this.join[iii].dir[kkk];
        if (pos < 0) {
          continue;
        }
        this.rcel[pos] = 1;
      }
    }
    return c;
  };

  // Area drawing line data creation
  this.setAreaLine = function (oldCel, oldDir) {
    let c = oldCel;
    let d = oldDir;
    const area = this.cel[c]; // Area Number
    let cnt = 0;
    this.adat[area].line_cel[cnt] = c;
    this.adat[area].line_dir[cnt] = d;
    cnt += 1;

    for (let i = 0; i < 100; i += 1) {
      d += 1;
      if (d >= 6) {
        d = 0; // direction addition
      }
      const n = this.join[c].dir[d];
      if (n >= 0) {
        if (this.cel[n] === area) {
          // If neighbors are in the same area, move cell, direction minus 2
          c = n;
          d -= 2;
          if (d < 0) {
            d += 6;
          }
        }
      }
      this.adat[area].line_cel[cnt] = c;
      this.adat[area].line_dir[cnt] = d;
      cnt += 1;
      if (c === oldCel && d === oldDir) {
        break;
      }
    }
  };

  // COM Thinking
  this.chooseComputerAttack = function () {
    // Check number of areas, total number of dice
    for (let i = 0; i < 8; i += 1) {
      this.player[i].area_c = 0;
      this.player[i].dice_c = 0;
    }

    let sum = 0;
    for (let i = 1; i < GAME_AREA_MAX; i += 1) {
      if (this.adat[i].size === 0) {
        continue;
      }
      const arm = this.adat[i].arm;
      this.player[arm].area_c += 1;
      this.player[arm].dice_c += this.adat[i].dice;
      sum += this.adat[i].dice;
    }

    // dice ranking
    for (let i = 0; i < 8; i += 1) {
      this.player[i].dice_jun = i;
    }

    for (let i = 0; i < 8 - 1; i += 1) {
      for (let j = i + 1; j < 8; j += 1) {
        if (this.player[i].dice_c < this.player[j].dice_c) {
          const tmp = this.player[i].dice_jun;
          this.player[i].dice_jun = this.player[j].dice_jun;
          this.player[j].dice_jun = tmp;
        }
      }
    }

    // order of leaders
    let top = -1;
    for (let i = 0; i < 8; i += 1) {
      if (this.player[i].dice_c > (sum * 2) / 5) {
        top = i;
      }
    }

    // Make a list of attackers and attack destinations and decide at random.
    const listFrom = new Array(GAME_AREA_MAX * GAME_AREA_MAX);
    const listTo = new Array(GAME_AREA_MAX * GAME_AREA_MAX);
    const pn = this.jun[this.ban];
    let lc = 0;

    for (let i = 1; i < GAME_AREA_MAX; i += 1) {
      if (this.adat[i].size === 0) {
        continue;
      }
      if (this.adat[i].arm !== pn) {
        continue;
      }
      if (this.adat[i].dice <= 1) {
        continue;
      }

      for (let j = 1; j < GAME_AREA_MAX; j += 1) {
        if (this.adat[j].size === 0) {
          continue;
        }
        if (this.adat[j].arm === pn) {
          continue;
        }
        if (this.adat[i].join[j] === 0) {
          continue;
        }
        if (top >= 0) {
          // There's a dunce, and then there's a dunce to two dunces.
          if (this.adat[i].arm !== top && this.adat[j].arm !== top) {
            continue;
          }
        }
        if (this.adat[j].dice > this.adat[i].dice) {
          continue; // Many enemies
        }
        // If you have the same number of enemies
        if (this.adat[j].dice === this.adat[i].dice) {
          const en = this.adat[j].arm;
          let f = 0;
          if (this.player[pn].dice_jun === 0) {
            f = 1; // When I'm on top, I'll set it off.
          }
          if (this.player[en].dice_jun === 0) {
            f = 1; // When the opponent is on top, set him up.
          }
          if (Math.random() * 10 > 1) {
            f = 1;
          }
          if (f === 0) {
            continue;
          }
        }
        listFrom[lc] = i;
        listTo[lc] = j;
        lc += 1;
      }
    }
    if (lc === 0) {
      return 0;
    }

    const n = Math.floor(Math.random() * lc);
    this.area_from = listFrom[n];
    this.area_to = listTo[n];
  };

  // Add to history
  this.addToHistory = function (from, to, res) {
    this.his[this.his_c] = new HistoryData();
    this.his[this.his_c].from = from;
    this.his[this.his_c].to = to;
    this.his[this.his_c].res = res;
    this.his_c += 1;
  };
};
