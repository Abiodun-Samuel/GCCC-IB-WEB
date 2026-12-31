/**
 * The photos' order once some are dropped beside another, the moved ones
 * keeping their own order. The other may be one of them: they gather there.
 * Works on the whole section's ids, so a filtered list (one album) moves its
 * photos among all the others too.
 * @param {string[]} ids the section's photos, first to last
 * @param {Iterable<string>} moving
 * @param {string} target
 * @param {'before' | 'after'} place
 * @returns {string[]} the same array when nothing moves
 */
export function movedBeside(ids, moving, target, place) {
  const moved = new Set(moving);
  const stays = (id) => !moved.has(id);
  const gap = ids.indexOf(target) + (place === 'after' ? 1 : 0);
  const order = [...ids.slice(0, gap).filter(stays), ...ids.filter((id) => moved.has(id)), ...ids.slice(gap).filter(stays)];
  return order.every((id, index) => id === ids[index]) ? ids : order;
}

/**
 * The photos' order with some brought to the front (new photos go last, and the homepage shows the first).
 * @param {string[]} ids
 * @param {Iterable<string>} moving
 */
export function movedToStart(ids, moving) {
  const moved = new Set(moving);
  return [...ids.filter((id) => moved.has(id)), ...ids.filter((id) => !moved.has(id))];
}
