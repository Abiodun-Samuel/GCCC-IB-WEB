/**
 * A tab's words and how many are in it: the number for the eye, "Testimonies,
 * 1 open" for a screen reader. One inline span, so the tab's flex layout
 * doesn't split its name. On the chosen (filled) tab its colours turn over. No number at 0, or while it isn't known.
 * @param {{ label: string, count?: number, noun: string }} props `noun` follows the number when read aloud ("open", "unread")
 */
export function TabLabel({ label, count = 0, noun }) {
  return (
    <span>
      {label}
      {count > 0 && (
        <>
          <span className="sr-only">{`, ${count} ${noun}`}</span>
          <span aria-hidden="true" className="ml-2 inline-block rounded-full bg-accent-soft px-1.5 text-micro font-bold text-accent group-data-[selected]:bg-on-action group-data-[selected]:text-action">
            {count}
          </span>
        </>
      )}
    </span>
  );
}
