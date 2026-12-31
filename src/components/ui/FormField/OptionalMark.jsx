/**
 * " (optional)" after the label of a field that needs no answer, quieter
 * than the label. It's part of the label, so screen readers say it too. The
 * space stays outside the span: accessible names trim each element's text.
 */
export function OptionalMark() {
  return (
    <>
      {' '}
      <span className="font-normal text-ink-muted">(optional)</span>
    </>
  );
}
