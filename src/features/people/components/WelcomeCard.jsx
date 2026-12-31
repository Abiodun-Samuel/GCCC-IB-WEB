import { HandHeart, Mail, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button, buttonClasses } from '@/components/ui/Button/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { StatusStrip } from '@/components/ui/StatusStrip/StatusStrip';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { couldNotLoad } from '@/lib/api/queries';
import { cn } from '@/lib/cn';
import { formatDateIn } from '@/lib/format/format';
import { useSendWelcome, useWelcome } from '../api/useWelcome';
import { composeWelcome } from '../utils/recipients';
import { whatsAppUrl } from '@/lib/format/phoneLinks';

/** Words beside buttons while it loads: at least 16rem before the buttons wrap below them (react.md). */
const ROW = 'flex flex-wrap items-center gap-x-4 gap-y-3';
const WORDS = 'flex min-w-0 grow basis-64 flex-col gap-1';

/** One line for a welcome that went: how, by whom, and the day. */
function welcomedLine(welcome, timeZone) {
  const by = welcome.welcomed_by ? ` by ${welcome.welcomed_by.name}` : '';
  const day = formatDateIn(welcome.welcomed_at, timeZone);
  const how =
    welcome.status === 'emailed'
      ? `Welcome email sent${by}`
      : `Welcomed by WhatsApp${by}`;
  return day ? `${how}, ${day}` : how;
}

/**
 * Not welcomed yet, on an amber strip: the ways to send it, then "Did you
 * send it?" for WhatsApp. By email, it opens in the composer to edit first
 * (phase B, spec 17.1).
 */
function Waiting({ person, welcome }) {
  const toast = useToast();
  const navigate = useNavigate();
  const send = useSendWelcome(person.id);
  const [asking, setAsking] = useState(false);

  const canSend = welcome.can.mark && welcome.text;
  const buttons = canSend && (
    <div className="flex flex-wrap gap-2.5">
      <a
        href={whatsAppUrl(person.whatsapp ?? person.phone, welcome.text)}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClasses('secondary', 'md')}
        onClick={() => setAsking(true)}
      >
        <MessageCircle className="size-4" aria-hidden="true" />
        WhatsApp
      </a>
      {welcome.can.email && (
        <Button variant="secondary" onClick={() => composeWelcome(navigate, [person])}>
          <Mail className="size-4" aria-hidden="true" />
          Edit and email
        </Button>
      )}
    </div>
  );

  return (
    <>
      <StatusStrip label="Welcome" tone="warning" icon={HandHeart} title="Not welcomed yet" action={buttons}>
        {welcome.status === 'email_failed' && <p>The welcome email couldn’t be sent.</p>}
        {canSend && (
          <p>
            {welcome.can.email
              ? 'Edit the welcome and email it, or send it from your phone: WhatsApp opens with the words written in. Then say you sent it.'
              : 'Send the welcome from your phone: WhatsApp opens with the words written in. Then say you sent it.'}
          </p>
        )}
      </StatusStrip>
      <ConfirmDialog
        isOpen={asking}
        onOpenChange={setAsking}
        title="Did you send it?"
        message={`Say yes once your WhatsApp message to ${person.first_name} has gone. They’ll show as welcomed.`}
        confirmLabel="Yes"
        cancelLabel="No"
        onConfirm={() =>
          send.mutateAsync().then(
            () => toast.success('Marked as welcomed'),
            (error) => {
              toast.error(errorMessage(error));
              throw error;
            },
          )
        }
      />
    </>
  );
}

/**
 * A first timer's welcome (2E, ADR 0023), a strip at the top of their page
 * (design A): "Not welcomed yet" on an amber edge, with WhatsApp (and the
 * email to edit and send when it can go), or one line on a green
 * edge saying how they were welcomed.
 * The person's page waits for the welcome's first answer, so the loading
 * shape shows only while it's tried again after failing to load.
 * @param {{ person: { id: string, name: string, first_name: string, phone: string, whatsapp: string | null, source: string, email: string | null, has_account: boolean }, timeZone: string }} props
 */
export function WelcomeCard({ person, timeZone }) {
  const welcome = useWelcome(person.id);

  if (welcome.isPending) {
    return (
      <StatusStrip label="Welcome" icon={HandHeart}>
        <div aria-hidden="true" className={ROW}>
          <div className={WORDS}>
            <span className="flex h-5 items-center">
              <Skeleton className="h-3.5 w-36" data-skeleton-line="" />
            </span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Skeleton control="md" className="w-32" data-skeleton-button="" />
            <Skeleton control="md" className="w-24" data-skeleton-button="" />
          </div>
        </div>
      </StatusStrip>
    );
  }
  if (couldNotLoad(welcome)) {
    return (
      <StatusStrip label="Welcome" icon={HandHeart}>
        <div className={ROW}>
          <p className={cn(WORDS, 'text-ui text-ink-muted')}>We couldn’t load the welcome.</p>
          <Button
            size="sm"
            variant="secondary"
            loading={welcome.isFetching}
            onClick={() => welcome.refetch()}
          >
            Try again
          </Button>
        </div>
      </StatusStrip>
    );
  }
  const { status } = welcome.data;
  if (status === 'pending' || status === 'email_failed')
    return <Waiting person={person} welcome={welcome.data} />;
  if (status === 'sending') {
    return (
      <StatusStrip label="Welcome" tone="info" icon={HandHeart}>
        The welcome email is on its way.
      </StatusStrip>
    );
  }
  return (
    <StatusStrip label="Welcome" tone="success" icon={HandHeart}>
      {welcomedLine(welcome.data, timeZone)}
    </StatusStrip>
  );
}
