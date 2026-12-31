import { Link2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { FormField } from '@/components/ui/FormField/FormField';
import { Input } from '@/components/ui/Input/Input';
import { Panel } from '@/components/ui/Panel/Panel';
import { FormSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { useJoinLink, useReplaceJoinLink } from '../api/useJoinRequests';
import { couldNotLoad } from '@/lib/api/queries';

/**
 * The church's join link to share, with "Copy link" and "Replace link" (the
 * old one stops working at once). Joining is the admin's (ADR 0022).
 */
export function JoinLinkCard() {
  const toast = useToast();
  const link = useJoinLink();
  const replace = useReplaceJoinLink();
  const [confirming, setConfirming] = useState(false);
  const url = link.data?.url;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied');
    } catch {
      toast.error('Couldn’t copy the link. Select it and copy it yourself.');
    }
  };

  let body;
  if (link.isPending) body = <FormSkeleton fields={1} />;
  else if (couldNotLoad(link)) body = <ErrorState error={link.error} onRetry={() => link.refetch()} />;
  else
    body = (
      <div className="flex flex-col gap-4">
        {url ? (
          <FormField label="Join link">
            {(field) => (
              <Input
                id={field.inputId}
                aria-describedby={field.describedBy}
                value={url}
                readOnly
                onFocus={(event) => event.target.select()}
              />
            )}
          </FormField>
        ) : (
          <p className="text-ui text-ink-muted">There’s no join link yet.</p>
        )}
        <div className="flex flex-wrap gap-3">
          {url && <Button onClick={copy}>Copy link</Button>}
          <Button variant="secondary" onClick={() => setConfirming(true)}>
            {url ? 'Replace link' : 'Create a link'}
          </Button>
        </div>
      </div>
    );

  return (
    <Panel
      icon={Link2}
      title="Join link"
      description="People who open this link can ask to join. You approve each request below."
    >
      {body}
      <ConfirmDialog
        isOpen={confirming}
        onOpenChange={setConfirming}
        title="Replace the join link?"
        message="The current link will stop working at once. Anyone you shared it with will need the new one."
        confirmLabel="Replace link"
        tone="danger"
        onConfirm={async () => {
          try {
            await replace.mutateAsync();
            toast.success('New link ready to share');
          } catch (error) {
            toast.error(errorMessage(error));
          }
        }}
      />
    </Panel>
  );
}
