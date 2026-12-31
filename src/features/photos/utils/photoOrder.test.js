import { describe, expect, test } from 'vitest';
import { movedBeside, movedToStart } from './photoOrder';

const IDS = ['a', 'b', 'c', 'd', 'e'];

describe('moving photos', () => {
  test('before or after another, the moved ones keeping their own order', () => {
    expect(movedBeside(IDS, ['d'], 'b', 'before')).toEqual(['a', 'd', 'b', 'c', 'e']);
    expect(movedBeside(IDS, ['a'], 'c', 'after')).toEqual(['b', 'c', 'a', 'd', 'e']);
    expect(movedBeside(IDS, ['e', 'a'], 'c', 'before')).toEqual(['b', 'a', 'e', 'c', 'd']);
  });

  test('beside one of themselves, they gather there', () => {
    // The line between two cards is after one and before the other: both are the same place.
    expect(movedBeside(IDS, ['a', 'd'], 'd', 'before')).toEqual(['b', 'c', 'a', 'd', 'e']);
    expect(movedBeside(IDS, ['a', 'd'], 'c', 'after')).toEqual(['b', 'c', 'a', 'd', 'e']);
    expect(movedBeside(IDS, ['a', 'd'], 'a', 'after')).toEqual(['a', 'd', 'b', 'c', 'e']);
  });

  test('where they already are, nothing moves, so nothing is saved', () => {
    expect(movedBeside(IDS, ['b'], 'b', 'after')).toBe(IDS);
    expect(movedBeside(IDS, ['b', 'c'], 'c', 'after')).toBe(IDS);
    expect(movedBeside(IDS, ['b'], 'a', 'after')).toBe(IDS);
  });

  test('to the start', () => {
    expect(movedToStart(IDS, ['d', 'b'])).toEqual(['b', 'd', 'a', 'c', 'e']);
  });
});
