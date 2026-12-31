import { AtSign, Church, Image as ImageIcon, ShieldCheck } from 'lucide-react';
import { Card } from '@/components/ui/Card/Card';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { SettingsSection } from '@/components/ui/SettingsSection/SettingsSection';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { ChurchAdmins } from '@/features/accounts';
import { couldNotLoad } from '@/lib/api/queries';
import { useChurchSettings, useChurchSettingsChanged } from '../api/useChurchSettings';
import { ChurchContactForm, ChurchContactFormSkeleton } from '../components/ChurchContactForm';
import { ChurchIdentityForm, ChurchIdentityFormSkeleton } from '../components/ChurchIdentityForm';
import { ChurchLogoField } from '../components/ChurchLogoField';

/** What each section of the page is for. */
const SECTIONS = {
  church:
    'What the church is called and its time zone. The country is fixed: phone numbers are checked against it.',
  admins: 'Who runs the church here. They see and change everyone’s details and the church’s settings.',
  logo: 'Shown at the top of every page, in emails and on the first-timer form.',
  contact:
    'All optional. Where the church is, how to reach it and its social links show at the foot of every page and every email.',
};

/** The logo's card while the settings load: its label, the button and the line under it. */
function LogoSkeleton() {
  return (
    <Card aria-hidden="true">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-4 w-12" />
        <Skeleton control="md" className="w-36" />
        <Skeleton className="h-3 w-80 max-w-full" />
      </div>
    </Card>
  );
}

/**
 * The church's details (admins and super admins, round C2): what it's called
 * and its time zone, its logo, and where it is, how to reach it and its
 * social links, which show on every page, in the app's titles and in emails;
 * and who runs it (ADR 0059).
 * Units have their own pages (ADR 0022).
 */
export function ChurchSettingsPage() {
  const settings = useChurchSettings();
  const settingsChanged = useChurchSettingsChanged();
  const loading = settings.isPending;

  let body;
  if (!loading && couldNotLoad(settings)) body = <ErrorState error={settings.error} onRetry={() => settings.refetch()} />;
  else
    body = (
      <>
        <SettingsSection title="Church" icon={Church} description={SECTIONS.church}>
          {loading ? <ChurchIdentityFormSkeleton /> : <ChurchIdentityForm settings={settings.data} />}
        </SettingsSection>
        <SettingsSection title="Logo" icon={ImageIcon} description={SECTIONS.logo}>
          {loading ? (
            <LogoSkeleton />
          ) : (
            <Card>
              <ChurchLogoField church={settings.data} onChange={settingsChanged} />
            </Card>
          )}
        </SettingsSection>
        <SettingsSection title="Emails and contact" icon={AtSign} description={SECTIONS.contact}>
          {loading ? <ChurchContactFormSkeleton /> : <ChurchContactForm settings={settings.data} />}
        </SettingsSection>
        <SettingsSection title="Church admins" icon={ShieldCheck} description={SECTIONS.admins}>
          <ChurchAdmins />
        </SettingsSection>
      </>
    );

  return (
    <div data-testid="church-settings" className="flex flex-col gap-8">
      <PageHeader
        title="Church details"
        icon={Church}
        description="How your church appears on every page and in every email, and who runs it here."
      />
      {body}
    </div>
  );
}
