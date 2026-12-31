import { Greeting } from '@/components/ui/Greeting/Greeting';
import { UpcomingEventsPanel } from '@/features/events';
import { ReachOutPanel } from '@/features/forms';
import { SermonsCarouselPanel } from '@/features/sermons';
import { VerseOfTheDayPanel } from '@/features/verses';
import { AttendancePanel } from './AttendancePanel';
import { BirthdaysPanel } from './BirthdaysPanel';
import { ChurchStats } from './ChurchStats';
import { EmailHealthPanel } from './EmailHealthPanel';
import { FollowUpOverview } from './FollowUpOverview';
import { JoinLinkBanner } from './JoinLinkBanner';
import { RunTheChurchPanel } from './RunTheChurchPanel';
import { TodayPanel } from './TodayPanel';
import { TrendsPanel } from './TrendsPanel';
import { UnitsPanel } from './UnitsPanel';
import { WaitingForApprovalPanel } from './WaitingForApprovalPanel';

/**
 * Home for church admins and Follow-up leaders (dashboard redesign spec
 * 10.1; phase F, spec 12). What needs doing first: their own Today when they
 * work with people (round 3A), the church's numbers, the follow-up picture,
 * the latest attendance (phase O) and the last 12 weeks' trends (phase G). Then, for admins, who is waiting to join and where
 * to run the church from (joining is the admin's, ADR 0022), and for the
 * super admin email health. Last, their own units and the Glory Team's
 * birthdays, the upcoming events (phase J), and Reach out (the church's forms, phase I).
 * @param {{
 *   name: string,
 *   churchName: string,
 *   isAdmin: boolean,
 *   isSuperAdmin: boolean,
 *   showToday: boolean,
 *   units: { id: string, name: string, position: string }[],
 * }} props
 */
export function LeaderHome({ name, churchName, isAdmin, isSuperAdmin, showToday, units }) {
  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      <div data-home-top="" className="flex flex-col gap-6">
        <Greeting firstName={name} subtitle={`Here’s how ${churchName} is doing.`} />
        <VerseOfTheDayPanel />
        {isAdmin && <JoinLinkBanner churchName={churchName} />}
      </div>
      {showToday && <TodayPanel />}
      <ChurchStats isAdmin={isAdmin} />
      <FollowUpOverview />
      <AttendancePanel />
      <TrendsPanel />
      {isAdmin && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <WaitingForApprovalPanel />
          <RunTheChurchPanel />
        </div>
      )}
      {isSuperAdmin && <EmailHealthPanel />}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <UnitsPanel units={units} />
        <BirthdaysPanel />
      </div>
      <SermonsCarouselPanel />
      <UpcomingEventsPanel />
      <ReachOutPanel />
    </div>
  );
}
