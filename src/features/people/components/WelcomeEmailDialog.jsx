import { useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { ResultDialog } from '@/components/ui/ResultDialog/ResultDialog';
import { useToast } from '@/components/ui/Toast/Toast';
import { useSkipReasons } from '@/features/messages';
import { errorMessage } from '@/lib/api/errorMessage';
import { formatCount, plural } from '@/lib/format/format';
import { useSendWelcomeEmails } from '../api/useWelcome';

const NONE = { sending: [], skipped: [] };
const firstTimers = (count) => plural(count, 'first timer', 'first timers');

/** What's asked: who gets it, and how many of those ticked don't. */
function asking(people, ticked) {
  const left = ticked - people.length;
  return {
    title: people.length === 1 ? `Send ${people[0].name} the welcome email?` : `Send the welcome email to ${firstTimers(people.length)}?`,
    leftOut: left > 0 && `${formatCount(left)} of the ${formatCount(ticked)} you ticked can’t get it: they’ve been welcomed already, or have no email address that works.`,
  };
}

/**
 * Sends first timers their welcome email as it is (ADR 0061), once checked:
 * from a row's menu or for those ticked. When some weren't sent it, it says
 * who and why; `onSent` comes once that's closed.
 * @param {{ people: { id: string, name: string }[], ticked?: number, isOpen: boolean, onClose: () => void, onSent?: () => void }} props
 *   `people` are those who can get it, of the `ticked`
 */
export function WelcomeEmailDialog({ people, ticked = people.length, isOpen, onClose, onSent }) {
  const send = useSendWelcomeEmails();
  const toast = useToast();
  const reasons = useSkipReasons();
  const [result, setResult] = useState(null);
  const { title, leftOut } = asking(people, ticked);
  const { sending, skipped } = result ?? NONE;

  const confirm = async () => {
    let answer;
    try {
      answer = await send.mutateAsync(people.map((person) => person.id));
    } catch (error) {
      toast.error(errorMessage(error));
      throw error; // keeps the question open
    }
    if (answer.skipped.length > 0) return setResult(answer);
    toast.success(answer.sending.length === 1 ? `Welcome email on its way to ${answer.sending[0].name}.` : `Welcome emails on their way to ${firstTimers(answer.sending.length)}.`);
    onSent?.();
  };
  const closeResult = () => {
    setResult(null);
    onSent?.();
  };

  return (
    <>
      <ConfirmDialog
        title={title}
        message={
          <div className="flex flex-col gap-3">
            <p>The church’s welcome for how they came goes to their email address, and shows on their timeline as sent by you. Nobody gets it twice.</p>
            {leftOut && <p>{leftOut}</p>}
          </div>
        }
        confirmLabel="Send welcome"
        isOpen={isOpen}
        onOpenChange={(open) => !open && onClose()}
        onConfirm={confirm}
      />
      <ResultDialog
        title={sending.length === 0 ? 'No welcome email sent' : `Welcome emails on their way to ${firstTimers(sending.length)}`}
        groups={[
          { title: 'Not sent', items: skipped.map((person) => ({ ...person, note: reasons[person.why] ?? person.why })) },
          { title: 'On their way', items: sending },
        ]}
        isOpen={result !== null}
        onClose={closeResult}
      />
    </>
  );
}
