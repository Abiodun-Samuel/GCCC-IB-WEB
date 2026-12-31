import { ExternalLink, KeyRound, Mail, Send, UserRoundPlus, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { managesAccount, runsChurch, seesAccounts, useSession } from '@/app/session';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { useToast } from '@/components/ui/Toast/Toast';
import { InviteAccountDialog, useResendInvitation } from '@/features/accounts';
import { AddToUnitDialog } from '@/features/units';
import { errorMessage } from '@/lib/api/errorMessage';
import { MEMBERS_PATH, personPath } from '../utils/paths';
import { composeTo } from '../utils/recipients';

/**
 * A Members row's actions (phase O): open them, email them, and how they
 * sign in: its details for those who see accounts, resend a waiting
 * invitation for whoever looks after the account, or invite a member who
 * doesn't sign in yet (admins). Admins also add them to a unit (ADR 0061). `listPath` is where their page's back link returns to.
 * @param {{ member: object, listPath: string }} props
 */
export function MemberRowActions({ member, listPath }) {
  const { me } = useSession();
  const navigate = useNavigate();
  const toast = useToast();
  const { account } = member;
  const resend = useResendInvitation(account?.id);
  const [inviting, setInviting] = useState(false);
  const [joining, setJoining] = useState(false);
  const items = [
    {
      id: 'open',
      label: 'Open',
      icon: ExternalLink,
      onAction: () =>
        navigate(personPath({ ...member, membership: 'member' }), { state: { from: listPath } }),
    },
    member.can?.email &&
      member.email && {
        id: 'email',
        label: 'Send email',
        icon: Mail,
        onAction: () => composeTo(navigate, [member]),
      },
    runsChurch(me) && {
      id: 'unit',
      label: 'Add to a unit',
      icon: UsersRound,
      onAction: () => setJoining(true),
    },
    seesAccounts(me) &&
      account && {
        id: 'sign-in',
        label: 'Sign-in details',
        icon: KeyRound,
        onAction: () => navigate(`${MEMBERS_PATH}/${member.id}/account`),
      },
    account?.status === 'invited' &&
      managesAccount(me, account) && {
        id: 'resend',
        label: 'Resend invitation',
        icon: Send,
        onAction: () =>
          resend.mutate(undefined, {
            onSuccess: () => toast.success(`Invitation sent again to ${member.email}`),
            onError: (error) => toast.error(errorMessage(error)),
          }),
      },
    runsChurch(me) &&
      !member.has_account && {
        id: 'invite',
        label: 'Invite to sign in',
        icon: UserRoundPlus,
        onAction: () => setInviting(true),
      },
  ].filter(Boolean);

  return (
    <>
      <RowActions label={`Actions for ${member.name}`} items={items} />
      <AddToUnitDialog people={[member]} isOpen={joining} onClose={() => setJoining(false)} />
      {inviting && (
        <InviteAccountDialog
          countryCode={me.church.country_code}
          person={member}
          isOpen
          onOpenChange={(open) => !open && setInviting(false)}
        />
      )}
    </>
  );
}
