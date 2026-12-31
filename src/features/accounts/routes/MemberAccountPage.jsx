import {
  CalendarPlus,
  HeartHandshake,
  IdCard,
  KeyRound,
  LogIn,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
  VenusAndMars,
} from 'lucide-react';
import { useParams } from 'react-router';
import { GENDERS, managesAccount, ROLE_LABELS, runsChurch, useSession } from '@/app/session';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { InfoRow } from '@/components/ui/InfoRow/InfoRow';
import { PageBanner, PageBannerSkeleton } from '@/components/ui/PageBanner/PageBanner';
import { Panel } from '@/components/ui/Panel/Panel';
import { FormSkeleton, InfoCardSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { NotFoundState } from '@/components/ui/NotFoundState/NotFoundState';
import { MEMBERS_PATH, usePerson } from '@/features/people';
import { isApiError } from '@/lib/api/errors';
import { couldNotLoad } from '@/lib/api/queries';
import { formatDateIn, formatDateTime } from '@/lib/format/format';
import { formatPhone } from '@/lib/format/phone';
import { useAccount } from '../api/useAccounts';
import { AccountForm } from '../components/AccountForm';
import { AccountStatusBadge } from '../components/AccountStatusBadge';
import { ProfileCard } from '../components/ProfileCard';
import { ACTION_WIDTHS, SignInActions } from '../components/SignInActions';

const GENDER_LABELS = Object.fromEntries(GENDERS.map(({ value, label }) => [value, label]));
/** Details beside Profile from 1280px (details two thirds), stacked below. */
const LAYOUT = 'grid items-start gap-6 xl:grid-cols-3';
const SUBTITLE = 'Sign-in';
/** The page's column: the banner and each part under it, spaced as on a person's page (design A). */
const PAGE = 'flex flex-col gap-6';


/** The sign-in banner's four facts (design A), shared with its skeleton. */
const FACTS = Object.freeze([
  { key: 'email', icon: Mail, term: 'Email' },
  { key: 'role', icon: ShieldCheck, term: 'Role' },
  { key: 'last_sign_in', icon: LogIn, term: 'Last signed in' },
  { key: 'added', icon: CalendarPlus, term: 'Added on' },
]);

function factValue(key, account, timeZone) {
  switch (key) {
    case 'email':
      return account.email;
    case 'role':
      return ROLE_LABELS[account.role] ?? account.role;
    case 'last_sign_in':
      return formatDateTime(account.last_sign_in_at, timeZone) || 'Never';
    default:
      return formatDateIn(account.created_at, timeZone);
  }
}

/** What a Follow-up leader sees: everything, read-only, a chip per row. */
function AccountDetails({ account, countryCode }) {
  return (
    <dl className="flex flex-col gap-3.5">
      <InfoRow variant="chip" icon={Mail} term="Email">
        {account.email}
      </InfoRow>
      <InfoRow variant="chip" icon={Phone} term="Phone">
        {formatPhone(account.phone, countryCode) || 'None'}
      </InfoRow>
      <InfoRow variant="chip" icon={VenusAndMars} term="Gender">
        {GENDER_LABELS[account.gender] ?? 'Not given'}
      </InfoRow>
      <InfoRow variant="chip" icon={ShieldCheck} term="Role">
        {ROLE_LABELS[account.role] ?? account.role}
      </InfoRow>
      <InfoRow variant="chip" icon={HeartHandshake} term="Gets new first timers">
        {account.in_follow_up ? (account.receives_first_timers ? 'On' : 'Off') : 'Not in the Follow-up unit'}
      </InfoRow>
    </dl>
  );
}

/**
 * The page while the account loads, in its shape: the banner (their name and
 * status come with their person already, so the buttons are known), the
 * Details form or list, and Profile.
 */
function MemberAccountSkeleton({ me, signIn, name, back }) {
  const editable = managesAccount(me, signIn);
  return (
    <div className={PAGE}>
      <PageBannerSkeleton
        title={name ?? SUBTITLE}
        subtitle={SUBTITLE}
        icon={KeyRound}
        labels={1}
        actions={editable ? (ACTION_WIDTHS[signIn?.status] ?? ACTION_WIDTHS.active) : []}
        facts={FACTS}
        back={back}
      />
      <div className={LAYOUT}>
        <div className="xl:col-span-2">
          {editable ? (
            <div aria-hidden="true">
              <Panel icon={IdCard} title="Details">
                {/* AccountForm: the names side by side, then four fields and the switch's row, then Save. */}
                <div className="flex flex-col gap-5">
                  <FormSkeleton fields={2} columns={2} button={false} />
                  <FormSkeleton fields={5} />
                </div>
              </Panel>
            </div>
          ) : (
            <InfoCardSkeleton title="Details" icon={IdCard} variant="chip" rows={5} />
          )}
        </div>
        <InfoCardSkeleton title="Profile" icon={UserRound} variant="chip" rows={4} />
      </div>
    </div>
  );
}

/**
 * How a member signs in (phase O, was the Glory Team's account page), under
 * their page: `/dashboard/members/:id/account`, `:id` being the member's. A
 * super admin edits any account; an admin edits members and sees the other
 * admins read-only (phase A); Follow-up leaders see it read-only. Deleting
 * the account erases their person with it (DeleteAccount), so it's back to Members.
 */
export function MemberAccountPage() {
  const { me } = useSession();
  const { id } = useParams();
  const person = usePerson(id);
  const accountId = person.data?.account?.id;
  const account = useAccount(accountId);
  const isAdmin = runsChurch(me);
  const personPath = `${MEMBERS_PATH}/${id}`;
  const back = { to: personPath, label: person.data?.name ?? 'their page' };

  if (isApiError(person.error) && person.error.status === 404) {
    return (
      <NotFoundState
        icon={UserRound}
        title="Person not found"
        description="They may have been deleted, or they aren’t shared with you."
        action={{ to: MEMBERS_PATH, label: 'Back to Members' }}
      />
    );
  }
  if (person.data && !accountId) {
    return (
      <NotFoundState
        icon={KeyRound}
        title={`${person.data.name} doesn’t sign in`}
        description="Invite them to sign in from Members if they need to."
        action={{ to: personPath, label: `Back to ${person.data.name}` }}
      />
    );
  }
  if (isApiError(account.error) && account.error.status === 404) {
    return (
      <NotFoundState
        icon={UserRound}
        title="Account not found"
        description="It may have been removed."
        action={{ to: personPath, label: `Back to ${back.label}` }}
      />
    );
  }
  if (couldNotLoad(person)) return <ErrorState error={person.error} onRetry={() => person.refetch()} />;
  if (person.isPending || account.isPending) {
    return (
      <MemberAccountSkeleton me={me} signIn={person.data?.account} name={person.data?.name} back={back} />
    );
  }
  if (couldNotLoad(account)) return <ErrorState error={account.error} onRetry={() => account.refetch()} />;

  const data = account.data;
  const canEdit = managesAccount(me, data);
  const timeZone = me.church.timezone;

  return (
    <div className={PAGE}>
      <PageBanner
        title={data.name}
        subtitle={SUBTITLE}
        icon={KeyRound}
        labels={<AccountStatusBadge status={data.status} size="md" />}
        actions={canEdit && <SignInActions account={data} />}
        facts={FACTS.map((fact) => ({ ...fact, value: factValue(fact.key, data, timeZone) }))}
        back={back}
      />
      <div data-testid="account-detail" className={LAYOUT}>
        <Panel icon={IdCard} title="Details" className="xl:col-span-2">
          {canEdit ? (
            <AccountForm key={data.id} account={data} countryCode={me.church.country_code} />
          ) : (
            <AccountDetails account={data} countryCode={me.church.country_code} />
          )}
        </Panel>
        <ProfileCard
          account={data}
          countryCode={me.church.country_code}
          unitPath={isAdmin ? (unitId) => `/dashboard/units/${unitId}` : undefined}
        />
      </div>
    </div>
  );
}
