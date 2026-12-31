import { CalendarClock, CircleX, Clock, Hourglass, ServerCog } from 'lucide-react';
import { useSession } from '@/app/session';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { SettingsSection } from '@/components/ui/SettingsSection/SettingsSection';
import { couldNotLoad } from '@/lib/api/queries';
import { useBackgroundWork } from '../api/useBackgroundWork';
import { FailedWorkList } from '../components/FailedWorkList';
import { ScheduledTasksTable, ScheduledTasksTableSkeleton } from '../components/ScheduledTasksTable';
import { SchedulerStatus, SchedulerStatusSkeleton } from '../components/SchedulerStatus';
import { WaitingWork, WaitingWorkSkeleton } from '../components/WaitingWork';

const SECTIONS = {
  scheduler: {
    title: 'The scheduler',
    icon: Clock,
    description: 'Started every minute by the cron job in hPanel. It runs each task below on time.',
  },
  waiting: {
    title: 'Waiting work',
    icon: Hourglass,
    description: 'Emails and other work, sent right after each page and by the scheduler every minute.',
  },
  tasks: {
    title: 'Scheduled tasks',
    icon: CalendarClock,
    description: 'What runs by itself, and when, in the church’s time. Run one now, or pause it.',
  },
  failed: {
    title: 'Failed work',
    icon: CircleX,
    description: 'Work that failed after every try. Retry it once the problem is fixed, or delete it.',
  },
};

/**
 * Settings → Background work (ADR 0057), for super admins: whether the
 * scheduler is running, the work waiting in the queue, every scheduled task
 * with Run now and Pause, and the work that failed. Refreshes every 30 seconds.
 */
export function BackgroundWorkPage() {
  const { me } = useSession();
  const timeZone = me.church.timezone;
  const work = useBackgroundWork();
  const loading = work.isPending;
  const data = work.data;

  let body;
  if (!loading && couldNotLoad(work)) {
    body = <ErrorState error={work.error} onRetry={() => work.refetch()} />;
  } else {
    body = (
      <>
        <SettingsSection {...SECTIONS.scheduler}>
          {loading ? <SchedulerStatusSkeleton /> : <SchedulerStatus scheduler={data.scheduler} timeZone={timeZone} />}
        </SettingsSection>
        <SettingsSection {...SECTIONS.waiting}>
          {loading ? <WaitingWorkSkeleton /> : <WaitingWork queue={data.queue} timeZone={timeZone} />}
        </SettingsSection>
        <SettingsSection {...SECTIONS.tasks} layout="stacked">
          {loading ? (
            <ScheduledTasksTableSkeleton timeZone={timeZone} />
          ) : (
            <ScheduledTasksTable tasks={data.tasks} timeZone={timeZone} />
          )}
        </SettingsSection>
      </>
    );
  }

  return (
    <div data-testid="background-work-page" className="flex flex-col gap-8">
      <PageHeader
        title="Background work"
        icon={ServerCog}
        description="What the app does by itself: the scheduler, the emails waiting to go, the tasks it runs on time, and anything that failed. Only super admins see it."
      />
      {body}
      <SettingsSection {...SECTIONS.failed} layout="stacked">
        <FailedWorkList timeZone={timeZone} />
      </SettingsSection>
    </div>
  );
}
