import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { Table } from './Table';

const COLUMNS = [
  { key: 'name', header: 'Name', cell: (row) => row.name, primary: true },
  { key: 'role', header: 'Role', cell: (row) => row.role },
];
const ROWS = [
  { id: 'a', name: 'Ada Obi', role: 'Worker' },
  { id: 'b', name: 'Tunde A', role: 'Admin' },
];

describe('Table', () => {
  afterEach(() => vi.unstubAllGlobals());

  test('is a real table at every width: headers shown, no stacked cards or labels (phase O)', () => {
    const { container } = render(
      <Table
        caption="Who it went to"
        captionVisible
        columns={[
          ...COLUMNS,
          { key: 'actions', header: 'Actions', cell: () => <button type="button">More</button> },
        ]}
        rows={ROWS}
        rowKey={(row) => row.id}
      />,
    );

    expect(container.querySelector('thead')).not.toHaveClass('sr-only');
    expect(screen.getByText('Who it went to')).not.toHaveClass('sr-only');
    expect(screen.queryByText('Role:')).not.toBeInTheDocument();
    expect(screen.queryByText('Actions:')).not.toBeInTheDocument();
    expect(container.querySelector('[class*="@3xl"]')).toBeNull();
  });

  test('scrolls sideways in its own region, which is named and takes a tab stop only while it overflows (phase O)', () => {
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
    const { container } = render(
      <Table caption="Accounts" columns={COLUMNS} rows={ROWS} rowKey={(row) => row.id} />,
    );
    const scroller = container.querySelector('[data-scrolls]');

    expect(scroller).toHaveClass('overflow-x-auto');
    expect(scroller).not.toHaveAttribute('tabindex');
    expect(screen.queryByRole('region')).not.toBeInTheDocument();

    Object.defineProperty(scroller, 'scrollWidth', { configurable: true, value: 900 });
    Object.defineProperty(scroller, 'clientWidth', { configurable: true, value: 320 });
    act(() => watchers.forEach((watch) => watch([])));

    expect(screen.getByRole('region', { name: 'Accounts' })).toBe(scroller);
    expect(scroller).toHaveAttribute('tabindex', '0');

    Object.defineProperty(scroller, 'scrollWidth', { configurable: true, value: 320 });
    act(() => watchers.forEach((watch) => watch([])));

    expect(scroller).not.toHaveAttribute('tabindex');
  });

  test('keeps the first column and short values on one line, and lets a long-text column wrap (phase O)', () => {
    render(
      <Table
        caption="People"
        columns={[
          ...COLUMNS,
          { key: 'note', header: 'Note', cell: (row) => `${row.name} said a long thing`, wrap: true },
        ]}
        rows={ROWS}
        rowKey={(row) => row.id}
      />,
    );

    const [first] = screen.getAllByRole('row').slice(1);
    const [name, role, note] = within(first).getAllByRole('cell');
    expect(name).toHaveClass('whitespace-nowrap');
    expect(role).toHaveClass('whitespace-nowrap');
    expect(note).not.toHaveClass('whitespace-nowrap');
    expect(note).toHaveClass('min-w-64');
  });

  test('is a table named by its caption, with headers and a row per item', () => {
    render(<Table caption="Accounts" columns={COLUMNS} rows={ROWS} rowKey={(row) => row.id} />);

    const table = screen.getByRole('table', { name: 'Accounts' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['Name', 'Role']);
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(3); // header + 2
    expect(within(rows[1]).getAllByRole('cell')[0]).toHaveTextContent('Ada Obi');
  });

  test('with selection, each row has a box named for it, and ticking one reports the new set', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <Table
        caption="Accounts"
        columns={COLUMNS}
        rows={ROWS}
        rowKey={(row) => row.id}
        selection={{ selectedKeys: new Set(['b']), onChange, rowLabel: (row) => `Select ${row.name}` }}
      />,
    );

    const table = screen.getByRole('table', { name: 'Accounts' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['Select', 'Name', 'Role']);
    expect(within(table).getByRole('checkbox', { name: 'Select Tunde A' })).toBeChecked();
    await user.click(within(table).getByRole('checkbox', { name: 'Select Ada Obi' }));

    expect(onChange).toHaveBeenCalledWith(new Set(['b', 'a']));
  });

  test('unticking a row takes it out of the set', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <Table
        caption="Accounts"
        columns={COLUMNS}
        rows={ROWS}
        rowKey={(row) => row.id}
        selection={{ selectedKeys: new Set(['a', 'b']), onChange, rowLabel: (row) => `Select ${row.name}` }}
      />,
    );

    await user.click(screen.getByRole('checkbox', { name: 'Select Ada Obi' }));

    expect(onChange).toHaveBeenCalledWith(new Set(['b']));
  });
});
