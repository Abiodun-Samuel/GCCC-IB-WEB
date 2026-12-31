import { Card } from '@/components/ui/Card/Card';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { Switch } from '@/components/ui/Switch/Switch';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { couldNotLoad } from '@/lib/api/queries';
import { useEmailChoices, useSaveEmailChoices } from '../api/useEmailChoices';

const ROW = 'flex flex-col gap-1 border-t border-line pt-4 first:border-t-0 first:pt-0';
const ROWS = 5;

/**
 * Which kinds of email someone gets (phase E, spec 11), each with a
 * switch. Emails about security and their own account always come, and the
 * bell keeps everything whatever they turn off.
 */
export function EmailChoices() {
  const toast = useToast();
  const choices = useEmailChoices();
  const save = useSaveEmailChoices();

  const toggle = (category, on) => {
    const off = choices.data.filter((choice) => (choice.category === category ? !on : !choice.on)).map((choice) => choice.category);
    save.mutate(off, {
      onSuccess: () => toast.success('Email choices saved'),
      onError: (error) => toast.error(errorMessage(error)),
    });
  };

  let rows;
  if (choices.isPending)
    rows = Array.from({ length: ROWS }, (_, index) => (
      <div key={index} data-skeleton-row="" aria-hidden="true" className={ROW}>
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-3.5 w-64 max-w-full" />
      </div>
    ));
  else if (couldNotLoad(choices)) rows = <ErrorState error={choices.error} onRetry={() => choices.refetch()} />;
  else
    rows = choices.data.map((choice) => (
      <div key={choice.category} className={ROW}>
        <Switch label={choice.label} isSelected={choice.on} isDisabled={save.isPending} onChange={(on) => toggle(choice.category, on)} />
        <p className="text-caption text-ink-muted">{choice.description}</p>
      </div>
    ));

  return (
    <Card>
      <div className="flex flex-col gap-4">
        {rows}
        <p className="border-t border-line pt-4 text-caption text-ink-muted">
          Emails about signing in and about your own account always come. The bell always keeps them all.
        </p>
      </div>
    </Card>
  );
}
