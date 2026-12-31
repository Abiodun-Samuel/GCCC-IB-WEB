/**
 * The soft blue light on a dark feature banner (Nurvimo's upsell banner): a
 * glow from the top right and a blurred circle low on the right. Decoration,
 * drawn under the content: put it first inside a `relative isolate
 * overflow-hidden` box on the feature colour (FeatureBanner, a person's banner).
 */
export function FeatureGlow() {
  return (
    <>
      <span
        data-glow=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_90%_at_100%_0%,rgb(17_155_214/0.3),transparent_70%)]"
      />
      <span
        data-glow=""
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -bottom-24 -z-10 size-72 rounded-full bg-primary-500/10 blur-3xl"
      />
    </>
  );
}
