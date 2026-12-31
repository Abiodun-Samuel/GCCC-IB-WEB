import { useSearchParams } from 'react-router';

/**
 * Whether a page should open its "add" dialog because it was reached with
 * `?new=1` (from the header's + New menu). `close` removes the parameter in
 * place, so going back or reloading doesn't reopen the dialog.
 * @param {boolean} enabled whether the viewer may add here (a Follow-up leader on the Glory Team may not)
 * @returns {[open: boolean, close: () => void]}
 */
export function useNewParam(enabled) {
  const [params, setParams] = useSearchParams();
  const open = enabled && params.get('new') === '1';

  const close = () =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete('new');
        return next;
      },
      { replace: true },
    );

  return [open, close];
}
