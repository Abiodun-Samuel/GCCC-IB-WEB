import { CalendarDays, Plus } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { runsChurch, useSession } from '@/app/session';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Pagination } from '@/components/ui/Pagination/Pagination';
import { SearchInput } from '@/components/ui/SearchInput/SearchInput';
import { Select } from '@/components/ui/Select/Select';
import { couldNotLoad } from '@/lib/api/queries';
import { useEvents } from '../api/useEvents';
import { EventCard, EventCardSkeleton } from '../components/EventCard';
import { STATUS_FILTER, WHEN_FILTER } from '../utils/labels';

const GRID = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3';
const WHENS = new Set(WHEN_FILTER.map((option) => option.value));
const STATUSES = new Set(STATUS_FILTER.map((option) => option.value));

/** The list's state: when and status (and the page) in the address; the search too, since titles aren't personal. */
function useListParams() {
  const [params, setParams] = useSearchParams();
  const read = (key, allowed, fallback) => (allowed.has(params.get(key)) ? params.get(key) : fallback);
  const state = {
    when: read('when', WHENS, 'current'),
    status: read('status', STATUSES, 'all'),
    search: params.get('search') ?? '',
    page: Number(params.get('page')) || 1,
  };
  const set = (key) => (value) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        const fallback = { when: 'current', status: 'all' }[key];
        if (value === null || value === '' || value === fallback) next.delete(key);
        else next.set(key, String(value));
        if (key !== 'page') next.delete('page');
        return next;
      },
      { replace: true },
    );
  return { state, set };
}

/**
 * The church's events for everyone signed in (owner, 2026-12-11, items 12
 * and 13): cards with what's on and coming up first, a filter by when and a
 * search by title. Admins also see drafts, and make new events from here.
 */
export function EventsPage() {
  const { me } = useSession();
  const admin = runsChurch(me);
  const { state, set } = useListParams();
  const [searchKey] = useState(state.search);
  const events = useEvents({ when: state.when, search: state.search, status: admin ? state.status : undefined, page: state.page });

  return (
    <>
      <PageHeader
        title="Events"
        icon={CalendarDays}
        description="What’s on at the church: coming up, on now and past."
        actions={
          admin && (
            <Link to="/dashboard/events/new" variant="button">
              <Plus className="size-4" aria-hidden="true" />
              New event
            </Link>
          )
        }
      />
      <div role="search" aria-label="Find events" className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SearchInput label="Search events" placeholder="Words in the title" defaultValue={searchKey} onSearch={set('search')} className="sm:col-span-2" />
        <Select label="When" options={WHEN_FILTER} value={state.when} onChange={set('when')} />
        {admin && <Select label="Status" options={STATUS_FILTER} value={state.status} onChange={set('status')} />}
      </div>
      {events.isPending ? (
        <div className={GRID}>
          {Array.from({ length: 6 }, (_, index) => (
            <EventCardSkeleton key={index} />
          ))}
        </div>
      ) : couldNotLoad(events) ? (
        <ErrorState error={events.error} onRetry={() => events.refetch()} />
      ) : events.data.data.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={state.when === 'current' && !state.search ? 'Nothing coming up' : 'No events here'}
          description={state.when === 'current' && !state.search ? 'New events show here as soon as they’re published.' : 'Try another filter or search.'}
          action={
            admin && (
              <Link to="/dashboard/events/new" variant="button">
                New event
              </Link>
            )
          }
        />
      ) : (
        <>
          <ul aria-label="Events" className={GRID}>
            {events.data.data.map((event) => (
              <li key={event.id} className="flex">
                <div className="flex w-full flex-col [&>article]:flex-1">
                  <EventCard event={event} to={`/dashboard/events/${event.id}`} />
                </div>
              </li>
            ))}
          </ul>
          <Pagination meta={events.data.meta} onPageChange={set('page')} />
        </>
      )}
    </>
  );
}
