import { describe, expect, test } from 'vitest';
import { somePhotos } from '@/test/fixtures';
import { WALL_ROWS, flowRows, tileShape, wallOf, wallShape } from './photoRows';

const landscape = (id) => ({ id, width: 1500, height: 1000 });
const portrait = (id) => ({ id, width: 900, height: 1200 });
const many = (make, count) => Array.from({ length: count }, (_, index) => make(`p${index + 1}`));
const idsOf = (rows) => rows.map((row) => row.photos.map((photo) => photo.id));
const shapeOf = (photos) => photos.reduce((sum, photo) => sum + tileShape(photo), 0);

describe('a photo’s tile', () => {
  test('keeps the photo’s own shape, except a very wide or very tall one', () => {
    expect(tileShape({ width: 1500, height: 1000 })).toBe(1.5);
    expect(tileShape({ width: 4000, height: 1000 })).toBe(2.2);
    expect(tileShape({ width: 500, height: 2000 })).toBeCloseTo(2 / 3);
  });
});

/** How much each photo's tile cuts off, at the heights the wall gives its rows: 1 is nothing. */
const stretchOf = ({ rows, shape }) => (1 / shape) / rows.reduce((height, row) => height + 1 / shapeOf(row.photos), 0);

describe('the homepage’s wall', () => {
  test.each(['wide', 'medium', 'narrow'])('%s: as tall as its placeholder, with every row there, in order, and little cut off', (screen) => {
    const photos = somePhotos(12);
    const wall = wallOf(photos, WALL_ROWS[screen]);

    expect(wall.shape).toBe(wallShape(WALL_ROWS[screen]));
    expect(wall.rows).toHaveLength(WALL_ROWS[screen].length);
    const shown = wall.rows.flatMap((row) => row.photos);
    expect(shown).toEqual(photos.slice(0, shown.length));
    expect(Math.abs(Math.log(stretchOf(wall)))).toBeLessThan(Math.log(1.15));
  });

  test.each([
    ['all landscape', landscape],
    ['all portrait', portrait],
  ])('%s: still as tall as its placeholder, and no photo loses more than about a third', (_, make) => {
    for (const targets of Object.values(WALL_ROWS)) {
      const wall = wallOf(many(make, 12), targets);

      expect(wall.shape).toBe(wallShape(targets));
      expect(Math.abs(Math.log(stretchOf(wall)))).toBeLessThan(Math.log(1.55));
    }
  });

  test('too few photos to fill it: their own heights, none left out', () => {
    for (const count of [1, 2, 5]) {
      const wall = wallOf(somePhotos(count), WALL_ROWS.wide);

      expect(wall.shape).toBeNull();
      expect(wall.rows.flatMap((row) => row.photos)).toHaveLength(count);
    }
    expect(wallOf([], WALL_ROWS.wide)).toEqual({ rows: [], shape: null });
  });
});

describe('the gallery page’s rows', () => {
  test('fill the width, each about its turn’s height, in order, with no photo left out', () => {
    const photos = somePhotos(24);
    const rows = flowRows(photos, WALL_ROWS.wide);

    expect(rows.flatMap((row) => row.photos)).toEqual(photos);
    for (const row of rows.slice(0, -1)) {
      expect(row.full).toBe(true);
      expect(row.shape).toBeCloseTo(shapeOf(row.photos));
    }
  });

  test('a last row with too little in it keeps its turn’s height, its photos not stretched', () => {
    const rows = flowRows([...many(landscape, 2), portrait('last')], [3, 6]);

    expect(idsOf(rows)).toEqual([['p1', 'p2'], ['last']]);
    expect(rows[0]).toMatchObject({ shape: 3, full: true });
    expect(rows[1]).toMatchObject({ shape: 6, full: false });
  });

  test('while more photos are to come, an unfinished last row waits for them, so no row changes under anyone', () => {
    const photos = many(landscape, 5);
    const before = flowRows(photos.slice(0, 3), [3], { more: true });
    const after = flowRows(photos, [3], { more: true });

    expect(idsOf(before)).toEqual([['p1', 'p2']]);
    expect(idsOf(after).slice(0, 1)).toEqual(idsOf(before));
  });

  test('one photo is one row, and none is none', () => {
    expect(idsOf(flowRows([landscape('only')], WALL_ROWS.wide))).toEqual([['only']]);
    expect(flowRows([], WALL_ROWS.wide)).toEqual([]);
  });
});
