import { AtSign, Gauge, Link2, MailX, Server } from 'lucide-react';
import { useState } from 'react';
import { isSuperAdmin, useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { CopyField } from '@/components/ui/CopyField/CopyField';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { InfoRow } from '@/components/ui/InfoRow/InfoRow';
import { Link } from '@/components/ui/Link/Link';
import { SettingsSection } from '@/components/ui/SettingsSection/SettingsSection';
import { InfoCardSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { couldNotLoad } from '@/lib/api/queries';
import { formatCount } from '@/lib/format/format';
import { useNewsletterMailbox, useRemoveNewsletterMailbox } from '../api/useNewsletterMailbox';
import { SIGN_UP_PATH } from '../utils/paths';
import { DeadAddressesCard, DeadAddressesCardSkeleton } from './DeadAddressesCard';
import { MailboxDialog } from './MailboxDialog';

/** Adding, changing or removing the mailbox (super admins). */
function MailboxActions({ mailbox }) {
  const toast = useToast();
  const remove = useRemoveNewsletterMailbox();
  const [open, setOpen] = useState(null);
  const close = () => setOpen(null);
  const isSet = mailbox.address !== null;

  const confirm = async () => {
    try {
      await remove.mutateAsync();
    } catch (error) {
      toast.error(errorMessage(error));
      throw error; // keeps the check open
    }
    toast.success('Mailbox removed. Newsletters wait until there’s another.');
  };

  return (
    <div className="mt-5 flex flex-wrap gap-3 border-t border-line pt-4">
      <Button onClick={() => setOpen('change')}>{isSet ? 'Change the mailbox' : 'Add the mailbox'}</Button>
      {isSet && (
        <Button variant="secondary" onClick={() => setOpen('remove')}>
          Remove
        </Button>
      )}
      {open === 'change' && <MailboxDialog mailbox={mailbox} onClose={close} />}
      <ConfirmDialog
        title="Remove the newsletter’s mailbox?"
        message="Its details are deleted here, and no newsletter goes out until you add another. The mailbox itself stays with your web host."
        confirmLabel="Remove the mailbox"
        tone="danger"
        onConfirm={confirm}
        isOpen={open === 'remove'}
        onOpenChange={(isOpen) => !isOpen && close()}
      />
    </div>
  );
}

/** Where newsletters come from: an admin sees it, a super admin (`own`) sees its server too and changes it. */
function MailboxCard({ overview, own }) {
  const { address, daily_limit: limit, left_today: left } = overview;
  // A copy of the app that only writes emails down has an address to show and no mailbox of its own.
  const shown = own ? own.address : address;

  return (
    <Card>
      <dl className="flex flex-col gap-3.5">
        <InfoRow variant="chip" icon={AtSign} term="Newsletters come from">
          {shown ?? 'No mailbox yet, so they can be written but not sent.'}
        </InfoRow>
        {own?.host && (
          <InfoRow variant="chip" icon={Server} term="Mail server">
            {own.host}, port {own.port}
          </InfoRow>
        )}
        <InfoRow variant="chip" icon={Gauge} term="Most emails">
          {`${formatCount(limit)} in any 24 hours. ${formatCount(left)} left just now.`}
        </InfoRow>
      </dl>
      {own ? <MailboxActions mailbox={own} /> : <p className="mt-5 border-t border-line pt-4 text-ui text-ink-muted">Only a super admin can change this.</p>}
    </Card>
  );
}

/**
 * The newsletter's settings (ADR 0067), on its own page and under Settings
 * (ADR 0069): the mailbox it leaves from, which is never the church's email,
 * how many may go a day, finding addresses that don't work, and the sign-up's link.
 * @param {{ overview: object }} props the page's query
 */
export function NewsletterSettings({ overview }) {
  const { me } = useSession();
  const superAdmin = isSuperAdmin(me);
  const own = useNewsletterMailbox({ enabled: superAdmin });
  const parts = superAdmin ? [overview, own] : [overview];
  const failed = parts.find(couldNotLoad);

  const loading = parts.some((part) => part.isPending);

  const mailbox = () => {
    if (failed) return <ErrorState error={failed.error} onRetry={() => failed.refetch()} />;
    if (loading) return <InfoCardSkeleton rows={superAdmin ? 3 : 2} variant="chip" />;
    return <MailboxCard overview={overview.data.mailbox} own={superAdmin ? own.data : null} />;
  };
  const deadAddresses = () => {
    if (loading) return <DeadAddressesCardSkeleton />;
    const { address, reports } = superAdmin ? own.data : overview.data.mailbox;
    return <DeadAddressesCard address={address} reports={reports} canChange={superAdmin} />;
  };

  return (
    <div className="flex flex-col gap-8">
      <SettingsSection
        title="The newsletter’s mailbox"
        icon={AtSign}
        description={
          <>
            Newsletters leave through Hostinger, from a mailbox of their own. Every other email, such as a sign-in code, goes through ZeptoMail, so newsletters never hold it up: see{' '}
            <Link to="/dashboard/settings/email">Email settings</Link>.
          </>
        }
      >
        {mailbox()}
      </SettingsSection>
      {/* The mailbox's part above says when they can't load, and tries again. */}
      {!failed && (
        <SettingsSection
          title="Addresses that don’t work"
          icon={MailX}
          description="Newsletters that can’t be delivered come back to their mailbox. The app can look for them there every 15 minutes, and stop emailing addresses that don’t exist any more. It never sends from the mailbox this way, or changes anything in it."
        >
          {deadAddresses()}
        </SettingsSection>
      )}
      <SettingsSection title="Signing up" icon={Link2} description="Opens the newsletter’s section on your website. Share it anywhere.">
        <Card>
          <CopyField label="Sign-up link" value={`${window.location.origin}${SIGN_UP_PATH}`} />
        </Card>
      </SettingsSection>
    </div>
  );
}
