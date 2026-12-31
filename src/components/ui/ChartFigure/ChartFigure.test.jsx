import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { UsersRound } from 'lucide-react';
import { ChartFigure, ChartFigureSkeleton } from './ChartFigure';

// jsdom has no canvas: the chart itself is replaced by what it was given. While
// `stillLoading` is set it suspends, as the real chart does until Chart.js arrives.
const loading = { stillLoading: false };
vi.mock('./ChartCanvas', () => ({
  default: ({ kind, labels, series, colors, summary }) => {
    if (loading.stillLoading) throw new Promise(() => {});
    return (
      <div
        role="img"
        aria-label={summary}
        data-kind={kind}
        data-labels={labels.join('|')}
        data-values={series.map((one) => one.values.join(',')).join('|')}
        data-colors={colors.series.join(',')}
      />
    );
  },
}));

const SUNDAYS = ['Sun 22 Nov', 'Sun 29 Nov'];
const root = document.documentElement;

afterEach(() => {
  loading.stillLoading = false;
  root.classList.remove('dark');
  root.style.removeProperty('--chart-1');
});

describe('ChartFigure', () => {
  test('draws a named chart with its numbers in a table', async () => {
    const user = userEvent.setup();
    render(
      <ChartFigure
        title="Attendance by service"
        summary="Sunday service: 40, then 42."
        kind="line"
        labelHeading="Sunday"
        labels={SUNDAYS}
        series={[{ label: 'Sunday service', values: [40, 42] }]}
        empty="No services yet."
      />,
    );

    const figure = screen.getByRole('figure', { name: 'Attendance by service' });
    const chart = await within(figure).findByRole('img', { name: 'Sunday service: 40, then 42.' });
    expect(chart).toHaveAttribute('data-kind', 'line');
    expect(chart).toHaveAttribute('data-labels', 'Sun 22 Nov|Sun 29 Nov');

    await user.click(within(figure).getByText('Show the numbers'));
    const table = within(figure).getByRole('table');
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((cell) => cell.textContent),
    ).toEqual(['Sunday', 'Sunday service']);
    expect(
      within(table)
        .getAllByRole('row')
        .slice(1)
        .map((row) => row.textContent),
    ).toEqual(['Sun 22 Nov40', 'Sun 29 Nov42']);
  });

  test('says when there’s nothing to show', () => {
    render(
      <ChartFigure
        title="Members absent"
        summary=""
        kind="line"
        labels={['Thu 3 Dec']}
        series={[{ label: 'Absent members', values: [null] }]}
        empty="No days counted yet."
      />,
    );

    expect(screen.getByRole('figure', { name: 'Members absent' })).toHaveTextContent('No days counted yet.');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.queryByText('Show the numbers')).not.toBeInTheDocument();
  });

  test('draws a chart whose values are all 0, such as a service nobody was marked at', async () => {
    render(
      <ChartFigure
        title="Attendance by service"
        summary="Sunday service: 0 on Sun 29 Nov."
        kind="line"
        labels={['Sun 29 Nov']}
        series={[{ label: 'Sunday service', values: [0] }]}
        empty="No services were finished in these weeks."
      />,
    );

    expect(await screen.findByRole('img', { name: 'Sunday service: 0 on Sun 29 Nov.' })).toBeInTheDocument();
    expect(screen.queryByText('No services were finished in these weeks.')).not.toBeInTheDocument();
  });

  test('loads the chart after the page, with a placeholder of its size', () => {
    loading.stillLoading = true;
    const { container } = render(
      <ChartFigure
        title="Unit sizes"
        summary="Prayer: 12."
        kind="bar"
        labels={['Prayer']}
        series={[{ label: 'Members', values: [12] }]}
        empty="No units yet."
      />,
    );

    // The figure and its caption are there at once; the chart's box holds a placeholder that fills it.
    expect(screen.getByRole('figure', { name: 'Unit sizes' })).toBeInTheDocument();
    expect(container.querySelector('[data-skeleton-chart]')).toHaveClass('size-full');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  test('keeps two rows with the same label, such as two follow-up people with one name', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    render(
      <ChartFigure
        title="Who follows up how many"
        summary="Ada Obi has the most: 5."
        kind="bar"
        horizontal
        labels={['Ada Obi', 'Ada Obi']}
        series={[{ label: 'People', values: [5, 3] }]}
        empty="Nobody yet."
      />,
    );

    await user.click(screen.getByText('Show the numbers'));
    expect(
      within(screen.getByRole('table'))
        .getAllByRole('row')
        .slice(1)
        .map((row) => row.textContent),
    ).toEqual(['Ada Obi5', 'Ada Obi3']);
    expect(
      errors.mock.calls.map((call) => call.join(' ')).filter((line) => line.includes('same key')),
    ).toEqual([]);
    errors.mockRestore();
  });

  test('“Show the numbers” shows a marker, and the numbers scroll from the keyboard', async () => {
    const user = userEvent.setup();
    render(
      <ChartFigure
        title="Attendance by service"
        summary="Sunday service: 40, then 42."
        kind="line"
        labelHeading="Service day"
        labels={SUNDAYS}
        series={[{ label: 'Sunday service', values: [40, 42] }]}
        empty="No services yet."
      />,
    );

    const summary = screen.getByText('Show the numbers').closest('summary');
    expect(summary.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    await user.click(summary);
    // A wide table can scroll sideways on a phone: its box takes focus, named for the chart.
    const numbers = screen.getByRole('region', { name: 'Attendance by service: the numbers' });
    expect(numbers).toHaveAttribute('tabindex', '0');
    expect(within(numbers).getByRole('table')).toBeInTheDocument();
  });

  test('its placeholder has the figure’s shape: the caption, the chart’s box and the numbers’ row', async () => {
    const figure = (horizontal) =>
      render(
        <ChartFigure
          title="Unit sizes"
          summary="Prayer: 12."
          kind="bar"
          horizontal={horizontal}
          labels={['Prayer']}
          series={[{ label: 'Members', values: [12] }]}
          empty="No units yet."
        />,
      ).container;
    const placeholder = (horizontal) =>
      render(<ChartFigureSkeleton title="Unit sizes" horizontal={horizontal} />).container;
    const shape = (container) => ({
      caption: container.querySelector('[data-chart-caption]')?.textContent,
      box: container.querySelector('[data-chart-box]')?.className.match(/\bh-\d+\b/)?.[0],
      numbers: container.querySelector('[data-chart-numbers]')?.className.match(/min-h-\S+/g),
    });

    for (const horizontal of [false, true]) {
      const loaded = shape(figure(horizontal));
      expect(loaded.box).toBe(horizontal ? 'h-64' : 'h-56');
      expect(shape(placeholder(horizontal))).toEqual(loaded);
    }
  });

  test('recolours when the theme changes', async () => {
    root.style.setProperty('--chart-1', '#111111');
    render(
      <ChartFigure
        title="Unit sizes"
        summary="Prayer: 12."
        kind="bar"
        labels={['Prayer']}
        series={[{ label: 'Members', values: [12] }]}
        empty="No units yet."
      />,
    );
    const chart = await screen.findByRole('img', { name: 'Prayer: 12.' });
    expect(chart.getAttribute('data-colors')).toMatch(/^#111111,/);

    root.style.setProperty('--chart-1', '#222222');
    root.classList.add('dark');

    await waitFor(() =>
      expect(screen.getByRole('img', { name: 'Prayer: 12.' }).getAttribute('data-colors')).toMatch(
        /^#222222,/,
      ),
    );
  });

  test('an icon sits by its caption, loaded and loading (design A)', () => {
    const { container } = render(
      <ChartFigure title="Unit sizes" summary="s" kind="bar" labels={[]} series={[]} empty="Nothing yet." icon={UsersRound} />,
    );
    const caption = container.querySelector('figcaption');
    expect(caption).toHaveTextContent('Unit sizes');
    expect(caption.querySelector('.rounded-full.bg-primary-100 svg')).not.toBeNull();

    const skeleton = render(<ChartFigureSkeleton title="Unit sizes" icon={UsersRound} />).container;
    expect(skeleton.querySelector('.rounded-full.bg-primary-100 svg')).not.toBeNull();
  });
});
