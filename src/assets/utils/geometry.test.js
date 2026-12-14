// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { containsPoint } from './geometry';

describe('Phaser area pointer hit testing', () => {
  const polygon = [
    { x: 10, y: 10 },
    { x: 50, y: 10 },
    { x: 50, y: 40 },
    { x: 10, y: 40 },
  ];

  it('accepts a pointer inside an area polygon', () => {
    expect(containsPoint(polygon, 30, 25)).toBe(true);
  });

  it('rejects a pointer outside an area polygon', () => {
    expect(containsPoint(polygon, 70, 25)).toBe(false);
  });
});
