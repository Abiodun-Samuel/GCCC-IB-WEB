/**
 * One label and value row in a details list (`<dl>`): stacked on phones,
 * side by side from 640px.
 * @param {{ term: string, children: React.ReactNode }} props
 */
export function DetailRow({ term, children }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
      <dt className="text-ui text-ink-muted sm:w-40 sm:shrink-0">{term}</dt>
      <dd className="min-w-0 text-ui text-ink wrap-break-word">{children}</dd>
    </div>
  );
}
