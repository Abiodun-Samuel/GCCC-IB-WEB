import { Skeleton } from '../Skeleton/Skeleton';
import { AuthCard } from './AuthCard';

/**
 * An emailed link's question while the link is checked ("Stop these
 * emails?"): the card with its heading line, words and button.
 * @param {{ title: string }} props
 */
export function AuthQuestionSkeleton({ title }) {
  return (
    <AuthCard title={title}>
      <div aria-hidden="true" className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        <Skeleton control="md" className="w-full" />
      </div>
    </AuthCard>
  );
}
