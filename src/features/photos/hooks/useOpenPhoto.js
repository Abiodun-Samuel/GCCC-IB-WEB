import { useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

/**
 * Which photo is open, kept in the address (`?photo=`), so a photo can be
 * shared, a reload keeps it, and Back (a phone's too) closes it. Opening adds
 * one step to the browser's history; moving between photos adds none.
 * @returns {{ openId: string | null, open: (id: string) => void, show: (id: string) => void, close: () => void }}
 */
export function useOpenPhoto() {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const openId = params.get('photo');
  // The photo being closed: going back takes a moment, and a second Escape meanwhile mustn't go back again.
  const closing = useRef(null);

  const go = (id, options) => {
    const next = new URLSearchParams(location.search);
    if (id) next.set('photo', id);
    else next.delete('photo');
    navigate({ search: next.toString(), hash: location.hash }, { preventScrollReset: true, ...options });
  };

  return {
    openId,
    open: (id) => {
      closing.current = null;
      go(id, { state: { openedHere: true } });
    },
    show: (id) => {
      if (closing.current === null) go(id, { replace: true, state: location.state });
    },
    close: () => {
      if (closing.current === openId) return;
      closing.current = openId;
      // Arrived at the photo itself (a shared link): there's no page before it to go back to.
      if (location.state?.openedHere) navigate(-1);
      else go(null, { replace: true });
    },
  };
}
