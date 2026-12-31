import { Cake, HandHeart, Mail, Users } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { runsChurch, useSession } from '@/app/session';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { Link } from '@/components/ui/Link/Link';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { RadioGroup } from '@/components/ui/RadioGroup/RadioGroup';
import { FIRST_TIMERS_PATH, MEMBERS_PATH } from '@/features/people';
import { AudienceField } from '../components/AudienceField';
import { ByHandComposer } from '../components/ByHandComposer';
import { MessageComposer } from '../components/MessageComposer';
import { useAudience } from '../hooks/useAudience';
import { CHANNELS } from '../utils/labels';

/** The page's words for a message, and for a welcome or a birthday message (phase B). */
const WORDS = {
  message: {
    title: 'New message',
    icon: Mail,
    description: 'One email to each person, from your church, with replies going to the church’s email.',
    empty: 'Choose who to email',
    how: 'On First timers or Members, tick the people to email and pick Send email, or open someone and pick Email.',
  },
  welcome: {
    title: 'Send a welcome',
    icon: HandHeart,
    description: 'Their welcome by email, one to each person, from your church. Edit it as you like; once it’s sent, they show as welcomed.',
    empty: 'Choose who to welcome',
    how: 'On First timers, tick the people waiting for their welcome and pick Send welcome, or open someone and pick Edit and email.',
  },
  birthday: {
    title: 'Send a birthday message',
    icon: Cake,
    description: 'One email to each person, from your church. Start from the birthday greeting and add your own words.',
    empty: 'Choose who to greet',
    how: 'Open someone with a birthday and pick Send birthday message under More.',
  },
};
/** The purposes a message may have (the API's MessagePurpose); any other `?purpose=` is a plain message. */
const PURPOSES = new Set(['welcome', 'birthday']);
/** How a message can go from here. A welcome goes by email: its WhatsApp is on the person's page. */
const CHANNEL_OPTIONS = ['email', 'whatsapp'].map((value) => ({ value, label: CHANNELS[value].label }));
const BY_HAND_DESCRIPTION = 'Write it once, then send it to each person from your own phone and tick them off.';

/**
 * Write an email to the people chosen on First timers, Members or a person's page (2C
 * item 1, spec 8): start from a template or write it, see it as the first
 * person will, then send it now or at a set day and time (the church's).
 * They arrive in the navigation's state as `{ recipients: { id, name,
 * first_name, has_email?, has_account? }[] }`, which the browser keeps
 * across a reload. `?purpose=welcome` sends their welcome (phase B, spec
 * 17.1) and `?purpose=birthday` a birthday message (spec 17.3), starting
 * from `?template=` (a template kind) when given. Any but a welcome can go
 * by WhatsApp instead (round C2, spec 18.8): a checklist the writer
 * sends from their own phone. An admin can email everyone or a group instead
 * (phase Q, ADR 0049), from the page itself or `?audience=` and `?unit=`, or
 * a list of addresses they type or upload (ADR 0064).
 */
export function NewMessagePage() {
  const { me } = useSession();
  const location = useLocation();
  const [params] = useSearchParams();
  const purpose = PURPOSES.has(params.get('purpose')) ? params.get('purpose') : null;
  const words = WORDS[purpose ?? 'message'];
  const [recipients, setRecipients] = useState(() => location.state?.recipients ?? []);
  const [channel, setChannel] = useState('email');
  const hasPeople = recipients.length > 0;
  // A welcome and a birthday message go to the people chosen (the API refuses a group).
  const toGroups = purpose === null && runsChurch(me);
  const audience = useAudience({ kind: params.get('audience'), unitId: params.get('unit'), hasPeople, enabled: toGroups });
  // By hand goes to people, one by one; a group or a list of emails (ADR 0064) is always an email.
  const toPeople = hasPeople && audience.group === null && audience.list === null;
  const byHand = channel !== 'email' && toPeople;

  const remove = (id) => setRecipients((current) => current.filter((person) => person.id !== id));
  const choice = (
    <>
      {toGroups && <AudienceField audience={audience} hasPeople={hasPeople} />}
      {purpose !== 'welcome' && toPeople && (
        <RadioGroup label="Send by" orientation="horizontal" options={CHANNEL_OPTIONS} value={channel} onChange={setChannel} />
      )}
    </>
  );
  const composing = { recipients, onRemove: remove, startKind: purpose ? params.get('template') : null, purpose, choice };

  return (
    <>
      <PageHeader
        title={words.title}
        icon={words.icon}
        back={{ to: '/dashboard/messages', label: 'Messages' }}
        description={byHand ? BY_HAND_DESCRIPTION : words.description}
      />
      {!hasPeople && !toGroups ? (
        <EmptyState
          icon={Users}
          title={words.empty}
          description={words.how}
          action={
            <div className="flex flex-wrap gap-2">
              <Link to={FIRST_TIMERS_PATH} variant="button">
                Go to First timers
              </Link>
              {purpose !== 'welcome' && (
                <Link to={MEMBERS_PATH} variant="button" buttonVariant="secondary">
                  Go to Members
                </Link>
              )}
            </div>
          }
        />
      ) : byHand ? (
        <ByHandComposer {...composing} />
      ) : (
        <MessageComposer audience={toGroups ? audience : null} {...composing} />
      )}
    </>
  );
}
