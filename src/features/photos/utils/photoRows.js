// How photos share a wall's rows (ADR 0063): each row fills the width, so its
// shape (how many times wider than tall it is) is its photos' shapes added up.

/** The narrowest and widest a tile gets; past these a photo is cut to fit rather than becoming a sliver. */
const NARROWEST = 2 / 3;
const WIDEST = 2.2;

/**
 * A photo's tile: its width for each unit of height, the photo's own unless it's very wide or very tall.
 * @param {{ width: number, height: number }} photo
 */
export const tileShape = ({ width, height }) => Math.min(WIDEST, Math.max(NARROWEST, width / height));

/**
 * The rows' shapes by screen (useWallRows chooses): a tall row, a short one
 * and one between on a computer, so the wall has a rhythm; on a phone one
 * large photo, two pairs, then another large one. A longer list starts again.
 */
export const WALL_ROWS = Object.freeze({
  wide: [3.7, 5.9, 4.4],
  medium: [2.6, 3.9, 3.1],
  narrow: [1.5, 2.2, 2.2, 1.5],
});

/**
 * A whole wall's shape from its rows': what its placeholder keeps while the photos load.
 * @param {readonly number[]} shapes
 */
export const wallShape = (shapes) => 1 / shapes.reduce((height, shape) => height + 1 / shape, 0);

/** How far one shape is from another, the same whether it's wider or taller: 0 is exact. */
const offBy = (shape, target) => Math.abs(Math.log(shape / target));

/** The most a photo's tile may differ from its photo on a wall of a set height: it loses about a third. */
const MOST_OFF = Math.log(1.55);
/** How much a row's own shape counts beside how little is cut: enough for the tall, short, tall rhythm. */
const RHYTHM = 1 / 20;

/** A row this much of its shape or more is stretched to the full width; less, and its photos would be huge. */
const FULL_ENOUGH = 0.6;

/** @typedef {{ photos: object[], shape: number, full: boolean }} WallRow `full`: its photos fill the width */

/** Every way to split the photos into `count` rows, in order, from the first; the last ones may be left over. */
function* splits(shapes, count, from = 0) {
  if (count === 0) {
    yield [];
    return;
  }
  let shape = 0;
  for (let end = from + 1; end <= shapes.length - (count - 1); end += 1) {
    shape += shapes[end - 1];
    for (const rest of splits(shapes, count - 1, end)) yield [{ from, end, shape }, ...rest];
  }
}

/**
 * The homepage's wall: as tall as its placeholder whatever the photos, so
 * nothing below it moves when they arrive. It takes photos from the start, in
 * order, in the split that cuts them least (its rows then share the wall's
 * height by their own); any left over are on the gallery's own page. With too
 * few photos to fill it, they keep their own heights instead.
 * @param {object[]} photos up to 12 (every split is tried)
 * @param {readonly number[]} targets the rows' shapes
 * @returns {{ rows: WallRow[], shape: number | null }} `shape`: the whole wall's, or null when the rows set its height
 */
export function wallOf(photos, targets) {
  const shape = wallShape(targets);
  let best = null;
  for (const rows of splits(photos.map(tileShape), targets.length)) {
    const cut = offBy(wallShape(rows.map((row) => row.shape)), shape);
    if (cut > MOST_OFF) continue;
    const cost = cut ** 2 + RHYTHM * rows.reduce((sum, row, index) => sum + offBy(row.shape, targets[index]) ** 2, 0);
    if (!best || cost < best.cost) best = { cost, rows };
  }
  if (!best) return { rows: flowRows(photos, targets), shape: null };
  return { rows: best.rows.map((row) => ({ photos: photos.slice(row.from, row.end), shape: row.shape, full: true })), shape };
}

/**
 * Rows for as many photos as there are, each at its photos' own height and
 * near its turn's. A photo never moves once its row is full, so loading more
 * adds rows below without disturbing those above.
 * @param {object[]} photos
 * @param {readonly number[]} targets the rows' shapes, used in turn
 * @param {{ more?: boolean }} [options] `more`: others are still to be loaded, so an unfinished last row waits for them
 * @returns {WallRow[]}
 */
export function flowRows(photos, targets, { more = false } = {}) {
  const rows = [];
  let row = [];
  let sum = 0;
  const target = () => targets[rows.length % targets.length];

  for (const photo of photos) {
    const shape = tileShape(photo);
    if (row.length > 0 && offBy(sum, target()) < offBy(sum + shape, target())) {
      rows.push({ photos: row, shape: sum, full: true });
      row = [];
      sum = 0;
    }
    row.push(photo);
    sum += shape;
  }
  if (row.length === 0) return rows;

  if (sum >= target() * (more ? 1 : FULL_ENOUGH)) rows.push({ photos: row, shape: sum, full: true });
  else if (!more) rows.push({ photos: row, shape: target(), full: false });
  return rows;
}
