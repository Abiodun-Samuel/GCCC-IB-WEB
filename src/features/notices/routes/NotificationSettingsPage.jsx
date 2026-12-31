import { BellRing, Cake, CalendarDays, HeartHandshake, Inbox, UserPlus, Workflow } from 'lucide-react';
import { useState } from 'react';
import { Card } from '@/components/ui/Card/Card';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { SettingsSection } from '@/components/ui/SettingsSection/SettingsSection';
import { couldNotLoad } from '@/lib/api/queries';
import { useAutomations, useNotices } from '../api/useNotices';
import { AutomationDialog } from '../components/AutomationDialog';
import { AutomationRow, AutomationRowSkeleton } from '../components/AutomationRow';
import { NoticeRecipientsDialog } from '../components/NoticeRecipientsDialog';
import { NoticeRow, NoticeRowSkeleton } from '../components/NoticeRow';
import { AUTOMATION_ROWS, NOTICE_GROUPS } from '../utils/notices';

/** Each group's round icon by its title (design A); a group added later shows without one until it's given one. */
const GROUP_ICONS = Object.freeze({
  birthdays: Cake,
  follow_up: HeartHandshake,
  summaries: CalendarDays,
  accounts: UserPlus,
  forms: Inbox,
});

/** The app's automatic messages and how each goes (round C2, spec 18.7), each changed in a dialog. */
function AutomaticMessages() {
  const automations = useAutomations();
  const [changing, setChanging] = useState(null);

  return (
    <SettingsSection
      title="Automatic messages"
      icon={Workflow}
      description="The messages the app sends by itself, and whether someone is asked to send them by WhatsApp as well."
    >
      {!automations.isPending && couldNotLoad(automations) ? (
        <ErrorState error={automations.error} onRetry={() => automations.refetch()} />
      ) : (
        <Card>
          <ul className="divide-y divide-line">
            {automations.isPending
              ? Array.from({ length: AUTOMATION_ROWS }, (_, index) => <AutomationRowSkeleton key={index} />)
              : automations.data.map((automation) => (
                  <AutomationRow
                    key={automation.automation}
                    automation={automation}
                    onChange={() => setChanging(automation)}
                  />
                ))}
          </ul>
        </Card>
      )}
      {changing && <AutomationDialog automation={changing} onClose={() => setChanging(null)} />}
    </SettingsSection>
  );
}

/**
 * Settings → Notification settings (round C2, spec 18.4, 18.7): who gets each of
 * the church's notices, in groups, and how each automatic message goes,
 * each changed in a dialog. Admins and super admins. Built to take more
 * notices and automatic messages as phases add them.
 */
export function NotificationSettingsPage() {
  const notices = useNotices();
  const [changing, setChanging] = useState(null);

  let body;
  if (!notices.isPending && couldNotLoad(notices)) {
    body = <ErrorState error={notices.error} onRetry={() => notices.refetch()} />;
  } else {
    body = NOTICE_GROUPS.map(({ group, title, description, rows }) => (
      <SettingsSection key={group} title={title} icon={GROUP_ICONS[group]} description={description}>
        <Card>
          <ul className="divide-y divide-line">
            {notices.isPending
              ? Array.from({ length: rows }, (_, index) => <NoticeRowSkeleton key={index} />)
              : notices.data
                  .filter((notice) => notice.group === group)
                  .map((notice) => (
                    <NoticeRow key={notice.notice} notice={notice} onChange={() => setChanging(notice)} />
                  ))}
          </ul>
        </Card>
      </SettingsSection>
    ));
  }

  return (
    <div data-testid="notifications-page" className="flex flex-col gap-8">
      <PageHeader
        title="Notification settings"
        icon={BellRing}
        description="Who hears about what, by email and in the app, and when the automatic emails go out. If no one would get a notice, the admins get it."
      />
      {body}
      <AutomaticMessages />
      {changing && <NoticeRecipientsDialog notice={changing} onClose={() => setChanging(null)} />}
    </div>
  );
}
