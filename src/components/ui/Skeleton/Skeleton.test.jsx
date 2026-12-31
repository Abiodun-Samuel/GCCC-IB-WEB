import { act, render, screen } from '@testing-library/react';
import { Mail } from 'lucide-react';
import { describe, expect, test, vi } from 'vitest';
import { CONTROL_BLOCK } from '../controlSize';
import { FormSkeleton, InfoCardSkeleton, Skeleton, TableSkeleton, TextSkeleton } from './Skeleton';

const COLUMNS = [
  { key: 'person', header: 'Person', primary: true, cell: () => 'x' },
  { key: 'role', header: 'Role', cell: () => 'x' },
  { key: 'status', header: 'Status', cell: () => 'x' },
];

describe('skeletons that mirror what they stand in for', () => {
  test('a block takes the size it is given, in the skeleton colour, hidden from assistive technology', () => {
    const { container } = render(<Skeleton className="h-9 w-32" />);
    expect(container.firstChild).toHaveClass(
      'h-9',
      'w-32',
      'bg-skeleton',
      'animate-pulse',
      'rounded-control',
    );
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
  });

  test('a block inside a line of words is a span, so the line stays valid (a heading, a banner’s line)', () => {
    const { container } = render(
      <h2>
        <Skeleton as="span" className="inline-block h-3 w-24" />
      </h2>,
    );
    const block = container.querySelector('h2 > span');
    expect(block).toHaveClass('animate-pulse', 'inline-block', 'h-3', 'w-24');
    expect(block).toHaveAttribute('aria-hidden', 'true');
  });

  test('TableSkeleton draws the table’s own headers and one block per cell', () => {
    const { container } = render(<TableSkeleton columns={COLUMNS} rows={4} />);
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelectorAll('thead th')).toHaveLength(3);
    expect([...container.querySelectorAll('thead th')].map((th) => th.textContent)).toEqual([
      'Person',
      'Role',
      'Status',
    ]);
    const rows = container.querySelectorAll('tbody tr');
    expect(rows).toHaveLength(4);
    for (const row of rows) expect(row.querySelectorAll('td')).toHaveLength(3);
    expect(container.querySelectorAll('tbody .bg-skeleton').length).toBeGreaterThanOrEqual(12);
  });

  test('TableSkeleton draws the face’s circle beside the name for a column marked avatar (phase R)', () => {
    const { container } = render(
      <TableSkeleton columns={[{ key: 'name', header: 'Name', primary: true, avatar: true }, ...COLUMNS.slice(1)]} rows={2} />,
    );
    const circles = container.querySelectorAll('tbody [data-skeleton-avatar]');
    expect(circles).toHaveLength(2);
    expect(circles[0]).toHaveClass('size-7', 'rounded-full');
    // Not for a column that isn't marked.
    expect(render(<TableSkeleton columns={COLUMNS} rows={2} />).container.querySelector('[data-skeleton-avatar]')).toBeNull();
  });

  test('TableSkeleton for a table with tick boxes starts each row with a box, and nothing to tick', () => {
    const { container } = render(<TableSkeleton columns={COLUMNS} rows={2} selectable />);
    expect([...container.querySelectorAll('thead th')].map((th) => th.textContent)).toEqual([
      'Select',
      'Person',
      'Role',
      'Status',
    ]);
    for (const row of container.querySelectorAll('tbody tr')) {
      expect(row.querySelectorAll('td')).toHaveLength(4);
      expect(row.querySelector('td .bg-skeleton')).toHaveClass('size-5');
    }
    expect(container.querySelector('input')).toBeNull();
  });

  test('TableSkeleton is the same real table, scrolling sideways like the loaded one (phase O)', () => {
    const { container } = render(<TableSkeleton columns={COLUMNS} rows={2} />);
    expect(container.querySelector('[data-scrolls]')).toHaveClass('overflow-x-auto');
    expect(container.querySelector('thead')).not.toHaveClass('sr-only');
  });

  test('TableSkeleton never takes a tab stop, even when it’s wider than the screen (phase O; axe: aria-hidden-focus)', () => {
    const watchers = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback) {
          watchers.push(callback);
        }
        observe() {}
        disconnect() {}
      },
    );
    const { container } = render(<TableSkeleton columns={COLUMNS} caption="People" rows={2} />);
    const scroller = container.querySelector('[data-scrolls]');
    Object.defineProperty(scroller, 'scrollWidth', { configurable: true, value: 900 });
    Object.defineProperty(scroller, 'clientWidth', { configurable: true, value: 320 });
    act(() => watchers.forEach((watch) => watch([])));

    expect(scroller).not.toHaveAttribute('tabindex');
    expect(scroller).not.toHaveAttribute('role');
    vi.unstubAllGlobals();
  });

  test('TableSkeleton shows the caption when the loaded table shows it', () => {
    const { container } = render(<TableSkeleton columns={COLUMNS} caption="Who it went to" captionVisible />);
    expect(container.querySelector('caption')).not.toHaveClass('sr-only');
  });

  test('FormSkeleton can leave out the button, for a form drawn in parts', () => {
    const { container } = render(<FormSkeleton fields={2} columns={2} button={false} />);
    expect(container.querySelector('[data-skeleton-button]')).toBeNull();
  });

  test('InfoCardSkeleton draws a card of InfoRows: its title, then an icon, a term and a value per row', () => {
    const { container } = render(<InfoCardSkeleton title="Contact" rows={3} />);
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('Contact')).toBeInTheDocument();
    const rows = container.querySelectorAll('[data-skeleton-row]');
    expect(rows).toHaveLength(3);
    for (const row of rows) {
      expect(row.firstChild).toHaveClass('size-4');
      expect(row.lastChild.children).toHaveLength(2);
    }
  });

  test('InfoCardSkeleton with an icon draws the panel’s heading: the round icon and the title', () => {
    const { container } = render(<InfoCardSkeleton title="Contact" icon={Mail} rows={3} />);
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    // The panel's own heading, as the loaded card has it (Panel): known, so not a placeholder.
    const heading = container.querySelector('h2');
    expect(heading).toHaveTextContent('Contact');
    expect(heading.closest('section').querySelector('svg')).not.toBeNull();
    expect(container.querySelectorAll('[data-skeleton-row]')).toHaveLength(3);
  });

  test('InfoCardSkeleton’s chip rows start with the chip’s square', () => {
    const { container } = render(<InfoCardSkeleton title="Contact" icon={Mail} rows={2} variant="chip" />);
    const rows = container.querySelectorAll('[data-skeleton-row]');
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(row.firstChild).toHaveClass('size-8', 'rounded-inner');
      expect(row.lastChild.children).toHaveLength(2);
    }
  });

  test('InfoCardSkeleton without a title draws no header, for a card under a section’s own heading', () => {
    const { container } = render(<InfoCardSkeleton rows={2} />);
    expect(container.querySelectorAll('[data-skeleton-row]')).toHaveLength(2);
    expect(container.firstChild.firstChild).not.toHaveClass('mb-4');
  });

  test('FormSkeleton draws a label and a field per field, in the form’s grid, then the button', () => {
    const { container } = render(<FormSkeleton fields={4} columns={2} />);
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    const grid = container.querySelector('[data-skeleton-fields]');
    expect(grid).toHaveClass('sm:grid-cols-2');
    expect(grid.children).toHaveLength(4);
    for (const field of grid.children) {
      expect(field.children[0]).toHaveClass('h-4');
      expect(field.children[1]).toHaveClass(...CONTROL_BLOCK.md.split(' '));
    }
    expect(container.querySelector('[data-skeleton-button]')).toHaveClass(...CONTROL_BLOCK.md.split(' '));
  });
});

describe('TextSkeleton', () => {
  test('a bar for each line, in a line of the text’s own height, so the text takes the same room', () => {
    const { container } = render(<TextSkeleton widths={['w-full', 'w-2/5']} className="text-title" bar="h-5" data-story-skeleton="" />);

    const text = container.firstChild;
    expect(text).toHaveAttribute('aria-hidden', 'true');
    expect(text).toHaveAttribute('data-story-skeleton');
    expect(text).toHaveClass('text-title');
    expect(text.children).toHaveLength(2);
    expect(text.children[1]).toHaveClass('w-2/5', 'max-w-full');
    for (const line of text.children) {
      expect(line).toHaveClass('h-[1lh]');
      expect(line.firstChild).toHaveClass('h-5', 'w-full', 'animate-pulse');
    }
  });

  test('is made of spans, so it can stand inside a paragraph', () => {
    const { container } = render(<TextSkeleton widths={['w-full']} />);
    expect(container.querySelector('div')).toBeNull();
  });
});
