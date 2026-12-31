import { Card } from '@/components/ui/Card/Card';
import { FormSection } from '@/components/ui/FormSection/FormSection';
import { FormSkeleton, Skeleton } from '@/components/ui/Skeleton/Skeleton';

/**
 * One part of the event form as a card (phase Q item 6): its titled group of fields.
 * @param {{ title: string, icon: import('react').ComponentType, description?: React.ReactNode, columns?: 1 | 2, children: React.ReactNode }} props
 */
export function EditorCard({ title, icon, description, columns = 1, children }) {
  return (
    <Card>
      <FormSection title={title} icon={icon} description={description} columns={columns}>
        {children}
      </FormSection>
    </Card>
  );
}

/**
 * A card of the event form while the event loads: its icon and title, then its fields in its grid.
 * @param {{ fields: number, columns?: 1 | 2 }} props
 */
export function EditorCardSkeleton({ fields, columns = 1 }) {
  return (
    <Card aria-hidden="true" data-editor-card-skeleton="">
      <div className="mb-5 flex items-center gap-3">
        <Skeleton className="size-9 shrink-0 rounded-full" />
        <Skeleton className="h-5 w-36" />
      </div>
      <FormSkeleton fields={fields} columns={columns} button={false} />
    </Card>
  );
}
