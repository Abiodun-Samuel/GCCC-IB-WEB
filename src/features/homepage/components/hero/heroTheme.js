// The GCCC Hangout 2026 page's palette and shapes, for the homepage hero
// (phase H). Built on the church's blue (#0998d5); components read these as
// bg-(--hg-*) / text-(--hg-*). Headlines are Poppins, the app's own face
// (owner, 2026-12-11: "use poppins instead").
//   brand   – links, icons, selected states; dark enough for white text (AA)
//   action  – primary buttons: brand blue on light, sky blue on dark
//   tint    – pale blue panels and icon tiles
export const HERO_THEME = [
  '[--hg-bg:#f4f8fc] [--hg-surface:#ffffff] [--hg-ink:#0a2540] [--hg-muted:#526a82] [--hg-line:#dde9f3]',
  '[--hg-brand:#066b9a] [--hg-tint:#e6f3fc] [--hg-action:#0779ad] [--hg-on-action:#ffffff]',
  'dark:[--hg-bg:#04111d] dark:[--hg-surface:#0a1d2e] dark:[--hg-ink:#e6f1fa] dark:[--hg-muted:#93acc2]',
  'dark:[--hg-line:#17334b] dark:[--hg-brand:#38b6f0] dark:[--hg-tint:#0e2a40] dark:[--hg-action:#38b6f0] dark:[--hg-on-action:#04111d]',
].join(' ');

/** Headline type. */
export const DISPLAY = 'tracking-[-0.035em]';

export const CONTAINER = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8';
