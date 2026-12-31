import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { aFollowUpLeader, aMe, aUnit, paginated } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';
import { saveFile } from '@/lib/files/saveFile';

vi.mock('@/lib/files/saveFile', () => ({ saveFile: vi.fn() }));

// Phase G (spec 12): the first-timer and member reports, as Excel or PDF, for admins and Follow-up leaders.
const WALE = '01JACCOUNTWALE000000000000';
const PRAYER = '01JUNITPRAYER0000000000000';
const openReports = () =>
  renderWithApp({ route: '/dashboard/reports', session: aSession(), me: aMe('admin') });

/** Serves both reports, keeping each request's query. */
const serveReports = () => {
  const asked = [];
  for (const report of ['first-timers', 'members']) {
    server.use(
      http.get(`${API}/reports/${report}`, ({ request }) => {
        asked.push([report, Object.fromEntries(new URL(request.url).searchParams)]);
        return new HttpResponse('file', { headers: { 'Content-Type': 'application/octet-stream' } });
      }),
    );
  }
  return asked;
};

describe('ReportsPage', () => {
  beforeEach(() => {
    // Thursday 10 December 2026 in Lagos; the reports start at the last 12 weeks.
    vi.useFakeTimers({ now: new Date('2026-12-10T10:00:00Z'), toFake: ['Date'] });
    vi.mocked(saveFile).mockClear();
  });
  afterEach(() => vi.useRealTimers());

  test('each report card’s title has its round icon (design A)', async () => {
    serveReports();
    openReports();

    for (const name of ['First timers', 'Members']) {
      const card = await screen.findByRole('region', { name });
      expect(within(card).getByRole('heading', { level: 2, name })).toBeInTheDocument();
      expect(card.querySelectorAll('.bg-primary-100')).toHaveLength(1);
    }
  });

  test('downloads the first-timer report as Excel or PDF with its filters', async () => {
    const asked = serveReports();
    const { user } = openReports();

    const card = await screen.findByRole('region', { name: 'First timers' });
    expect(card).toHaveTextContent('Who came, when and how, their journey, follow-up, first contact, visits, and whether they became members.');
    await user.click(within(card).getByRole('button', { name: /Status/ }));
    await user.click(screen.getByRole('option', { name: 'Contact made' }));
    await user.click(within(card).getByRole('button', { name: 'Download Excel' }));

    await waitFor(() =>
      expect(saveFile).toHaveBeenCalledWith(expect.any(Blob), 'First timers 2026-09-18 to 2026-12-10.xlsx'),
    );
    expect(asked).toEqual([
      ['first-timers', { from: '2026-09-18', to: '2026-12-10', status: 'contact_made', format: 'xlsx' }],
    ]);

    await user.click(within(card).getByRole('button', { name: 'Download PDF' }));
    await waitFor(() =>
      expect(saveFile).toHaveBeenCalledWith(expect.any(Blob), 'First timers 2026-09-18 to 2026-12-10.pdf'),
    );
  });

  test('downloads the members as they are today, by unit and follow-up person, with no dates to choose (phase O)', async () => {
    const asked = serveReports();
    server.use(
      http.get(`${API}/units`, () => HttpResponse.json(paginated([aUnit({ id: PRAYER, name: 'Prayer' })]))),
      http.get(`${API}/people/assignees`, () =>
        HttpResponse.json(paginated([{ id: WALE, name: 'Wale Bello', sees_all_people: false }])),
      ),
    );
    const { user } = openReports();

    const card = await screen.findByRole('region', { name: 'Members' });
    expect(within(card).queryByRole('group', { name: 'From' })).not.toBeInTheDocument();
    expect(within(card).queryByRole('checkbox')).not.toBeInTheDocument();
    expect(card).toHaveTextContent('As they are today');
    await user.click(within(card).getByRole('button', { name: /Unit/ }));
    await user.click(await screen.findByRole('option', { name: 'Prayer' }));
    await user.click(within(card).getByRole('button', { name: /Follow-up person/ }));
    await user.click(await screen.findByRole('option', { name: 'Wale Bello' }));
    await user.click(within(card).getByRole('button', { name: 'Download Excel' }));

    await waitFor(() => expect(saveFile).toHaveBeenCalledWith(expect.any(Blob), 'Members 2026-12-10.xlsx'));
    expect(asked).toEqual([['members', { unit: PRAYER, assigned_to: WALE, format: 'xlsx' }]]);
  });

  test('an admin downloads every detail as Excel; the PDF keeps to the main columns (phase M)', async () => {
    const asked = serveReports();
    const { user } = openReports();

    for (const [title, dates] of [
      ['First timers', '2026-09-18 to 2026-12-10'],
      ['Members', '2026-12-10'],
    ]) {
      const card = await screen.findByRole('region', { name: title });
      await user.click(within(card).getByRole('switch', { name: 'Every detail' }));
      expect(card).toHaveTextContent('Every field and form answer, in Excel. The PDF keeps to the main columns.');
      await user.click(within(card).getByRole('button', { name: 'Download Excel' }));
      await waitFor(() => expect(saveFile).toHaveBeenCalledWith(expect.any(Blob), `${title}, every detail ${dates}.xlsx`));
      await user.click(within(card).getByRole('button', { name: 'Download PDF' }));
      await waitFor(() => expect(saveFile).toHaveBeenCalledWith(expect.any(Blob), `${title} ${dates}.pdf`));
    }

    expect(asked.map(([report, query]) => [report, query.format, query.detail])).toEqual([
      ['first-timers', 'xlsx', 'full'],
      ['first-timers', 'pdf', undefined],
      ['members', 'xlsx', 'full'],
      ['members', 'pdf', undefined],
    ]);
  });

  test('a Follow-up leader gets the main columns only, without the switch', async () => {
    renderWithApp({ route: '/dashboard/reports', session: aSession(), me: aFollowUpLeader() });

    const card = await screen.findByRole('region', { name: 'First timers' });
    expect(within(card).queryByRole('switch', { name: 'Every detail' })).not.toBeInTheDocument();
  });

  test('refuses a range over a year before asking', async () => {
    const asked = serveReports();
    const { user } = openReports();

    const card = await screen.findByRole('region', { name: 'First timers' });
    const [day] = within(within(card).getByRole('group', { name: 'From' })).getAllByRole('spinbutton');
    await user.click(day);
    await user.keyboard('01112025');
    await user.click(within(card).getByRole('button', { name: 'Download Excel' }));

    expect(await within(card).findByText('Choose at most a year.')).toBeInTheDocument();
    expect(asked).toEqual([]);
    expect(saveFile).not.toHaveBeenCalled();
  });
});
