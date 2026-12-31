import {
  BadgeCheck,
  BellRing,
  Cake,
  CircleSlash,
  Download,
  Ellipsis,
  MessageCircle,
  MessageSquarePlus,
  MessageSquareText,
  PenLine,
  Pencil,
  Phone,
  RotateCcw,
  Trash,
  UserRoundCog,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button, buttonClasses } from '@/components/ui/Button/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { DropdownMenu } from '@/components/ui/DropdownMenu/DropdownMenu';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { cn } from '@/lib/cn';
import { whatsAppUrl } from '@/lib/format/phoneLinks';
import { useStatusWords } from '../api/useFollowUpStatuses';
import { useDeletePerson, useDownloadPersonData } from '../api/usePeople';
import { composeBirthday, composeTo } from '../utils/recipients';
import { EditPersonDialog } from './EditPersonDialog';
import { IntegrateDialog } from './IntegrateDialog';
import { ReassignDialog } from './ReassignDialog';
import { RemindDialog } from './RemindDialog';
import { ResumeDialog } from './ResumeDialog';
import { SendMessageDialog, messageChannels } from './SendMessageDialog';
import { STOP_LOOKS } from './StatusBadge';
import { StopDialog } from './StopDialog';
import { listPathOf, personPath } from '../utils/paths';

// On phones (design A, 2026-12-22): Record what happened across the banner, the other actions as
// tiles three to a row, their icon over their words. Only below 768px, so from there each keeps
// its Button look; the `[&>span]` parts reach the words a Button wraps in a span.
/** The first action's place on a phone: the whole row. */
export const ACTION_WIDE = 'max-md:basis-full';
/** Every other action's place on a phone: a third of a row, icon over words. */
export const ACTION_TILE =
  'max-md:flex-1 max-md:basis-[28%] max-md:flex-col max-md:gap-1 max-md:px-1 max-md:py-2.5 max-md:text-ui max-md:[&>span]:flex-col max-md:[&>span]:gap-1';
const OUTLINE = cn(buttonClasses('feature-outline', 'md'), ACTION_TILE);

/**
 * The person page's actions (2C item 18), in its banner's Actions group (design A): the
 * everyday ones as buttons (Record what happened, WhatsApp, Call, Edit), on a
 * phone as tiles (ACTION_TILE), the rest under More in titled groups
 * (Manage, Follow-up, Data, Delete). Built only from what the API says the
 * viewer may do (`person.can`; the API checks again). Follow-up offers each
 * of the church's stop reasons in use that they can take, in its order and
 * words ("Just visiting" only for a first timer; phases C and M), after
 * "Send a reminder" to whoever follows them up (owner, 2026-12-21; once a
 * day, then "Reminded today by …"), or
 * "Resume follow-up" once stopped, after "Make a member" for a leader with a
 * first timer (phase C). Someone who declined follow-up
 * gets no WhatsApp, Call or Message: they're contacted again only after
 * fresh consent. Message (round C2, spec 18.8) sends one by WhatsApp
 * from the member's phone, or opens the email composer (2C item 1) for
 * someone with an address who hasn't asked for no more emails; for someone
 * with a birthday, More offers a birthday message the same ways (phase B,
 * spec 17.3: birthdays are greeted by hand), and for someone an email can
 * reach, their own email for their next birthday (phase Q).
 * @param {{ person: object, countryCode: string, timeZone: string, onRecord: () => void }} props
 */
