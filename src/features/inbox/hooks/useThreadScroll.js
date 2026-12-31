import { useLayoutEffect, useRef, useState } from 'react';

/** How close to the end (in pixels) still counts as reading the newest messages. */
const NEAR_END = 80;

/**
 * Keeps a conversation's scroll place: it opens at the newest message,
 * follows new ones while the reader is at the end (or sent one), and stays
 * on the same message when older ones are added above.
 * @param {{ id: string, mine: boolean }[] | undefined} messages oldest first; none while they load
 * @returns {{ ref: import('react').RefObject<HTMLDivElement | null>, onScroll: () => void, atEnd: boolean, toEnd: () => void }}
 *   `ref` and `onScroll` for the scrolling element; `atEnd`, whether the
 *   newest messages are on screen; `toEnd` goes to them
 */
export function useThreadScroll(messages) {
  const ref = useRef(null);
  const [atEnd, setAtEnd] = useState(true);
  const shown = useRef({ first: undefined, last: undefined, height: 0 });

  useLayoutEffect(() => {
    const log = ref.current;
    if (!log || !messages) return;
    const first = messages[0]?.id;
    const last = messages.at(-1);
    const before = shown.current;

    if (last?.id !== before.last) {
      if (atEnd || last?.mine) log.scrollTop = log.scrollHeight;
    } else if (first !== before.first) {
      log.scrollTop += log.scrollHeight - before.height;
    }
    shown.current = { first, last: last?.id, height: log.scrollHeight };
  }, [messages, atEnd]);

  const onScroll = () => {
    const log = ref.current;
    setAtEnd(log.scrollHeight - log.scrollTop - log.clientHeight < NEAR_END);
  };

  const toEnd = () => {
    const log = ref.current;
    log.scrollTop = log.scrollHeight;
    setAtEnd(true);
    // The button that asked goes away: the keyboard stays with the messages.
    log.focus({ preventScroll: true });
  };

  return { ref, onScroll, atEnd, toEnd };
}
