import { Greeting } from '@/components/ui/Greeting/Greeting';
import { UpcomingEventsPanel } from '@/features/events';
import { ReachOutPanel } from '@/features/forms';
import { SermonsCarouselPanel } from '@/features/sermons';
import { VerseOfTheDayPanel } from '@/features/verses';
import { AssignedPeoplePanel } from './AssignedPeoplePanel';
import { BirthdaysPanel } from './BirthdaysPanel';
import { NextServicePanel } from './NextServicePanel';
import { TodayPanel } from './TodayPanel';
import { UnitsPanel } from './UnitsPanel';

/**
 * Home for members (dashboard redesign spec 10.2, ADR 0022; phase F): the
 * greeting, Today first for those who follow people up (round 3A), their
 * units (with each led unit's members) and their follow-up
 * list, then the next service and, in the Glory Team, its
 * birthdays this month, the upcoming events (phase J), and Reach out (the church's forms, phase I). It
 * never asks for the church's counts.
 * @param {{
 *   name: string,
 *   churchName: string,
 *   units: { id: string, name: string, position: string }[],
 *   list: 'people' | 'none',
 *   gloryTeam: boolean,
 * }} props `list`: their follow-up list (those who follow people up), or nothing.
 */
export function MemberHome({ name, churchName, units, list, gloryTeam }) {
  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      <div data-home-top="" className="flex flex-col gap-6">
        <Greeting firstName={name} subtitle={`Here’s what’s on at ${churchName}.`} />
        <VerseOfTheDayPanel />
      </div>
      {list === 'people' && <TodayPanel />}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <UnitsPanel units={units} />
        {list === 'people' && <AssignedPeoplePanel />}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <NextServicePanel />
        {gloryTeam && <BirthdaysPanel />}
      </div>
      <SermonsCarouselPanel />
      <UpcomingEventsPanel />
      <ReachOutPanel />
    </div>
  );
}