export function PersonActionBar({ person, countryCode, timeZone, onRecord }) {
  const navigate = useNavigate();
  const toast = useToast();
  const deletePerson = useDeletePerson(person.id);
  const downloadData = useDownloadPersonData(person);
  const words = useStatusWords();
  // Which dialog is open: 'edit', 'reassign', 'integrate', 'resume', 'delete', 'message', 'birthday', or a stop reason's key.
  const [open, setOpen] = useState(null);
  const close = () => setOpen(null);
  const { can } = person;
  const isStopped = Boolean(person.stop_status);
  // Only declining follow-up stops the church reaching them; other stops pause follow-up (phase C).
  const reachable = person.stop_status !== 'declined_follow_up';
  // Not to an address that bounced for good (phase Q): the email would be skipped.
  const emailable =
    can.email && Boolean(person.email) && reachable && !person.emails_stopped_at && !person.email_bounced_at;
  // The ways the viewer may message them (round C2): WhatsApp or email.
  const channels = can.email && reachable ? messageChannels(person, emailable) : [];
  const stops = words.stopReasons.filter(
    (reason) => person.membership === 'first_timer' || !reason.rules.first_timers_only,
  );
  const stopping = open ? words.reason(open) : null;
  // A member may have no phone (phase B), or only a WhatsApp number.
  const whatsappNumber = person.whatsapp ?? person.phone;

  const download = () =>
    downloadData.mutate(undefined, { onError: (error) => toast.error(errorMessage(error)) });
  const item = (id, label, icon, tone) => ({
    id,
    label,
    icon,
    tone,
    onAction: () => (id === 'download' ? download() : setOpen(id)),
  });
  // One reminder a day (owner, 2026-12-21): once sent, the row says who sent it, and can't be chosen.
  const remindItem = person.reminded_today
    ? {
        ...item('remind', `Reminded today by ${person.reminded_today.by?.name ?? 'someone'}`, BellRing),
        disabled: true,
      }
    : item('remind', 'Send a reminder', BellRing);
  const sections = [
    {
      id: 'message',
      title: 'Message',
      items: [
        ...(channels.length > 0 && person.birthday ? [item('birthday', 'Send birthday message', Cake)] : []),
        // Their own email for their next birthday, in place of the general greeting (phase Q).
        ...(emailable && person.birthday
          ? [
              {
                id: 'birthday-email',
                label: 'Personal birthday email',
                icon: PenLine,
                onAction: () =>
                  navigate(`/dashboard/birthdays/${person.id}`, { state: { from: personPath(person) } }),
              },
            ]
          : []),
      ],
    },
    {
      id: 'manage',
      title: 'Manage',
      items: can.reassign ? [item('reassign', 'Reassign', UserRoundCog)] : [],
    },
    {
      id: 'follow-up',
      title: 'Follow-up',
      items: [
        ...(can.remind ? [remindItem] : []),
        ...(can.integrate ? [item('integrate', 'Make a member', BadgeCheck)] : []),
        ...(isStopped
          ? can.resume
            ? [item('resume', 'Resume follow-up', RotateCcw)]
            : []
          : can.stop
            ? stops.map((reason) =>
                item(reason.key, reason.label, STOP_LOOKS[reason.key]?.icon ?? CircleSlash),
              )
            : []),
      ],
    },
    {
      id: 'data',
      title: 'Data',
      items: can.download_data ? [item('download', 'Download PDF', Download)] : [],
    },
    {
      id: 'danger',
      title: 'Delete',
      items: can.delete ? [item('delete', 'Delete permanently', Trash, 'danger')] : [],
    },
  ];
  const hasMore = sections.some((section) => section.items.length > 0);

  const remove = async () => {
    try {
      await deletePerson.mutateAsync(person.first_name);
    } catch (error) {
      toast.error(errorMessage(error));
      throw error; // keeps the dialog open
    }
    toast.success(`${person.name} deleted.`);
    navigate(listPathOf(person));
  };

  return (
    <>
      {can.update && (
        <Button variant="feature" className={ACTION_WIDE} onClick={onRecord}>
          <MessageSquarePlus className="size-4" aria-hidden="true" />
          Record what happened
        </Button>
      )}
      {reachable && whatsappNumber && (
        <a href={whatsAppUrl(whatsappNumber)} target="_blank" rel="noopener noreferrer" className={OUTLINE}>
          <MessageCircle className="size-4" aria-hidden="true" />
          WhatsApp
        </a>
      )}
      {reachable && person.phone && (
        <a href={`tel:${person.phone}`} className={OUTLINE}>
          <Phone className="size-4" aria-hidden="true" />
          Call
        </a>
      )}
      {channels.length > 0 && (
        <Button variant="feature-outline" className={ACTION_TILE} onClick={() => setOpen('message')}>
          <MessageSquareText className="size-4" aria-hidden="true" />
          Message
        </Button>
      )}
      {can.edit && (
        <Button variant="feature-outline" className={ACTION_TILE} onClick={() => setOpen('edit')}>
          <Pencil className="size-4" aria-hidden="true" />
          Edit
        </Button>
      )}
      {hasMore && (
        <DropdownMenu
          trigger={
            <>
              <Ellipsis className="size-4" aria-hidden="true" />
              More
            </>
          }
          sections={sections}
          triggerClassName={OUTLINE}
        />
      )}
      {open === 'edit' && (
        <EditPersonDialog person={person} countryCode={countryCode} timeZone={timeZone} onClose={close} />
      )}
      {open === 'reassign' && <ReassignDialog person={person} onClose={close} />}
      {stopping && <StopDialog person={person} reason={stopping} timeZone={timeZone} onClose={close} />}
      {open === 'resume' && <ResumeDialog person={person} onClose={close} />}
      {open === 'integrate' && <IntegrateDialog person={person} onClose={close} />}
      {open === 'remind' && <RemindDialog person={person} onClose={close} />}
      {(open === 'message' || open === 'birthday') && (
        <SendMessageDialog
          person={person}
          channels={channels}
          purpose={open === 'birthday' ? 'birthday' : null}
          onEmail={() => (open === 'birthday' ? composeBirthday : composeTo)(navigate, [person])}
          onClose={close}
        />
      )}
      <ConfirmDialog
        isOpen={open === 'delete'}
        onOpenChange={(isOpen) => !isOpen && close()}
        title={`Delete ${person.name} for good?`}
        message="Everything about them goes, including their timeline. This can’t be undone."
        confirmLabel="Delete"
        tone="danger"
        confirmationText={person.first_name}
        onConfirm={remove}
      />
    </>
  );
}
