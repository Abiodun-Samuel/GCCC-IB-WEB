import {
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CirclePause,
  Contact,
  House,
  IdCard,
  Landmark,
  Mail,
  MailX,
  MapPin,
  MapPinned,
  MessageCircle,
  Phone,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge/Badge';
import { InfoRow } from '@/components/ui/InfoRow/InfoRow';
import { Panel } from '@/components/ui/Panel/Panel';
import { formatDateIn, formatDay } from '@/lib/format/format';
import { formatPhone } from '@/lib/format/phone';
import { addressLines } from '@/lib/format/address';
import { BouncedAddress } from './BouncedAddress';

const notGiven = (text = 'Not given') => <span className="text-ink-muted">{text}</span>;
const LINK = 'font-medium text-accent underline-offset-4 hover:underline';
const ROWS = 'flex flex-col gap-3.5';

/** How it was recorded, as the API words it (PersonWords); the old website never asked (phase Q item 5). */
const CONSENT_WORDS = Object.freeze({
  renewed: 'Agreed to be contacted again',
  old_site: 'Gave their details on the old website',
});

/** How their consent was recorded, as one line. */
function consentLine(consent, timeZone) {
  const agreed = CONSENT_WORDS[consent.method] ?? 'Agreed to be contacted';
  const recordedBy = consent.recorded_by ? `, recorded by ${consent.recorded_by.name}` : '';
  return `${agreed}${recordedBy} on ${formatDateIn(consent.at, timeZone)}`;
}

/**
 * What the banner and the Journey card don't say (2C item 13; design A):
 * someone stopped, since when and when they're back around (phase C), and
 * the notice for someone who declined; who added them; where and when a
 * first timer was reached (the form's date of visit is the Journey's first
 * visit); when a member was added; and their consent.
 * @param {{ person: object, timeZone: string }} props
 */
export function AboutCard({ person, timeZone }) {
  const member = person.membership === 'member';
  const reached = !member && person.source !== 'form';
  // The declined notice says when; other stops have the row.
  const stoppedSince = person.stop_status && person.stop_status !== 'declined_follow_up';

  return (
    <Panel icon={IdCard} title="About">
      <div className="flex flex-col gap-4">
        {person.stop_status === 'declined_follow_up' && (
          <p className="text-ui text-ink-muted">
            They declined follow-up on {formatDateIn(person.stopped_at, timeZone)}. Their follow-up can be
            resumed if they agree to be contacted again.
          </p>
        )}
        <dl className={ROWS}>
          {stoppedSince && (
            <InfoRow variant="chip" icon={CirclePause} term="Stopped since">
              {formatDateIn(person.stopped_at, timeZone)}
            </InfoRow>
          )}
          {person.stop_status && person.back_around_on && (
            <InfoRow variant="chip" icon={CalendarClock} term="Back around">
              {formatDay(person.back_around_on)}
            </InfoRow>
          )}
          {(person.added_by || !member) && (
            <InfoRow variant="chip" icon={UserPlus} term="Added by">
              {person.added_by?.name ?? 'The first-timer form'}
            </InfoRow>
          )}
          {reached && (
            <InfoRow variant="chip" icon={MapPinned} term="Where reached">
              {person.reached_place || notGiven()}
            </InfoRow>
          )}
          {reached && (
            <InfoRow variant="chip" icon={CalendarDays} term="Date reached">
              {formatDay(person.reached_on) || notGiven()}
            </InfoRow>
          )}
          {member && (
            <InfoRow variant="chip" icon={CalendarPlus} term="Added on">
              {formatDateIn(person.created_at, timeZone)}
            </InfoRow>
          )}
          <InfoRow variant="chip" icon={ShieldCheck} term="Consent">
            {consentLine(person.consent, timeZone)}
          </InfoRow>
        </dl>
      </div>
    </Panel>
  );
}

/**
 * How to reach them: phone, WhatsApp and email, each a link that starts the
 * call, chat or email. A member may have no phone (phase B). An address that
 * bounced for good says so (phase Q).
 * @param {{ person: object, countryCode: string, timeZone: string }} props
 */
export function ContactCard({ person, countryCode, timeZone }) {
  return (
    <Panel icon={Contact} title="Contact">
      <dl className={ROWS}>
        <InfoRow variant="chip" icon={Phone} term="Phone">
          {person.phone ? (
            <a href={`tel:${person.phone}`} className={LINK}>
              {formatPhone(person.phone, countryCode)}
            </a>
          ) : (
            notGiven()
          )}
        </InfoRow>
        <InfoRow variant="chip" icon={MessageCircle} term="WhatsApp">
          {person.whatsapp
            ? formatPhone(person.whatsapp, countryCode)
            : notGiven(person.phone ? 'Same as phone' : 'Not given')}
        </InfoRow>
        <InfoRow variant="chip" icon={Mail} term="Email">
          {person.email ? (
            <a href={`mailto:${person.email}`} className={LINK}>
              {person.email}
            </a>
          ) : (
            notGiven()
          )}
          {person.emails_stopped_at && (
            <span className="mt-1.5 flex">
              <Badge tone="warning" size="xs" icon={MailX}>
                Asked for no more emails
              </Badge>
            </span>
          )}
          {person.email_bounced_at && <BouncedAddress person={person} timeZone={timeZone} />}
        </InfoRow>
      </dl>
    </Panel>
  );
}

/**
 * Where they live (2C item 8): the street, then area, city and state, and
 * the nearest landmark for finding the house on a visit.
 * @param {{ person: object }} props
 */
export function AddressCard({ person }) {
  const lines = addressLines(person);

  return (
    <Panel icon={House} title="Address">
      <dl className={ROWS}>
        <InfoRow variant="chip" icon={MapPin} term="Address">
          {lines.length > 0
            ? lines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))
            : notGiven()}
        </InfoRow>
        <InfoRow variant="chip" icon={Landmark} term="Nearest landmark">
          {person.landmark || notGiven()}
        </InfoRow>
      </dl>
    </Panel>
  );
}
