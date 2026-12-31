/**
 * Whether to show a query's error instead of its content: only when it
 * failed with nothing to show. A background refresh that fails keeps the
 * page (and any unsaved form edits) on screen; TanStack keeps the old data.
 * @param {{ isError: boolean, data: unknown }} query
 */
export const couldNotLoad = (query) => query.isError && query.data === undefined;

/**
 * The next page of a paginated list, while there is one (an infinite query's `getNextPageParam`).
 * @param {{ meta: { current_page: number, last_page: number } }} last the last page loaded
 */
export const nextPage = (last) => (last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined);
