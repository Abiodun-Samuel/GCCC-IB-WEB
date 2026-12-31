import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { TOUCH_WIDTH } from '@/components/ui/controlSize';
import { aFollowUpLeader, aMe } from '@/test/fixtures';
import { titleIconsOf } from '@/test/queries';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const SECTION_OF = {
  gender: 'about', home_address: 'home', birthday: 'about', occupation: 'about', student: 'about', born_again: 'next',
  heard_about: 'visit', invited_by: 'visit', service_feedback: 'visit', prayer_request: 'next', membership_interest: 'next', whatsapp_group: 'next',
};
// The default layout (2D item 4): every built-in shown and required, in the API's order.
const ALL = Object.entries(SECTION_OF).map(([key, section]) => ({ key, section, shown: true, required: true }));
const SONG = { key: 'custom_01jsong', section: 'about', shown: true, required: false, type: 'short', label: 'Favourite song?' };
const GRID = Array.from({ length: 21 }, (_, y) => Array.from({ length: 21 }, (_, x) => ((x * y) % 3 ? '0' : '1')).join(''));
const settings = (overrides = {}) => ({
  url: 'http://localhost:5173/first-timer',
  city: 'Lagos',
  questions: ALL,
  qr: { size: 21, rows: GRID },
  ...overrides,
});

const serve = (data = settings()) => {
  const seen = { body: null };
  server.use(
    http.get(`${API}/church/first-timer-form`, () => HttpResponse.json({ data })),
    http.patch(`${API}/church/first-timer-form`, async ({ request }) => {
      seen.body = await request.json();
      // Saving gives a new question a key, as the API does.
      const questions = seen.body.questions.map((question, index) => (question.key ? question : { ...question, key: `custom_new${index}` }));
      return HttpResponse.json({ data: { ...data, questions } });
    }),
  );
  return seen;
};

const open = (role = 'admin') =>
  renderWithApp({ route: '/dashboard/settings/first-timer-form', session: aSession(), me: aMe(role, { church: { name: 'GCCC Ojodu' } }) });

