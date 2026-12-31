/**
 * A public form's field that people never see: bots fill it in, and what
 * they send is dropped by the server. Register it as `website`.
 * @param {{ registration: object }} props `registration` is `register('website')`
 */
export function Honeypot({ registration }) {
  return (
    <div aria-hidden="true" className="sr-only">
      <label>
        Website
        <input type="text" tabIndex={-1} autoComplete="off" {...registration} />
      </label>
    </div>
  );
}
