import { Alert } from '@/components/ui/Alert/Alert';
import { Button } from '@/components/ui/Button/Button';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { COUNT_BOX, WillGetIt } from './WillGetIt';

/**
 * How many of those chosen will get an email, and why the others won't,
 * before anything goes: while it's counted, and when it can't be.
 * @param {{ count: import('@tanstack/react-query').UseQueryResult, of: 'group' | 'groups' }} props `of` as WillGetIt's
 */
export function AudienceCount({ count, of }) {
  if (count.isError) {
    return (
      <Alert
        variant="error"
        action={
          <Button variant="secondary" size="sm" onClick={() => count.refetch()} loading={count.isFetching}>
            Try again
          </Button>
        }
      >
        We couldn’t count who will get it.
      </Alert>
    );
  }
  if (!count.isSuccess) {
    return (
      <div className={COUNT_BOX} role="status" aria-label="Counting who will get it">
        <Skeleton className="my-0.5 h-4 w-44" />
        <Skeleton className="mt-2 h-3 w-full max-w-sm" />
      </div>
    );
  }

  return <WillGetIt count={count.data} of={of} />;
}
