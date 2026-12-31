import { Activity, AtSign, Mails, MousePointerClick, Send, Server } from 'lucide-react';
import { Card } from '@/components/ui/Card/Card';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { SettingsSection } from '@/components/ui/SettingsSection/SettingsSection';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { Switch } from '@/components/ui/Switch/Switch';
import { useToast } from '@/components/ui/Toast/Toast';
import { CONTROL_ROW } from '@/components/ui/controlSize';
import { errorMessage } from '@/lib/api/errorMessage';
import { couldNotLoad } from '@/lib/api/queries';
import { useEmailSettings, useUpdateEmailSettings } from '../api/useEmailSettings';
import { EmailSetupFacts, EmailSetupFactsSkeleton } from '../components/EmailSetupFacts';
import { ReportsPanel, ReportsPanelSkeleton } from '../components/ReportsPanel';
import { TestEmailForm, TestEmailFormSkeleton } from '../components/TestEmailForm';

const SECTIONS = {
  batches: { title: 'Group emails', icon: Mails, description: 'How an email to everyone, or to a group, goes out.' },
  tracking: {
    title: 'Opens and clicks',
    icon: MousePointerClick,
    description: 'Whether ZeptoMail tells the app when a message is opened or a link in it is clicked.',
  },
  test: {
    title: 'Send a test email',
    icon: Send,
    description:
      'Check that the church’s email works, or that a batch shows each person only their own address.',
  },
  facts: {
    title: 'How email is set up',
    icon: Server,
    description: 'What the church’s emails go through, who they come from and where replies go.',
  },
  reports: {
    title: 'ZeptoMail’s reports',
    icon: Activity,
    description:
      'ZeptoMail tells the app when an email bounces, is marked as spam, or is opened or clicked. Addresses that don’t work are then left out of the next emails.',
  },
};

/** What each switch says, and the toast once it's changed. */
const SWITCHES = {
  batches: {
    label: 'Send group emails in batches',
    description:
      'Sends emails to a group 100 people at a time through ZeptoMail. Each person still gets their own email. Emails with first names or sign-in details always go one at a time.',
    changed: (on) => (on ? 'Group emails go in batches now.' : 'Group emails go one at a time now.'),
  },
  tracking: {
    label: 'Count opens and clicks',
    description:
      'ZeptoMail notes when someone opens a message from the church or clicks a link in it. Never for sign-in codes or password emails.',
    changed: (on) => (on ? 'Opens and clicks are counted now.' : 'Opens and clicks aren’t counted now.'),
  },
};

/** A switch's row while the page loads: the track and its label, then its two lines. */
function SwitchSkeleton() {
  return (
    <Card aria-hidden="true">
      <div data-skeleton-row="" className="flex flex-col">
        <div className={`flex items-center gap-3 ${CONTROL_ROW}`}>
          <Skeleton className="h-6 w-11 rounded-full" />
          <Skeleton className="h-4 w-56 max-w-full" />
        </div>
        <div className="flex flex-col gap-1.5 pl-14">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-3/4" />
        </div>
      </div>
    </Card>
  );
}

/**
 * One of the two switches in its card, with a note under it when it can't be
 * used or won't show anything yet.
 * @param {{ setting: 'batches' | 'tracking', settings: object, note?: string | null, isDisabled?: boolean }} props
 */
function SettingSwitch({ setting, settings, note = null, isDisabled = false }) {
  const toast = useToast();
  const update = useUpdateEmailSettings();
  const words = SWITCHES[setting];

  const change = (on) =>
    update.mutate(
      { [setting]: on },
      {
        onSuccess: () => toast.success(words.changed(on)),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );

  return (
    <Card>
      <Switch
        label={words.label}
        description={words.description}
        isSelected={settings[setting]}
        isDisabled={isDisabled || update.isPending}
        onChange={change}
      />
      {note && <p className="mt-2 pl-14 text-caption text-ink">{note}</p>}
    </Card>
  );
}

/**
 * Settings → Email settings (phase S, ADR 0055), for admins and super admins:
 * group emails in batches, opens and clicks counted, a test email, how the
 * church's email is set up and ZeptoMail's reports, which super admins change
 * here (ADR 0059).
 */
export function EmailSettingsPage() {
  const settings = useEmailSettings();
  const loading = settings.isPending;
  const data = settings.data;

  let body;
  if (!loading && couldNotLoad(settings)) {
    body = <ErrorState error={settings.error} onRetry={() => settings.refetch()} />;
  } else {
    body = (
      <>
        <SettingsSection {...SECTIONS.batches}>
          {loading ? (
            <SwitchSkeleton />
          ) : (
            <SettingSwitch
              setting="batches"
              settings={data}
              isDisabled={!data.batches_possible}
              note={
                data.batches_possible
                  ? null
                  : 'The church’s emails aren’t going through ZeptoMail here, so batches can’t be used.'
              }
            />
          )}
        </SettingsSection>
        <SettingsSection {...SECTIONS.tracking}>
          {loading ? (
            <SwitchSkeleton />
          ) : (
            <SettingSwitch
              setting="tracking"
              settings={data}
              note={
                data.reports.set_up ? null : 'The counts reach the app only once ZeptoMail’s reports are set up, below.'
              }
            />
          )}
        </SettingsSection>
        <SettingsSection {...SECTIONS.test}>
          {loading ? <TestEmailFormSkeleton /> : <TestEmailForm batchesPossible={data.batches_possible} />}
        </SettingsSection>
        <SettingsSection {...SECTIONS.facts}>
          {loading ? <EmailSetupFactsSkeleton /> : <EmailSetupFacts settings={data} />}
        </SettingsSection>
        <SettingsSection {...SECTIONS.reports}>
          {loading ? <ReportsPanelSkeleton /> : <ReportsPanel settings={data} />}
        </SettingsSection>
      </>
    );
  }

  return (
    <div data-testid="email-settings-page" className="flex flex-col gap-8">
      <PageHeader
        title="Email settings"
        icon={AtSign}
        description={
          <>
            Sign-in codes, welcomes, messages and the church’s other emails go through ZeptoMail. Newsletters don’t: they leave through Hostinger, and have their own{' '}
            <Link to="/dashboard/settings/newsletter">Newsletter settings</Link>.
          </>
        }
      />
      {body}
    </div>
  );
}
