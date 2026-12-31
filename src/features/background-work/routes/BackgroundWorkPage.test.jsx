import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { aMe, paginated } from '@/test/fixtures';
import { titleIconsOf } from '@/test/queries';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// Background work (ADR 0057): super admins see the scheduler, the scheduled
// tasks, the waiting work and the failures, and run, pause, retry and delete.

const FIRST = { timeout: 10_000 };
const NOW = '2026-12-21T10:00:00Z'; // 11:00 am in Lagos

const aTask = (overrides = {}) => ({
  key: 'clean-up',
  name: 'Clean up old records',
  about: 'Deletes what’s run out: sign-in codes, upload previews and old failures.',
  runs: 'Every day at 1:00 am',
  next_run_at: '2026-12-22T00:00:00Z',
  can_pause: true,
  paused: false,
  paused_at: null,
  paused_by: null,
  last: null,
  ...overrides,
});

const aRun = (overrides = {}) => ({
  started_at: '2026-12-21T00:00:00Z',
  finished_at: '2026-12-21T00:00:02Z',
  running: false,
  outcome: 'done',
  seconds: 1.5,
  note: null,
  ...overrides,
});

const TASKS = [
  aTask({ key: 'send-due-messages', name: 'Send scheduled emails', runs: 'Every minute', last: aRun() }),
  aTask({
    key: 'fetch-sermons',
    name: 'Fetch sermons',
    runs: 'Every Monday at 5:00 am',
    last: aRun({ outcome: 'failed', note: 'YouTube refused the key' }),
  }),
  aTask({
    key: 'start-church-days',
    name: 'Send the day’s reminders and birthday emails',
    runs: 'Every hour',
    last: aRun({ finished_at: null, running: true, outcome: null, seconds: null }),
  }),
  aTask(),
  aTask({ key: 'send-waiting-emails', name: 'Send waiting emails', runs: 'Every minute', can_pause: false }),
];

const SUMMARY = {
  scheduler: { last_ran_at: '2026-12-21T09:58:00Z', running: true },
  tasks: TASKS,
  queue: { due: 2, sending: 1, later: 3, next_at: '2026-12-21T10:05:00Z' },
  failed: 1,
};

const aFailure = (overrides = {}) => ({
  id: '0b6f4f9e-7a55-4a4b-9a3e-6a1c2f0e1d01',
  name: 'Event news',
  queue: 'paced',
  failed_at: '2026-12-21T09:30:00Z',
  reason: 'Email to [address] was refused',
  ...overrides,
});

/** Answers the page's two lists and its changes, keeping what each change sent. */
function serve({ summary = {}, failures = [aFailure()], run } = {}) {
  const seen = { runs: [], pauses: [], retries: [], deletes: [] };
  let current = { ...SUMMARY, ...summary };
  let failed = failures;
  server.use(
    http.get(`${API}/background-work`, () => HttpResponse.json({ data: current })),
    http.get(`${API}/background-work/failed`, () => HttpResponse.json(paginated(failed))),
    http.post(`${API}/background-work/tasks/:task/run`, ({ params }) => {
      seen.runs.push(params.task);
      if (run) return run(params.task);
      const task = current.tasks.find((item) => item.key === params.task);
      return HttpResponse.json({ data: task }, { status: 202 });
    }),
    http.put(`${API}/background-work/tasks/:task/paused`, async ({ params, request }) => {
      const body = await request.json();
      seen.pauses.push({ task: params.task, ...body });
      current = {
        ...current,
        tasks: current.tasks.map((item) =>
          item.key === params.task
            ? { ...item, paused: body.paused, paused_by: body.paused ? 'Ada Owner' : null, paused_at: body.paused ? NOW : null }
            : item,
        ),
      };
      return HttpResponse.json({ data: current.tasks.find((item) => item.key === params.task) });
    }),
    http.post(`${API}/background-work/failed/retry`, async ({ request }) => {
      const body = await request.json();
      seen.retries.push(body);
      const count = body.all ? failed.length : 1;
      failed = body.all ? [] : failed.filter((item) => item.id !== body.id);
      return HttpResponse.json({ data: { retried: count } });
    }),
    http.delete(`${API}/background-work/failed`, async ({ request }) => {
      const body = await request.json();
      seen.deletes.push(body);
      const count = body.all ? failed.length : 1;
      failed = body.all ? [] : failed.filter((item) => item.id !== body.id);
      return HttpResponse.json({ data: { deleted: count } });
    }),
  );
  return seen;
}

