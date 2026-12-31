import { render, screen, within } from '@testing-library/react';
import { Crown, UserRound, UsersRound } from 'lucide-react';
import { MemoryRouter } from 'react-router';
import { describe, expect, test } from 'vitest';
import { PageBanner, PageBannerSkeleton } from './PageBanner';

const FACTS = [
  { key: 'leaders', icon: Crown, term: 'Leaders', value: 'Chidi Leader' },
  { key: 'assistants', icon: UserRound, term: 'Assistant leaders', value: 'None yet' },
  { key: 'members', icon: UsersRound, term: 'Members', value: '12' },
];
const BACK = { to: '/dashboard/units', label: 'Units' };

const renderIn = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);

describe('PageBanner', () => {
  test('is a region named by its h1, with the back link above it', () => {
    renderIn(
      <PageBanner
        title="Choir"
        subtitle="Unit"
        icon={UsersRound}
        back={BACK}
        labels={<span>You: Leader</span>}
        actions={<button type="button">Add a member</button>}
        facts={FACTS}
      />,
    );
    const banner = screen.getByRole('region', { name: 'Choir' });
    expect(within(banner).getByRole('heading', { level: 1, name: 'Choir' })).toBeInTheDocument();
    expect(banner).toHaveTextContent('Unit');
    expect(banner).toHaveTextContent('You: Leader');
    expect(within(banner).getByRole('button', { name: 'Add a member' })).toBeInTheDocument();
    const back = screen.getByRole('link', { name: 'Back to Units' });
    expect(back.compareDocumentPosition(banner) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(banner).toHaveClass('bg-feature', 'text-on-feature');
  });

  test('its facts are feature rows in as many columns as there are', () => {
    const { container, rerender } = renderIn(<PageBanner title="Choir" icon={UsersRound} facts={FACTS} />);
    const list = container.querySelector('dl');
    expect([...list.querySelectorAll('dt')].map((term) => term.textContent)).toEqual(['Leaders', 'Assistant leaders', 'Members']);
    expect(list).toHaveTextContent('Chidi Leader');
    expect(list).toHaveClass('md:grid-cols-3');
    expect(list).not.toHaveClass('md:grid-cols-4');

    rerender(
      <MemoryRouter>
        <PageBanner title="Choir" icon={UsersRound} facts={[...FACTS, { key: 'x', icon: Crown, term: 'Since', value: 'May' }]} />
      </MemoryRouter>,
    );
    expect(container.querySelector('dl')).toHaveClass('md:grid-cols-4');
  });

  test('three facts in two columns: the third takes the whole row, so no cell is left empty', () => {
    const { container } = renderIn(<PageBanner title="Choir" icon={UsersRound} facts={FACTS} />);
    expect(container.querySelector('dl')).toHaveClass(
      'min-[22.5rem]:grid-cols-2',
      'min-[22.5rem]:[&>:last-child]:col-span-2',
      'md:grid-cols-3',
      'md:[&>:last-child]:col-span-1',
    );
  });

  test('no actions, labels or facts leave no empty rows', () => {
    const { container } = renderIn(<PageBanner title="Choir" icon={UsersRound} />);
    expect(container.querySelector('[data-banner-actions]')).toBeNull();
    expect(container.querySelector('[data-banner-labels]')).toBeNull();
    expect(container.querySelector('dl')).toBeNull();
  });

  test('a long title wraps instead of running off a phone', () => {
    renderIn(<PageBanner title={'Annual thanksgiving and harvest celebration service '.repeat(3)} icon={UsersRound} />);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveClass('wrap-break-word', 'text-balance');
    expect(heading.parentElement).toHaveClass('min-w-0');
  });

  test('an icon is a round medallion on the navy; media takes its place', () => {
    const { container, rerender } = renderIn(<PageBanner title="Choir" icon={UsersRound} />);
    expect(container.querySelector('.rounded-full.bg-on-feature\\/10 svg')).not.toBeNull();

    rerender(
      <MemoryRouter>
        <PageBanner title="Ada" icon={UsersRound} media={<img alt="Ada Okafor" src="data:," />} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('img', { name: 'Ada Okafor' })).toBeInTheDocument();
    expect(container.querySelector('.rounded-full.bg-on-feature\\/10 svg')).toBeNull();
  });
});

describe('PageBannerSkeleton', () => {
  test('has the banner’s shape: its title, the facts’ terms, a block per button and per label', () => {
    const { container } = renderIn(
      <PageBannerSkeleton
        title="Unit"
        subtitle="Loading"
        icon={UsersRound}
        back={BACK}
        labels={1}
        actions={['w-36']}
        facts={FACTS.map(({ key, icon, term }) => ({ key, icon, term }))}
      />,
    );
    const banner = screen.getByRole('region', { name: 'Unit' });
    expect(screen.getByRole('heading', { level: 1, name: 'Unit' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Units' })).toBeInTheDocument();
    expect(banner.querySelector('[data-banner-actions]').children).toHaveLength(1);
    expect(banner.querySelector('[data-banner-labels]').children).toHaveLength(1);
    expect([...banner.querySelectorAll('dt')].map((term) => term.textContent)).toEqual(['Leaders', 'Assistant leaders', 'Members']);
    expect(banner.querySelector('dl')).toHaveClass('md:grid-cols-3');
    expect(container.querySelectorAll('dd [data-skeleton-value]')).toHaveLength(3);
  });
});
