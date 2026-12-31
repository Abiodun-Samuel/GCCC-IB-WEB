import { AtSign, Church, PenLine, Reply, Send } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { InfoRow } from '@/components/ui/InfoRow/InfoRow';
import { Link } from '@/components/ui/Link/Link';
import { InfoCardSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { useServerEmailSettings } from '../api/useEmailSettings';
import { SERVICES } from '../utils/connection';
import { EmailConnectionDialog } from './EmailConnectionDialog';

const CHURCH_DETAILS = '/dashboard/settings/church';

/** Where a fact is changed, under its value. */
function ChangedOn({ children }) {
  return <span className="block text-caption text-ink-muted">{children}</span>;
}

const onChurchDetails = (
  <ChangedOn>
    Change it on <Link to={CHURCH_DETAILS}>Church details</Link>.
  </ChangedOn>
);

/** Changing what email goes through, or going back to the server's settings after a check (super admins). */
function ConnectionActions({ settings }) {
  const toast = useToast();
  const useServer = useServerEmailSettings();
  const [open, setOpen] = useState(null);

  const goBack = async () => {
    try {
      await useServer.mutateAsync();
    } catch (error) {
      toast.error(errorMessage(error));
      throw error; // keeps the check open
    }
    toast.success('The church’s email goes by the server’s settings now.');
  };

  return (
    <div className="mt-5 flex flex-wrap gap-3 border-t border-line pt-4">
      <Button onClick={() => setOpen('change')}>Change service or address</Button>
      {settings.source === 'app' && (
        <Button variant="secondary" onClick={() => setOpen('server')}>
          Use the server’s settings
        </Button>
      )}
      {open === 'change' && <EmailConnectionDialog settings={settings} onClose={() => setOpen(null)} />}
      <ConfirmDialog
        isOpen={open === 'server'}
        onOpenChange={(isOpen) => !isOpen && setOpen(null)}
        title="Use the server’s settings?"
        message="Emails go through the server’s own service and address again, and the details saved here are deleted. A test email goes to you first: if it isn’t accepted, nothing changes."
        confirmLabel="Test and use them"
        onConfirm={goBack}
      />
    </div>
  );
}

/**
 * How the church's email is set up (phase S, ADR 0055), each fact with where
 * it's changed: here by a super admin (ADR 0059), or on Church details.
 * @param {{ settings: { service: string, source: 'app' | 'server', sender_address: string, sender_name: string, replies_to: string | null, signed_by: string, can_change: boolean } }} props
 */
export function EmailSetupFacts({ settings }) {
  const setWhere = (
    <ChangedOn>
      {settings.source === 'app' ? 'Set in the app.' : 'Set on the server.'}
      {!settings.can_change && ' A super admin can change it here.'}
    </ChangedOn>
  );

  return (
    <Card>
      <dl className="flex flex-col gap-3.5">
        <InfoRow variant="chip" icon={Send} term="Sent through">
          {SERVICES[settings.service] ?? 'Another mail server'}
          {setWhere}
        </InfoRow>
        <InfoRow variant="chip" icon={AtSign} term="Sender’s address">
          {settings.sender_address}
          {setWhere}
        </InfoRow>
        <InfoRow variant="chip" icon={Church} term="Sender’s name">
          {settings.sender_name}
          {onChurchDetails}
        </InfoRow>
        <InfoRow variant="chip" icon={Reply} term="Replies go to">
          {settings.replies_to ?? (
            <>
              Nowhere yet: add the church’s email on <Link to={CHURCH_DETAILS}>Church details</Link>.
            </>
          )}
          {settings.replies_to && onChurchDetails}
        </InfoRow>
        <InfoRow variant="chip" icon={PenLine} term="Signed by">
          {settings.signed_by}
          {onChurchDetails}
        </InfoRow>
      </dl>
      {settings.can_change && <ConnectionActions settings={settings} />}
    </Card>
  );
}

/** The facts while they load: the same card, a chip row each. */
export function EmailSetupFactsSkeleton() {
  return <InfoCardSkeleton rows={5} variant="chip" />;
}
