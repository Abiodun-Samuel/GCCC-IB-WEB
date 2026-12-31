/**
 * Google's map of where the church is (ADR 0039), in the night sky's colours.
 * It fills its place: put it in a `relative` box with a height.
 * @param {{ name: string, src: string }} props the church's name; `mapEmbedUrl` from churchFacts
 */
export function ChurchMap({ name, src }) {
  return (
    <iframe
      title={`Where ${name} is, on Google Maps`}
      src={src}
      className="absolute inset-0 size-full border-0"
      style={{ filter: 'invert(90%) hue-rotate(175deg) saturate(0.80) brightness(0.70)' }}
      allowFullScreen
      loading="lazy"
      // The app's own policy (security.md): Google learns the site, not the page.
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
}
