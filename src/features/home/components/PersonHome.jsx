import { Cake, Contact, KeyRound, Mail, Phone, UserRound, UsersRound } from 'lucide-react';
import { Greeting } from '@/components/ui/Greeting/Greeting';
import { InfoRow } from '@/components/ui/InfoRow/InfoRow';
import { Link } from '@/components/ui/Link/Link';
import { Panel } from '@/components/ui/Panel/Panel';
import { UpcomingEventsPanel } from '@/features/events';
import { ReachOutPanel } from '@/features/forms';
import { SermonsCarouselPanel } from '@/features/sermons';
import { VerseOfTheDayPanel } from '@/features/verses';
import { MEMBERSHIP_LABELS } from '@/features/people';
import { formatBirthday } from '@/lib/format/format';
import { formatPhone } from '@/lib/format/phone';
import { JourneyPanel } from './JourneyPanel';
import { NextServicePanel } from './NextServicePanel';

const PROFILE = '/dashboard/profile';
const notGiven = <span className="text-ink-muted">Not given</span>;

/**
 * Home for a first timer or a plain member (phase B): the greeting, a first
 * timer's journey and who follows them up, the next service, the upcoming events (phase J), Reach out (the church's forms, phase I), their own details with where to update them, and
 * how they sign in with where to change the password. They have no people,
 * units or church counts.
 * @param {{
 *   account: { name: string, first_name?: string, email: string, phone: string | null, birthday: { day: number, month: number } | null },
 *   membership: 'first_timer' | 'member',
 *   church: { name: string, country_code: string },
 *   firstName: string,
 * }} props
 */
export function PersonHome({ account, membership, church, firstName }) {
  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      <div data-home-top="" className="flex flex-col gap-6">
        <Greeting firstName={firstName} subtitle={membership === 'first_timer' ? `We’re glad you came to ${church.name}.` : `Here’s what’s on at ${church.name}.`} />
        <VerseOfTheDayPanel />
      </div>
      {membership === 'first_timer' && <JourneyPanel />}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <NextServicePanel />
      </div>
      <SermonsCarouselPanel />
      <UpcomingEventsPanel />
      <ReachOutPanel />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel
          icon={Contact}
          title="Your details"
          footer={
            <Link to={PROFILE} className="text-ui">
              Update your details
            </Link>
          }
        >
          <dl className="flex flex-col gap-3.5">
            <InfoRow icon={UserRound} term="Name">
              {account.name}
            </InfoRow>
            <InfoRow icon={Mail} term="Email">
              {account.email}
            </InfoRow>
            <InfoRow icon={Phone} term="Phone">
              {account.phone ? formatPhone(account.phone, church.country_code) : notGiven}
            </InfoRow>
            <InfoRow icon={Cake} term="Birthday">
              {account.birthday ? formatBirthday(account.birthday) : notGiven}
            </InfoRow>
            <InfoRow icon={UsersRound} term="In the church">
              {MEMBERSHIP_LABELS[membership] ?? membership}
            </InfoRow>
          </dl>
        </Panel>
        <Panel
          icon={KeyRound}
          title="Signing in"
          footer={
            <Link to={PROFILE} className="text-ui">
              Change password
            </Link>
          }
        >
          <p className="text-ui text-ink-muted">
            You sign in with your email, {account.email}, and your own password.
          </p>
        </Panel>
      </div>
    </div>
  );
}
