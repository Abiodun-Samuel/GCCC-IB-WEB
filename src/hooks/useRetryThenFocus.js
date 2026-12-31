import { useEffect, useRef } from 'react';

/**
 * "Try again" for a query whose error alert is replaced by its content on
 * success: `retry` refetches, and once the data is back, focus moves to
 * `target` (the content), so it doesn't drop to the page with the button.
 * @param {import('@tanstack/react-query').UseQueryResult} query
 * @returns {{ target: import('react').RefObject<HTMLElement | null>, retry: () => void }}
 */
export function useRetryThenFocus(query) {
  const target = useRef(null);
  const pending = useRef(false);

  useEffect(() => {
    if (pending.current && query.isSuccess) {
      pending.current = false;
      target.current?.focus();
    }
  });

  const retry = () => {
    pending.current = true;
    query.refetch();
  };

  return { target, retry };
}
