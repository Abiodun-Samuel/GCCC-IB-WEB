import { ExternalLink, Link2, ListChecks, QrCode as QrCodeIcon } from 'lucide-react';
import { useSession } from '@/app/session';
import { Button, buttonClasses } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { SettingsSection } from '@/components/ui/SettingsSection/SettingsSection';
import { QrCode } from '@/components/ui/QrCode/QrCode';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { QUESTIONS, SECTIONS as FORM_SECTIONS } from '@/features/first-timer-form';
import { couldNotLoad } from '@/lib/api/queries';
import { useFirstTimerFormSettings } from '../api/useFirstTimerFormSettings';
import { useFormSharing } from '../hooks/useFormSharing';
import { QuestionsBuilder } from '../components/QuestionsBuilder';

function LinkCard({ url, rows }) {
  const { copyLink } = useFormSharing({ url, rows });

  return (
    <Card>
      <p className="mb-4 text-ui break-all text-ink">{url}</p>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={copyLink}>
          Copy link
        </Button>
        {/* To see it as a visitor does, without leaving this page. */}
        <a href={url} target="_blank" rel="noopener noreferrer" className={buttonClasses('secondary', 'md')}>
          <ExternalLink className="size-4" aria-hidden="true" />
          Open form
        </a>
      </div>
    </Card>
  );
}

function QrCard({ url, rows, churchName }) {
  const { downloadSvg, downloadPng } = useFormSharing({ url, rows });

  return (
    <Card>
      <QrCode rows={rows} title={`QR code for ${churchName}’s first-timer form`} className="w-48 max-w-full" />
      <p className="mt-3 mb-4 text-caption text-ink-muted">SVG for print, PNG for screens and slides.</p>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={downloadSvg}>
          Download SVG
        </Button>
        <Button variant="secondary" onClick={downloadPng}>
          Download PNG
        </Button>
      </div>
    </Card>
  );
}

/** The page's sections, loading and loaded: each one's title, its round icon (design A) and what it's for. */
const SECTIONS = {
  link: { title: 'Link', icon: Link2, description: 'Share it with visitors, or open it to see what they see.' },
  qr: {
    title: 'QR code',
    icon: QrCodeIcon,
    description: 'Print it or put it on a screen, so visitors can open the form with their phone.',
  },
  questions: {
    title: 'Questions',
    icon: ListChecks,
    description:
      'What the form asks, section by section: shown or hidden, required or optional, in your order, with questions of your own.',
  },
};

/** How many built-in questions each section starts with, for the loading shape. */
const SECTION_ROWS = FORM_SECTIONS.map((section) => [section.id, QUESTIONS.filter((question) => question.section === section.id).length]);

/** The page's three sections while the settings load. */
function SettingsSkeleton() {
  return (
    <>
      <SettingsSection {...SECTIONS.link}>
        <Card aria-hidden="true">
          <Skeleton className="mb-4 h-4 w-80 max-w-full" />
          <div className="flex gap-3">
            <Skeleton control="md" className="w-28" />
            <Skeleton control="md" className="w-32" />
          </div>
        </Card>
      </SettingsSection>
      <SettingsSection {...SECTIONS.qr}>
        <Card aria-hidden="true">
          <Skeleton className="size-48 max-w-full" />
          <Skeleton className="mt-3 mb-4 h-3 w-64 max-w-full" />
          <div className="flex gap-3">
            <Skeleton control="md" className="w-32" />
            <Skeleton control="md" className="w-32" />
          </div>
        </Card>
      </SettingsSection>
      <SettingsSection {...SECTIONS.questions}>
        {/* The builder's shape: the line above, then each section's heading and its rows (Shown, Required, moves), then the buttons. */}
        <Card aria-hidden="true" className="flex flex-col gap-5">
          <Skeleton className="h-4 w-80 max-w-full" />
          {SECTION_ROWS.map(([id, rows]) => (
            <div key={id} className="flex flex-col gap-2">
              <Skeleton className="mb-2 h-4 w-28" />
              {Array.from({ length: rows }, (_, index) => (
                <div key={index} data-skeleton-row="" className="flex flex-wrap items-center gap-x-5 gap-y-3 py-3">
                  <Skeleton className="h-4 min-w-48 flex-1" />
                  <Skeleton className="h-6 w-56" />
                </div>
              ))}
            </div>
          ))}
          <div className="flex gap-3 border-t border-line pt-4">
            <Skeleton control="md" className="w-36" />
            <Skeleton control="md" className="ml-auto w-32" />
          </div>
        </Card>
      </SettingsSection>
    </>
  );
}

/** The church's first-timer form (admins): its link, its QR code, and its questions. */
export function FirstTimerFormSettingsPage() {
  const { me } = useSession();
  const settings = useFirstTimerFormSettings();

  let body;
  if (settings.isPending) body = <SettingsSkeleton />;
  else if (couldNotLoad(settings)) body = <ErrorState error={settings.error} onRetry={() => settings.refetch()} />;
  else
    body = (
      <>
        <SettingsSection {...SECTIONS.link}>
          <LinkCard url={settings.data.url} rows={settings.data.qr.rows} />
        </SettingsSection>
        <SettingsSection {...SECTIONS.qr}>
          <QrCard url={settings.data.url} rows={settings.data.qr.rows} churchName={me.church.name} />
        </SettingsSection>
        <SettingsSection {...SECTIONS.questions}>
          <QuestionsBuilder settings={settings.data} />
        </SettingsSection>
      </>
    );

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="First-timer form" description="The form first timers fill in, its link and its QR code." />
      {body}
    </div>
  );
}
