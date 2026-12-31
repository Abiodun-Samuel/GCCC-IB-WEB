import { describe, expect, test } from 'vitest';
import { somePhotos } from '@/test/fixtures';
import { heroColumns, heroShape } from './heroColumns';

const idsOf = (column) => column.map((photo) => photo.id);
/** A column's height, in its own widths. */
const heightOf = (column) => column.reduce((height, photo) => height + 1 / heroShape(photo), 0);

describe('the hero’s columns', () => {
  test('deal the photos out in the dashboard’s order, a third to each', () => {
    const photos = somePhotos(15, 'Hero');
    const columns = heroColumns(photos);

    expect(columns).toHaveLength(3);
    expect(columns.flatMap((column) => idsOf(column.slice(0, 5)))).toEqual(photos.map((photo) => photo.id));
  });

  test.each([1, 2, 4, 7, 12, 24])('with %i photos, every column is tall enough to loop without a gap', (count) => {
    const photos = somePhotos(count, 'Hero');
    const columns = heroColumns(photos);

    for (const column of columns) expect(heightOf(column)).toBeGreaterThanOrEqual(4.8);
    expect(new Set(columns.flatMap(idsOf)).size).toBe(count);
  });

  test('a tile keeps the photo’s own shape, except a very wide or very tall one', () => {
    expect(heroShape({ width: 1500, height: 1000 })).toBe(1.5);
    expect(heroShape({ width: 900, height: 1200 })).toBe(0.75);
    expect(heroShape({ width: 3000, height: 1000 })).toBe(1.6);
    expect(heroShape({ width: 300, height: 1200 })).toBeCloseTo(2 / 3);
  });
});
