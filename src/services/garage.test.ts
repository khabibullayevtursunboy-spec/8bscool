import { describe, it, expect } from 'vitest';
import { ratingOf, classOf, newGarage, ZERO_LEVELS, makeLook } from './garage';

describe('ratingOf', () => {
  it('base 100 for empty garage', () => {
    const g = newGarage();
    // default owned free items, no wins
    expect(ratingOf({ equipped: g.equipped, levels: { ...ZERO_LEVELS }, wins: 0 })).toBeGreaterThanOrEqual(100);
  });
  it('wins add points capped at 150', () => {
    const equipped = makeLook({});
    const base = ratingOf({ equipped, levels: { ...ZERO_LEVELS }, wins: 0 });
    expect(ratingOf({ equipped, levels: { ...ZERO_LEVELS }, wins: 1000 })).toBe(base + 150);
  });
});

describe('classOf', () => {
  it('ranks', () => {
    expect(classOf(0).label).toBe('D'); expect(classOf(1000).label).toBe('SS');
  });
});
