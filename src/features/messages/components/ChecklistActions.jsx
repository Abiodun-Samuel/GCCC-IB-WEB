import { MessageCircle } from 'lucide-react';
import { Button, buttonClasses } from '@/components/ui/Button/Button';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { whatsAppUrl } from '@/lib/format/phoneLinks';
import { useTickRecipient } from '../api/useMessages';
import { useSkipReasons } from '../hooks/useSkipReasons';

/**
 * A checklist row still to send by hand (round C2, spec 18.8): open
 * WhatsApp with the words for that person, then say it went or skip it.
 * "Sent" is checked again on the server; someone who declined follow-up
 * since is skipped instead, and the toast says why. A row that can't go any
 * more (no words or number: the table says why) can only be skipped.
 * @param {{ message: { id: string }, row: { id: string, person: { name: string } | null, words: string | null, phone: string | null } }} props
 */
export function ChecklistActions({ message, row }) {
  const toast = useToast();
  const tick = useTickRecipient();
  const reasons = useSkipReasons();
  const name = row.person?.name ?? 'someone no longer in the list';
  const reachable = Boolean(row.words && row.phone);

  const mark = (action) =>
    tick.mutate(
      { messageId: message.id, recipientId: row.id, action },
      {
        onSuccess: (saved) => {
          const now = saved.recipients?.find((each) => each.id === row.id);
          if (action === 'skip') toast.success(`Skipped ${name}`);
          else if (now?.status === 'skipped') toast.error(`Not sent to ${name}: ${reasons[now.skip_reason]?.toLowerCase() ?? 'skipped'}.`);
          else toast.success(`Marked sent to ${name}`);
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    );

  return (
    <div className="flex flex-wrap items-center gap-2">
      {reachable && (
        <>
          <a
            href={whatsAppUrl(row.phone, row.words)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`WhatsApp ${name}`}
            className={buttonClasses('secondary', 'sm')}
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            WhatsApp
          </a>
          <Button size="sm" onClick={() => mark('sent')} loading={tick.isPending && tick.variables?.action === 'sent'} disabled={tick.isPending} aria-label={`Mark sent to ${name}`}>
            Sent
          </Button>
        </>
      )}
      <Button size="sm" variant="ghost" onClick={() => mark('skip')} loading={tick.isPending && tick.variables?.action === 'skip'} disabled={tick.isPending} aria-label={`Skip ${name}`}>
        Skip
      </Button>
    </div>
  );
}
