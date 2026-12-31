import { SearchInput } from '@/components/ui/SearchInput/SearchInput';
import { Select } from '@/components/ui/Select/Select';
import { useSermonFilters } from '../api/useSermons';
import { SERMON_DAYS } from '../utils/sermonDays';

const ANY = 'any';
const MONTHS = Array.from({ length: 12 }, (_, index) => ({
  value: String(index + 1),
  label: new Intl.DateTimeFormat('en', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, index, 1))),
}));

/**
 * The library's filters in one wrapping row (owner, 2026-12-11: "with
 * search, year and month filters"): words in the title, a playlist, a day
 * group (phase S), a year, and a month of that year.
 * @param {{
 *   filters: ReturnType<typeof import('../utils/sermonFilters').filtersFrom>,
 *   onChange: (key: 'group' | 'search' | 'day' | 'year' | 'month', value: string) => void,
 *   searchKey: number,
 * }} props `searchKey` changes when the filters are cleared: the search box starts again, empty
 */
export function SermonFilters({ filters, onChange, searchKey }) {
  const choices = useSermonFilters();
  const groups = choices.data?.groups ?? [];
  const years = choices.data?.years ?? [];
  const pick = (key) => (value) => onChange(key, value === ANY ? '' : value);

  return (
    <div role="search" aria-label="Find sermons" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <SearchInput
        key={searchKey}
        className="sm:col-span-2 lg:col-span-1"
        label="Search sermons"
        placeholder="Words in the title"
        // The address's words on arrival; empty once cleared (the address may not have caught up yet).
        defaultValue={searchKey === 0 ? filters.search : ''}
        onSearch={(value) => onChange('search', value)}
      />
      <Select
        label="Playlist"
        options={[
          { value: ANY, label: 'All playlists' },
          ...groups.map((group) => ({ value: group.id, label: `${group.title} (${group.count})` })),
          { value: 'none', label: 'Not in a playlist' },
        ]}
        value={filters.group || ANY}
        onChange={pick('group')}
      />
      <Select
        label="Day"
        options={[{ value: ANY, label: 'All days' }, ...SERMON_DAYS]}
        value={filters.day || ANY}
        onChange={pick('day')}
      />
      <Select
        label="Year"
        options={[{ value: ANY, label: 'Any year' }, ...years.map((year) => ({ value: String(year), label: String(year) }))]}
        value={filters.year || ANY}
        onChange={pick('year')}
      />
      <Select
        label="Month"
        options={[{ value: ANY, label: 'Any month' }, ...MONTHS]}
        value={filters.month || ANY}
        onChange={pick('month')}
        isDisabled={!filters.year}
      />
    </div>
  );
}
