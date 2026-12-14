// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { nextCell } from './next';

describe('nextCell', () => {
  it.each([
    [5, 0, 2], // odd row: upper right
    [0, 1, 1], // even row: right
    [5, 2, 10], // odd row: lower right
    [5, 3, 9], // odd row: lower left
    [5, 4, 4], // odd row: left
    [5, 5, 1], // odd row: upper left
  ])('moves from cell %i in direction %i to cell %i', (cell, direction, expected) => {
    expect(nextCell(cell, direction, 4, 4)).toBe(expected);
  });

  it.each([
    [0, 0, -1], // even row: upper right would be above the board
    [1, 3, 4], // even row: lower left
  ])('calculates the offset for cell %i in direction %i', (cell, direction, expected) => {
    expect(nextCell(cell, direction, 4, 4)).toBe(expected);
  });

  it.each([
    [0, 3], // x would be less than zero
    [0, 0], // y would be less than zero
    [3, 1], // x would equal the board width
    [12, 2], // y would equal the board height
  ])('returns -1 when cell %i moved in direction %i leaves the board', (cell, direction) => {
    expect(nextCell(cell, direction, 4, 4)).toBe(-1);
  });

  it('leaves the cell unchanged for a direction outside the six supported directions', () => {
    expect(nextCell(6, 6, 4, 4)).toBe(6);
  });
});
