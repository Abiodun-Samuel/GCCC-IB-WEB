const ALL = 'all';
const NO_ALBUM = 'none';
const HIDDEN = 'hidden';
const UNDESCRIBED = 'undescribed';

/** Every photo: what a section starts with. */
export const ALL_PHOTOS = ALL;

/** The choices that aren't an album, with which photos each keeps. */
const KEEPS = {
  [ALL]: () => true,
  [NO_ALBUM]: (photo) => photo.album_id === null,
  [HIDDEN]: (photo) => photo.hidden,
  [UNDESCRIBED]: (photo) => !photo.description,
};

const inAlbum = (id) => (photo) => photo.album_id === id;

/**
 * The photos a choice of "Show" keeps, in their order.
 * @param {object[]} photos
 * @param {string} show an album's id, or one of the choices above
 */
export const shownPhotos = (photos, show) => photos.filter(KEEPS[show] ?? inAlbum(show));

/**
 * What can be shown, each with how many: every photo, each album and (in the
 * gallery) those in none, the hidden ones, and those needing a description.
 * Only the first, uncounted, while the photos load.
 * @param {object[] | null} photos
 * @param {{ id: string, name: string }[]} albums none outside the gallery
 * @returns {{ value: string, label: string }[]}
 */
export function showOptions(photos, albums) {
  if (!photos) return [{ value: ALL, label: 'All photos' }];
  const option = (value, words) => ({ value, label: `${words} (${shownPhotos(photos, value).length})` });
  return [
    option(ALL, 'All photos'),
    ...albums.map(({ id, name }) => option(id, name)),
    ...(albums.length > 0 ? [option(NO_ALBUM, 'Not in an album')] : []),
    option(HIDDEN, 'Hidden'),
    option(UNDESCRIBED, 'Needs a description'),
  ];
}
