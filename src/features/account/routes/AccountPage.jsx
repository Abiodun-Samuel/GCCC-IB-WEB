import { Bell, Camera, CircleUserRound, IdCard, KeyRound, LogOut, Mail, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { ROLE_LABELS, SigningOutOverlay, useSession, useSignOut } from '@/app/session';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { SettingsSection } from '@/components/ui/SettingsSection/SettingsSection';
import { AvatarField } from '../components/AvatarField';
import { ChurchEmails } from '../components/ChurchEmails';
import { EmailChoices } from '../components/EmailChoices';
import { PasswordForm } from '../components/PasswordForm';
import { ProfileForm } from '../components/ProfileForm';
import { UnitsList } from '../components/UnitsList';

function SignOutCard() {
  const { signingOut, signOut } = useSignOut();
  const [confirming, setConfirming] = useState(false);

  return (
    <Card>
      {signingOut && <SigningOutOverlay />}
      <Card.Body className="flex flex-col gap-4">
        <p>Lost a phone, or signed in somewhere you shouldn’t stay signed in? Sign out everywhere.</p>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => signOut()}>
            Sign out
          </Button>
          <Button variant="danger" onClick={() => setConfirming(true)}>
            Sign out on all devices
          </Button>
        </div>
      </Card.Body>
      <ConfirmDialog
        isOpen={confirming}
        onOpenChange={setConfirming}
        title="Sign out on all devices?"
        message="You’ll be signed out here and on every other phone or computer."
        confirmLabel="Sign out everywhere"
        tone="danger"
        onConfirm={() => signOut({ everywhere: true })}
      />
    </Card>
  );
}

/**
 * My profile (2D item 1), in sections with their titles beside them: your
 * details, the units you serve in, your photo, password and signing out.
 */
export function AccountPage() {
  const { me } = useSession();
  const { account } = me;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="My profile"
        icon={CircleUserRound}
        description="Your details, the units you serve in, your photo and password."
      />
      <div className="flex flex-col gap-10">
        <SettingsSection
          title="Your details"
          icon={IdCard}
          description={
            <>
              {me.church.name}, <RoleName role={account.role} />. Your email is how you sign in, so only your church admin can change it.
            </>
          }
        >
          <Card>
            <ProfileForm account={account} church={me.church} />
          </Card>
        </SettingsSection>
        <SettingsSection title="Units" icon={UsersRound} description="Your unit leaders add you.">
          <Card>
            <UnitsList units={account.units ?? []} />
          </Card>
        </SettingsSection>
        <SettingsSection title="Photo" icon={Camera} description="Shown beside your name across the app.">
          <Card>
            <AvatarField name={account.name} avatarUrl={account.avatar_url ?? null} />
          </Card>
        </SettingsSection>
        <SettingsSection title="Emails from the church" icon={Mail} description="What the church writes to you.">
          <ChurchEmails />
        </SettingsSection>
        <SettingsSection id="email-notifications" title="Email notifications" icon={Bell} description="Emails about what happens in the app. Choose which kinds you get.">
          <EmailChoices />
        </SettingsSection>
        <SettingsSection title="Password" icon={KeyRound}>
          <Card>
            <PasswordForm />
          </Card>
        </SettingsSection>
        <SettingsSection title="Sign out" icon={LogOut}>
          <SignOutCard />
        </SettingsSection>
      </div>
    </div>
  );
}

/** Their role, as a badge. */
function RoleName({ role }) {
  return <Badge tone="brand">{ROLE_LABELS[role] ?? role}</Badge>;
}
