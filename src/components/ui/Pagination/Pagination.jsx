import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../Button/Button';

/**
 * Previous / Next for a paginated list (Laravel's `meta`). Hidden when there
 * is only one page.
 * @param {{ meta: { current_page: number, last_page: number }, onPageChange: (page: number) => void }} props
 */
export function Pagination({ meta, onPageChange }) {
  const { current_page: current, last_page: last } = meta;
  if (!last || last <= 1) return null;

  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-between gap-3">
      <Button variant="secondary" size="sm" onClick={() => onPageChange(current - 1)} disabled={current <= 1} aria-label="Previous page">
        <ChevronLeft className="size-4" aria-hidden="true" />
        Previous
      </Button>
      <p className="text-ui text-ink-muted">
        Page {current} of {last}
      </p>
      <Button variant="secondary" size="sm" onClick={() => onPageChange(current + 1)} disabled={current >= last} aria-label="Next page">
        Next
        <ChevronRight className="size-4" aria-hidden="true" />
      </Button>
    </nav>
  );
}
