/**
 * The places on the website photos go (the API's PhotoSection), in the
 * dashboard's order, with what each does.
 */
export const SECTIONS = Object.freeze([
  {
    id: 'gallery',
    label: 'Gallery',
    phrase: 'The gallery',
    about: 'The homepage shows the first 12, and the gallery’s own page shows them all.',
    empty: { title: 'No gallery photos yet', words: 'The gallery shows on the homepage once there’s a photo in it.' },
  },
  {
    id: 'about',
    label: 'About',
    phrase: 'The About section',
    about: 'These take turns beside the words about the church.',
    empty: { title: 'No About photos yet', words: 'Until there are, the homepage shows the church’s logo in their place.' },
  },
  {
    id: 'hero',
    label: 'Hero',
    phrase: 'The hero',
    about: 'These move slowly beside the welcome at the top of the homepage. Upright photos of people suit it best.',
    empty: { title: 'No hero photos yet', words: 'Until there are, the homepage shows the church’s logo in their place.' },
  },
]);

/** What a card, its buttons and its menu call a photo: its description, or its place while it has none. */
export const photoName = (photo, index) => photo.description ?? `Photo ${index + 1}, no description`;

/** The longest album name the server takes. */
export const ALBUM_NAME_MAX = 60;
