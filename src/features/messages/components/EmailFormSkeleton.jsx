import { Card } from '@/components/ui/Card/Card';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';

/**
 * An email's form while it loads: each field's label over its control (with
 * a hint's line where the form has one), the editor, then the two buttons.
 * @param {{ fields: { hint?: boolean }[], className?: string }} props the fields above the editor, in order
 */
export function EmailFormSkeleton({ fields, className }) {
  return (
    <Card aria-hidden="true" data-email-form-skeleton="" className={className}>
      <div className="flex flex-col gap-5">
        {fields.map(({ hint = false }, index) => (
          <div key={index} data-skeleton-field="" className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-16" />
            <Skeleton control="md" className="w-full" />
            {hint && <Skeleton className="h-3 w-48" />}
          </div>
        ))}
        <div data-skeleton-field="" className="flex flex-col gap-1.5">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-52 w-full" />
        </div>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Skeleton control="md" className="w-full sm:w-20" />
          <Skeleton control="md" className="w-full sm:w-32" />
        </div>
      </div>
    </Card>
  );
}