describe('FirstTimerFormSettingsPage', () => {
  afterEach(() => vi.restoreAllMocks());

  test('shows the link, the QR code and each question with Shown and Required, by section (2D item 4)', async () => {
    serve();
    open();

    expect(await screen.findByRole('heading', { level: 1, name: 'First-timer form' })).toBeInTheDocument();
    expect(await screen.findByText('http://localhost:5173/first-timer')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'QR code for GCCC Ojodu’s first-timer form' })).toBeInTheDocument();
    const address = screen.getByRole('group', { name: 'Home address' });
    expect(within(address).getByRole('switch', { name: 'Shown' })).toBeChecked();
    expect(within(address).getByRole('switch', { name: 'Required' })).toBeChecked();
    // Twelve built-in questions (email is always asked now, 2E), each with Shown and Required.
    expect(screen.getAllByRole('switch')).toHaveLength(24);
    // Each section's questions are a list, one item per question (axe's list rule).
    const lists = screen.getAllByRole('heading', { level: 3 }).map((heading) => within(heading.closest('section')).getByRole('list'));
    expect(lists.flatMap((list) => within(list).getAllByRole('listitem'))).toHaveLength(ALL.length);
    expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual(['About you', 'Where you live', 'Your visit', 'Next steps']);
    expect(screen.queryByRole('group', { name: /Date of visit/ })).toBeNull();
    // Icon-only, so square: a control’s width on touch screens (2D item 8).
    expect(screen.getByRole('button', { name: 'Move “Gender” down' })).toHaveClass('min-w-7.5', TOUCH_WIDTH);
  });

  test('while loading, draws one row per question in its section, as the builder does', async () => {
    const pending = {};
    server.use(
      http.get(
        `${API}/church/first-timer-form`,
        () =>
          new Promise((resolve) => {
            pending.release = () => resolve(HttpResponse.json({ data: settings() }));
          }),
      ),
    );
    open();

    await screen.findByRole('heading', { level: 1, name: 'First-timer form' });
    await waitFor(() => expect(document.querySelectorAll('[data-skeleton-row]')).toHaveLength(ALL.length));
    // The skeleton can draw before the request reaches the handler on a busy machine.
    await waitFor(() => expect(pending.release).toBeTypeOf('function'));
    pending.release();

    // Each loaded row has its two switches, Shown and Required.
    await waitFor(() => expect(screen.getAllByRole('switch')).toHaveLength(ALL.length * 2));
    expect(document.querySelectorAll('[data-skeleton-row]')).toHaveLength(0);
  });

  test('lays the link, the QR code and the questions out as sections across the page (2C item 5)', async () => {
    serve();
    open();

    expect(await screen.findByRole('region', { name: 'Link' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'QR code' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Questions' })).toBeInTheDocument();
    expect(screen.getByRole('main').querySelector('.max-w-2xl')).toBeNull();
  });

  test('each section’s title has its round icon, loading and loaded (design A)', async () => {
    const pending = {};
    server.use(
      http.get(
        `${API}/church/first-timer-form`,
        () =>
          new Promise((resolve) => {
            pending.release = () => resolve(HttpResponse.json({ data: settings() }));
          }),
      ),
    );
    open();

    const sections = ['Link', 'QR code', 'Questions'];
    await waitFor(() => expect(document.querySelectorAll('[data-skeleton-row]')).toHaveLength(ALL.length));
    for (const name of sections) expect(titleIconsOf(screen.getByRole('region', { name })), name).toHaveLength(1);
    await waitFor(() => expect(pending.release).toBeTypeOf('function'));
    pending.release();

    await waitFor(() => expect(screen.getAllByRole('switch')).toHaveLength(ALL.length * 2));
    for (const name of sections) expect(titleIconsOf(screen.getByRole('region', { name })), name).toHaveLength(1);
  });

  test('opens the form in a new tab (2C item 6)', async () => {
    serve();
    open();

    const link = await screen.findByRole('link', { name: /Open form/ });
    expect(link).toHaveAttribute('href', 'http://localhost:5173/first-timer');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  test('copies the link', async () => {
    serve();
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Copy link' }));

    expect(await navigator.clipboard.readText()).toBe('http://localhost:5173/first-timer');
    expect(await screen.findByText('Link copied')).toBeInTheDocument();
  });

  test('downloads the QR code as SVG and PNG', async () => {
    serve();
    URL.createObjectURL = vi.fn(() => 'blob:qr');
    URL.revokeObjectURL = vi.fn();
    const saved = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click() {
      saved.push(this.download);
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect: () => {}, set fillStyle(_) {} });
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done, type) => done(new Blob(['png'], { type })));
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Download SVG' }));
    await user.click(screen.getByRole('button', { name: 'Download PNG' }));

    await waitFor(() => expect(saved).toEqual(['first-timer-qr.svg', 'first-timer-qr.png']));
  });

  test('says so when the browser can’t make the PNG', async () => {
    serve();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect: () => {}, set fillStyle(_) {} });
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) => done(null));
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Download PNG' }));

    expect(await screen.findByText('We couldn’t make the PNG. Download the SVG instead.')).toBeInTheDocument();
  });

  test('saves what is shown, what is required, the order, and a new question of the church’s own (2D item 4)', async () => {
    const seen = serve();
    const { user } = open();

    const occupation = await screen.findByRole('group', { name: 'Occupation' });
    await user.click(within(occupation).getByRole('switch', { name: 'Shown' }));
    expect(within(occupation).getByRole('switch', { name: 'Required' })).toBeDisabled();
    await user.click(within(screen.getByRole('group', { name: 'Prayer request' })).getByRole('switch', { name: 'Required' }));
    await user.click(screen.getByRole('button', { name: 'Move “Who invited you?” up' }));

    await user.click(screen.getByRole('button', { name: 'Add a question' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a question' });
    await user.type(within(dialog).getByLabelText('Question'), 'Which service did you attend?');
    await user.click(within(dialog).getByRole('radio', { name: 'Choose from a list' }));
    await user.click(within(dialog).getByRole('button', { name: /Section/ }));
    await user.click(await screen.findByRole('option', { name: 'Your visit' }));
    await user.type(within(dialog).getByLabelText('Options, one per line'), 'First{Enter}Second');
    await user.click(within(dialog).getByRole('button', { name: 'Add question' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(seen.body).not.toBeNull());
    const byKey = Object.fromEntries(seen.body.questions.filter((question) => question.key).map((question) => [question.key, question]));
    expect(byKey.occupation).toMatchObject({ shown: false });
    expect(byKey.prayer_request).toMatchObject({ shown: true, required: false });
    expect(seen.body.questions.filter((question) => question.section === 'visit').map((question) => question.key ?? question.label)).toEqual([
      'invited_by',
      'heard_about',
      'service_feedback',
      'Which service did you attend?',
    ]);
    expect(seen.body.questions.find((question) => question.key === null)).toEqual({
      key: null,
      section: 'visit',
      shown: true,
      required: true,
      type: 'choice',
      label: 'Which service did you attend?',
      options: ['First', 'Second'],
    });
    expect(await screen.findByText('Form saved')).toBeInTheDocument();
  });

  test('edits and deletes a question of the church’s own', async () => {
    const seen = serve(settings({ questions: [...ALL, SONG] }));
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Actions for Favourite song?' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit question' });
    await user.clear(within(dialog).getByLabelText('Question'));
    await user.type(within(dialog).getByLabelText('Question'), 'Your favourite song?');
    await user.click(within(dialog).getByRole('button', { name: 'Save question' }));
    expect(screen.getByRole('group', { name: 'Your favourite song?' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Actions for Your favourite song?' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    expect(screen.queryByRole('group', { name: 'Your favourite song?' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(seen.body.questions.map((question) => question.key)).not.toContain('custom_01jsong'));
  });

  test('says what is always asked, and what the home address asks', async () => {
    serve();
    open();

    expect(await screen.findByText('Always asked, and required: first name, phone, email and the consent line.')).toBeInTheDocument();
    expect(screen.getByText(/Street address, area, city or town, state and nearest landmark/)).toBeInTheDocument();
  });

  test('is in the admin’s menu, and only the admin’s', async () => {
    serve();
    open('admin');
    expect(await screen.findByRole('link', { name: 'First-timer form' })).toHaveAttribute('href', '/dashboard/settings/first-timer-form');
  });
});

describe('the First-timer form menu item', () => {
  test('is not shown to Follow-up leaders', async () => {
    renderWithApp({ route: '/dashboard', session: aSession(), me: aFollowUpLeader() });

    await screen.findByRole('navigation', { name: 'Main' });
    expect(within(screen.getByRole('navigation', { name: 'Main' })).queryByRole('link', { name: 'First-timer form' })).toBeNull();
  });
});
