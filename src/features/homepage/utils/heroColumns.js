const COLUMNS = 3;

/** The narrowest and widest a hero tile gets: past these a photo is cut to fit. */
const NARROWEST = 2 / 3;
const WIDEST = 1.6;

/**
 * How tall a column must be, in its own widths, to fill the hero's frame at
 * every screen size: its photos go by twice, and half of it passing must leave no gap.
 */
const TALL_ENOUGH = 4.8;

/**
 * A photo's tile in the hero, wide for its height: the photo's own shape, unless it's very wide or very tall.
 * @param {{ width: number, height: number }} photo
 */
export const heroShape = ({ width, height }) => Math.min(WIDEST, Math.max(NARROWEST, width / height));

/** The photos again and again until they're a column's height. */
function filled(photos) {
  const column = [];
  let height = 0;
  while (height < TALL_ENOUGH) {
    for (const photo of photos) {
      column.push(photo);
      height += 1 / heroShape(photo);
    }
  }
  return column;
}

/**
 * The hero's three columns: a third of the photos each, in order (or one
 * each in turn when there are fewer than three), repeated where they
 * wouldn't fill the frame.
 * @template {{ width: number, height: number }} T
 * @param {T[]} photos at least one
 * @returns {T[][]}
 */
export function heroColumns(photos) {
  return Array.from({ length: COLUMNS }, (_, column) => {
    const third = photos.slice(Math.round((column * photos.length) / COLUMNS), Math.round(((column + 1) * photos.length) / COLUMNS));
    return filled(photos.length < COLUMNS ? [photos[column % photos.length]] : third);
  });
}