const open = () =>
  renderWithApp({ route: '/dashboard/settings/background-work', session: aSession(), me: aMe('super_admin') });

const section = (name) => screen.getByRole('region', { name });
const rowOf = (table, name) => within(table).getByRole('row', { name: new RegExp(name) });

beforeEach(() => vi.useFakeTimers({ now: new Date(NOW), toFake: ['Date'] }));
afterEach(() => vi.useRealTimers());

describe('BackgroundWorkPage', () => {
  test('shows when the scheduler last ran', async () => {
    serve();
    open();

    expect(await screen.findByText('The scheduler last ran 2 minutes ago.', {}, FIRST)).toBeInTheDocument();
  });

  test('warns when the scheduler hasn’t run for 3 minutes', async () => {
    serve({ summary: { scheduler: { last_ran_at: '2026-12-21T09:42:00Z', running: false } } });
    open();

    expect(
      await screen.findByText('The scheduler hasn’t run since 10:42 am. Check the cron job in hPanel.', {}, FIRST),
    ).toBeInTheDocument();
  });

  test('warns when the scheduler has never run', async () => {
    serve({ summary: { scheduler: { last_ran_at: null, running: false } } });
    open();

    expect(
      await screen.findByText('The scheduler hasn’t run yet. Check the cron job in hPanel.', {}, FIRST),
    ).toBeInTheDocument();
  });

  test('the scheduler’s state is a strip: green while it runs, amber when it stops (design A)', async () => {
    serve();
    const { unmount } = open();

    await screen.findByText('The scheduler last ran 2 minutes ago.', {}, FIRST);
    const running = screen.getByRole('region', { name: 'Scheduler status' });
    expect(running).toHaveClass('border-l-4', 'border-l-success-solid');
    expect(running.querySelector('svg')).not.toBeNull();
    unmount();

    serve({ summary: { scheduler: { last_ran_at: '2026-12-21T09:42:00Z', running: false } } });
    open();
    await screen.findByText('The scheduler hasn’t run since 10:42 am. Check the cron job in hPanel.', {}, FIRST);
    expect(screen.getByRole('region', { name: 'Scheduler status' })).toHaveClass('border-l-4', 'border-l-warning-solid');
  });

  test('the scheduler’s strip isn’t a live message: its “last ran” changes every minute and isn’t read out each time', async () => {
    serve();
    open();

    await screen.findByText('The scheduler last ran 2 minutes ago.', {}, FIRST);
    expect(within(section('The scheduler')).queryByRole('status')).not.toBeInTheDocument();
    expect(within(section('The scheduler')).queryByRole('alert')).not.toBeInTheDocument();
  });

  test('each section’s title has its round icon (design A)', async () => {
    serve();
    open();

    await screen.findByText('The scheduler last ran 2 minutes ago.', {}, FIRST);
    for (const name of ['The scheduler', 'Waiting work', 'Scheduled tasks', 'Failed work']) {
      expect(titleIconsOf(section(name)), name).toHaveLength(1);
    }
  });

  test('lists every task with when it runs and its last run', async () => {
    serve();
    open();

    const table = await screen.findByRole('table', { name: 'Scheduled tasks' }, FIRST);
    expect(within(table).getAllByRole('row')).toHaveLength(TASKS.length + 1);
    expect(rowOf(table, 'Send scheduled emails')).toHaveTextContent('Done');
    expect(rowOf(table, 'Send scheduled emails')).toHaveTextContent('1.5 s');
    expect(rowOf(table, 'Fetch sermons')).toHaveTextContent('Failed');
    expect(rowOf(table, 'Fetch sermons')).toHaveTextContent('YouTube refused the key');
    expect(rowOf(table, 'Send the day’s reminders and birthday emails')).toHaveTextContent('Running');
    expect(rowOf(table, 'Clean up old records')).toHaveTextContent('Not run yet');
    expect(rowOf(table, 'Clean up old records')).toHaveTextContent('Every day at 1:00 am');
    expect(rowOf(table, 'Clean up old records')).toHaveTextContent('Next: Tue 22 Dec, 1:00 am');

    const waiting = section('Waiting work');
    expect(within(waiting).getByRole('list', { name: 'Waiting work' })).toHaveTextContent('Due now2');
    expect(within(waiting).getByRole('list', { name: 'Waiting work' })).toHaveTextContent('Being sent1');
    expect(within(waiting).getByRole('list', { name: 'Waiting work' })).toHaveTextContent('Waiting for later3');
    expect(within(waiting).getByText('The next is due at 11:05 am.')).toBeInTheDocument();
  });

  test('runs a task now, and pauses and resumes one', async () => {
    const seen = serve();
    const { user } = open();
    const table = await screen.findByRole('table', { name: 'Scheduled tasks' }, FIRST);

    await user.click(within(table).getByRole('button', { name: 'Actions for Fetch sermons' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Run now' }));
    expect(await screen.findByText('Running “Fetch sermons” now.')).toBeInTheDocument();
    expect(seen.runs).toEqual(['fetch-sermons']);

    await user.click(within(table).getByRole('button', { name: 'Actions for Clean up old records' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Pause' }));
    expect(await screen.findByText('Paused “Clean up old records”.')).toBeInTheDocument();
    await waitFor(() => expect(rowOf(table, 'Clean up old records')).toHaveTextContent('Paused'));
    expect(rowOf(table, 'Clean up old records')).toHaveTextContent('by Ada Owner');

    await user.click(within(table).getByRole('button', { name: 'Actions for Clean up old records' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Resume' }));
    expect(await screen.findByText('Resumed “Clean up old records”.')).toBeInTheDocument();
    expect(seen.pauses).toEqual([
      { task: 'clean-up', paused: true },
      { task: 'clean-up', paused: false },
    ]);

    await user.click(within(table).getByRole('button', { name: 'Actions for Send waiting emails' }));
    expect(await screen.findByRole('menuitem', { name: 'Run now' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Pause' })).not.toBeInTheDocument();
  });

  test('says so when a task is already running', async () => {
    serve({
      run: () =>
        HttpResponse.json(
          { message: 'This task is running now. Try again once it has finished.', code: 'task_running', request_id: 'r1' },
          { status: 409 },
        ),
    });
    const { user } = open();
    const table = await screen.findByRole('table', { name: 'Scheduled tasks' }, FIRST);

    await user.click(within(table).getByRole('button', { name: 'Actions for Send the day’s reminders and birthday emails' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Run now' }));

    expect(await screen.findByText('This task is running now. Try again once it has finished.')).toBeInTheDocument();
  });

  test('sends waiting work now', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Send waiting now' }, FIRST));

    expect(await screen.findByText('Sending waiting work now.')).toBeInTheDocument();
    expect(seen.runs).toEqual(['send-waiting-emails']);
  });

  test('retries and deletes one, and all after asking first', async () => {
    const seen = serve({
      failures: [
        aFailure(),
        aFailure({ id: '0b6f4f9e-7a55-4a4b-9a3e-6a1c2f0e1d02', name: 'Sign in code' }),
        aFailure({ id: '0b6f4f9e-7a55-4a4b-9a3e-6a1c2f0e1d03', name: 'Birthday greeting' }),
      ],
    });
    const { user } = open();
    const table = await screen.findByRole('table', { name: 'Failed work' }, FIRST);
    expect(rowOf(table, 'Event news')).toHaveTextContent('Email to [address] was refused');

    await user.click(within(table).getByRole('button', { name: 'Actions for Event news' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Retry' }));
    expect(await screen.findByText('Trying “Event news” again now.')).toBeInTheDocument();
    expect(seen.retries).toEqual([{ id: '0b6f4f9e-7a55-4a4b-9a3e-6a1c2f0e1d01' }]);

    await user.click(await within(table).findByRole('button', { name: 'Actions for Sign in code' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    const deleteOne = await screen.findByRole('alertdialog', { name: 'Delete “Sign in code”?' });
    await user.click(within(deleteOne).getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Deleted “Sign in code”.')).toBeInTheDocument();
    expect(seen.deletes).toEqual([{ id: '0b6f4f9e-7a55-4a4b-9a3e-6a1c2f0e1d02' }]);

    const failedWork = section('Failed work');
    await user.click(within(failedWork).getByRole('button', { name: 'Retry all' }));
    const retryAll = await screen.findByRole('alertdialog', { name: 'Retry all failed work?' });
    await user.click(within(retryAll).getByRole('button', { name: 'Cancel' }));
    expect(seen.retries).toHaveLength(1);

    await user.click(within(failedWork).getByRole('button', { name: 'Retry all' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Retry all' }));
    expect(await screen.findByText('Trying 1 piece of failed work again now.')).toBeInTheDocument();
    expect(seen.retries).toEqual([{ id: '0b6f4f9e-7a55-4a4b-9a3e-6a1c2f0e1d01' }, { all: true }]);
    expect(await screen.findByRole('heading', { name: 'Nothing has failed' })).toBeInTheDocument();

  });

  test('deletes all failed work after asking first', async () => {
    const seen = serve({ failures: [aFailure(), aFailure({ id: '0b6f4f9e-7a55-4a4b-9a3e-6a1c2f0e1d02', name: 'Sign in code' })] });
    const { user } = open();
    await screen.findByRole('table', { name: 'Failed work' }, FIRST);

    await user.click(within(section('Failed work')).getByRole('button', { name: 'Delete all' }));
    const check = await screen.findByRole('alertdialog', { name: 'Delete all failed work?' });
    await user.click(within(check).getByRole('button', { name: 'Delete all' }));

    expect(await screen.findByText('Deleted 2 pieces of failed work.')).toBeInTheDocument();
    expect(seen.deletes).toEqual([{ all: true }]);
  });

  test('while it loads, each section mirrors what it waits for', async () => {
    server.use(
      http.get(`${API}/background-work`, () => new Promise(() => {})),
      http.get(`${API}/background-work/failed`, () => new Promise(() => {})),
    );
    open();

    const page = await screen.findByTestId('background-work-page', {}, FIRST);
    const region = (name) => within(page).getByRole('region', { name });
    expect(region('The scheduler').querySelectorAll('[data-skeleton-scheduler]')).toHaveLength(1);
    // The strip itself, so the loaded strip takes the same room.
    expect(region('The scheduler').querySelector('[data-skeleton-scheduler] .border-l-4')).not.toBeNull();
    expect(region('Waiting work').querySelectorAll('[data-skeleton-compact-stat]')).toHaveLength(3);
    const [tasks, failed] = within(page).getAllByTestId('table-skeleton');
    expect(within(tasks).getAllByRole('columnheader', { hidden: true }).map((cell) => cell.textContent)).toEqual([
      'Task',
      'Runs',
      'Last run',
      'Actions',
    ]);
    expect(within(tasks).getAllByRole('row', { hidden: true })).toHaveLength(8);
    expect(within(failed).getAllByRole('columnheader', { hidden: true }).map((cell) => cell.textContent)).toEqual([
      'What',
      'Why it failed',
      'When',
      'Actions',
    ]);
  });

  test('a page that can’t load says so, and can be asked again', async () => {
    serve();
    let calls = 0;
    server.use(
      http.get(`${API}/background-work`, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({ message: 'Down', code: 'server_error', request_id: 'r2' }, { status: 500 })
          : HttpResponse.json({ data: SUMMARY });
      }),
    );
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Try again' }, FIRST));

    expect(await screen.findByRole('table', { name: 'Scheduled tasks' })).toBeInTheDocument();
  });

  test('shows Nothing has failed when nothing has', async () => {
    serve({ summary: { failed: 0 }, failures: [] });
    open();

    expect(await screen.findByRole('heading', { name: 'Nothing has failed' }, FIRST)).toBeInTheDocument();
    expect(within(section('Failed work')).queryByRole('button', { name: 'Retry all' })).not.toBeInTheDocument();
  });
});
