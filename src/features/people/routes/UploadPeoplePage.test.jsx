import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { aFollowUpLeader, aMeAs, paginated, someFollowUpStatuses } from '@/test/fixtures';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const PREVIEW = {
  id: 'UP1',
  file_name: 'people.csv',
  expires_at: '2026-12-03T10:00:00Z',
  counts: { ready: 2, problems: 1, existing: 1 },
  ready: [
    { row: 2, name: 'Ada Okafor', phone: '+2348031234567', assign_to: null, follow_up_unknown: false },
    {
      row: 3,
      name: 'Tunde Ade',
      phone: '+2348037654321',
      assign_to: { id: 'K1', name: 'Kemi Ade' },
      follow_up_unknown: false,
    },
  ],
  problems: [{ row: 4, name: 'Bola', reasons: ['Phone: Enter a valid phone number.'] }],
  existing: [
    {
      row: 5,
      name: 'Chi',
      match: { added_by: 'Kemi Ade', added_on: '2026-11-17', declined_on: null, person_id: null },
    },
  ],
};

const csv = () => new File(['First name,Phone\nAda,08031234567'], 'people.csv', { type: 'text/csv' });

const serve = ({ preview = PREVIEW, confirm = { added: 2, skipped: 0 } } = {}) => {
  const seen = { form: null, confirm: null, discarded: false, template: null, previewLoads: 0 };
  server.use(
    http.get(`${API}/people/upload-template`, ({ request }) => {
      seen.template = new URL(request.url).searchParams.get('format');
      return new HttpResponse('First name,Phone', { headers: { 'Content-Type': 'text/csv' } });
    }),
    // Reading a multipart body isn't possible under jsdom, so the test records what was appended (below).
    http.post(`${API}/people/uploads`, ({ request }) => {
      seen.form = request.headers.get('content-type');
      return HttpResponse.json({ data: preview }, { status: 201 });
    }),
    // Like the API: once confirmed (or discarded), the upload is gone.
    http.get(`${API}/people/uploads/UP1`, () => {
      seen.previewLoads += 1;
      return seen.confirm || seen.discarded
        ? HttpResponse.json({ message: 'Not found.', code: 'not_found' }, { status: 404 })
        : HttpResponse.json({ data: preview });
    }),
    http.post(`${API}/people/uploads/UP1/confirm`, async ({ request }) => {
      seen.confirm = await request.json();
      return HttpResponse.json({ data: confirm });
    }),
    http.delete(`${API}/people/uploads/UP1`, () => {
      seen.discarded = true;
      return new HttpResponse(null, { status: 204 });
    }),
    http.get(`${API}/people/assignees`, () => HttpResponse.json(paginated([{ id: 'K1', name: 'Kemi Ade' }]))),
  );
  return seen;
};

const open = (role = 'leader', route = '/dashboard/first-timers/upload') =>
  renderWithApp({
    route,
    session: aSession(),
    me: aMeAs(role, { account: { id: 'U1', name: 'Wale Bello' } }),
  });

/** Says how the file's people came in, which Add needs (phase A). */
async function chooseSource(user, name = 'Outreach') {
  await user.click(await screen.findByRole('radio', { name }));
}

async function chooseAndUpload(user, file = csv()) {
  fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [file] } });
  await user.click(screen.getByRole('checkbox', { name: 'Everyone in this file agreed to be contacted' }));
  await user.click(screen.getByRole('button', { name: 'Upload' }));
}

describe('UploadPeoplePage', () => {
  afterEach(() => vi.restoreAllMocks());

  test('goes back to First timers and fills the width (2C items 5 and 14)', async () => {
    serve();
    open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Upload first timers' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to First timers' })).toHaveAttribute('href', '/dashboard/first-timers');
    expect(screen.getByRole('main').querySelector('[class*="max-w-4xl"]')).toBeNull();
  });

  test('its cards’ titles are headings by their icons', async () => {
    serve();
    open();

    for (const name of ['1. Fill in the template', '2. Upload it']) {
      const card = await screen.findByRole('region', { name });
      expect(within(card).getByRole('heading', { level: 2, name })).toBeInTheDocument();
      expect(card.querySelector('.bg-primary-100')).not.toBeNull();
    }
  });

  test('the preview’s cards are named by the file and Add them, by their icons', async () => {
    serve();
    const { user } = open();
    await screen.findByRole('button', { name: 'Upload' });

    await chooseAndUpload(user);

    for (const name of ['people.csv', 'Add them']) {
      const card = await screen.findByRole('region', { name });
      expect(within(card).getByRole('heading', { level: 2, name })).toBeInTheDocument();
      expect(card.querySelector('.bg-primary-100')).not.toBeNull();
    }
  });

  test('downloads either template', async () => {
    const seen = serve();
    URL.createObjectURL = vi.fn(() => 'blob:t');
    URL.revokeObjectURL = vi.fn();
    const saved = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click() {
      saved.push(this.download);
    });
    const { user } = open();

    await user.click(await screen.findByRole('button', { name: 'Download the CSV template' }));
    await waitFor(() => expect(saved).toEqual(['people-upload-template.csv']));
    expect(seen.template).toBe('csv');
    await user.click(screen.getByRole('button', { name: 'Download the Excel template' }));
    await waitFor(() => expect(saved).toEqual(['people-upload-template.csv', 'people-upload-template.xlsx']));
  });

  test('refuses a file of another type or over 5 MB before sending', async () => {
    const seen = serve();
    const { user } = open();
    await screen.findByRole('button', { name: 'Upload' });

    fireEvent.change(document.querySelector('input[type="file"]'), {
      target: { files: [new File(['x'], 'people.pdf', { type: 'application/pdf' })] },
    });
    expect(await screen.findByText('Choose an .xlsx or .csv file.')).toBeInTheDocument();

    const big = new File(['x'], 'big.csv', { type: 'text/csv' });
    Object.defineProperty(big, 'size', { value: 5 * 1024 * 1024 + 1 });
    fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [big] } });
    expect(await screen.findByText('The file is bigger than 5 MB.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Upload' }));
    expect(seen.form).toBeNull();
  });

  test('shows the server’s reason under the file when it refuses the file', async () => {
    serve();
    server.use(
      http.post(`${API}/people/uploads`, () =>
        HttpResponse.json(
          {
            message: 'Up to 2,000 people per file.',
            code: 'validation_failed',
            errors: { file: ['Up to 2,000 people per file.'] },
          },
          { status: 422 },
        ),
      ),
    );
    const { user } = open();
    await screen.findByRole('button', { name: 'Upload' });

    await chooseAndUpload(user);

    expect(await screen.findByText('Up to 2,000 people per file.')).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Ready/ })).toBeNull();
  });

  test('needs the consent tick', async () => {
    const seen = serve();
    const { user } = open();
    await screen.findByRole('button', { name: 'Upload' });

    fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [csv()] } });
    await user.click(screen.getByRole('button', { name: 'Upload' }));

    expect(
      await screen.findByText('Confirm everyone in this file agreed to be contacted.'),
    ).toBeInTheDocument();
    expect(seen.form).toBeNull();
  });

  test('shows the three groups with counts, and keeps the preview in the address', async () => {
    const seen = serve();
    const appended = [];
    const append = FormData.prototype.append;
    vi.spyOn(FormData.prototype, 'append').mockImplementation(function record(name, value) {
      appended.push([name, typeof value === 'string' ? value : value.name]);
      return append.call(this, name, value);
    });
    const { user, router } = open();
    await screen.findByRole('button', { name: 'Upload' });

    await chooseAndUpload(user);

    expect(await screen.findByRole('tab', { name: 'Ready (2)' })).toBeInTheDocument();
    expect(seen.form).toMatch(/^multipart\/form-data/);
    expect(appended).toEqual([
      ['file', 'people.csv'],
      ['consent', '1'],
    ]);
    expect(router.state.location.search).toBe('?upload=UP1');
    expect(screen.getByRole('tab', { name: 'Problems (1)' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Already in your church (1)' })).toBeInTheDocument();
    expect(screen.getByText('Kemi Ade')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Problems (1)' }));
    expect(await screen.findByText('Phone: Enter a valid phone number.')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Already in your church (1)' }));
    expect(await screen.findByText('Already added by Kemi Ade on 17 Nov 2026.')).toBeInTheDocument();
  });

  test('says when a row names a follow-up person who can’t sign in here (phase O words)', async () => {
    const ready = [{ row: 2, name: 'Ada Okafor', phone: '+2348031234567', assign_to: null, follow_up_unknown: true }];
    serve({ preview: { ...PREVIEW, counts: { ...PREVIEW.counts, ready: 1 }, ready } });
    const { user } = open();
    await screen.findByRole('button', { name: 'Upload' });

    await chooseAndUpload(user);

    expect(await screen.findByText('Not someone who can sign in here, so they’ll go to your choice')).toBeInTheDocument();
  });

  test('says how many of a long group it shows', async () => {
    serve({ preview: { ...PREVIEW, counts: { ...PREVIEW.counts, ready: 1840 } } });
    open('leader', '/dashboard/first-timers/upload?upload=UP1');

    expect(await screen.findByText('Showing 2 of 1,840')).toBeInTheDocument();
  });

  test('lets a leader share them across everyone who gets new first timers (ADR 0022)', async () => {
    const seen = serve();
    const { user, router } = open('leader', '/dashboard/first-timers/upload?upload=UP1');

    await user.click(
      await screen.findByRole('radio', { name: 'Share across everyone who gets new first timers' }),
    );
    expect(screen.queryByRole('button', { name: /Team/ })).not.toBeInTheDocument();
    await chooseSource(user);
    await user.click(screen.getByRole('button', { name: 'Add 2 people' }));

    await waitFor(() => expect(seen.confirm).toEqual({ source: 'outreach', assign: 'share' }));
    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/first-timers'));
    expect(router.state.location.search).toBe('?source=outreach');
    expect(await screen.findByText('2 people added.')).toBeInTheDocument();
  });

  test('tells a worker who gets the rows, and sends their choice as theirs', async () => {
    const seen = serve();
    const { user } = open('worker', '/dashboard/first-timers/upload?upload=UP1');

    expect(
      await screen.findByText('They’ll be assigned to you, or to the follow-up person a row names.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'One person' })).toBeNull();
    await chooseSource(user);
    await user.click(screen.getByRole('button', { name: 'Add 2 people' }));

    await waitFor(() => expect(seen.confirm).toEqual({ source: 'outreach', assign: 'me' }));
  });

  test('asks how the file’s people came in before adding them, and sends it (phase A)', async () => {
    const seen = serve();
    const { user } = open('worker', '/dashboard/first-timers/upload?upload=UP1');

    const how = await screen.findByRole('radiogroup', { name: 'How did they come in?' });
    expect(within(how).getAllByRole('radio')).toHaveLength(3);
    await user.click(screen.getByRole('button', { name: 'Add 2 people' }));
    expect(await screen.findByText('Choose how these people came in.')).toBeInTheDocument();
    expect(seen.confirm).toBeNull();

    await chooseSource(user, 'Personal');
    await user.click(screen.getByRole('button', { name: 'Add 2 people' }));
    await waitFor(() => expect(seen.confirm).toEqual({ source: 'personal', assign: 'me' }));
  });

  test('reports rows someone else added meanwhile', async () => {
    serve({ confirm: { added: 1, skipped: 1 } });
    const { user } = open('worker', '/dashboard/first-timers/upload?upload=UP1');

    await chooseSource(user);
    await user.click(screen.getByRole('button', { name: 'Add 2 people' }));

    expect(
      await screen.findByText('1 person added. 1 was added by someone else in the meantime.'),
    ).toBeInTheDocument();
  });

  test('discards the preview', async () => {
    const seen = serve();
    const { user, router } = open('worker', '/dashboard/first-timers/upload?upload=UP1');

    await user.click(await screen.findByRole('button', { name: 'Discard' }));

    await waitFor(() => expect(seen.discarded).toBe(true));
    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(await screen.findByRole('button', { name: 'Upload' })).toBeInTheDocument();
  });

  test('says an expired preview isn’t available', async () => {
    serve();
    server.use(
      http.get(`${API}/people/uploads/UP1`, () =>
        HttpResponse.json({ message: 'Not found.', code: 'not_found' }, { status: 404 }),
      ),
    );
    open('worker', '/dashboard/first-timers/upload?upload=UP1');

    expect(
      await screen.findByText('This preview isn’t available any more. Upload the file again.'),
    ).toBeInTheDocument();
  });

  test('says the preview is gone when Add finds it expired or already used', async () => {
    serve();
    server.use(
      http.post(`${API}/people/uploads/UP1/confirm`, () =>
        HttpResponse.json({ message: 'Not found.', code: 'not_found' }, { status: 404 }),
      ),
    );
    const { user } = open('worker', '/dashboard/first-timers/upload?upload=UP1');

    await chooseSource(user);
    await user.click(screen.getByRole('button', { name: 'Add 2 people' }));

    expect(
      await screen.findByText('This preview isn’t available any more. Upload the file again.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Not found.')).toBeNull();
  });

  test('says so when Discard fails', async () => {
    serve();
    server.use(
      http.delete(`${API}/people/uploads/UP1`, () =>
        HttpResponse.json(
          { message: 'Something went wrong on our side.', code: 'server_error' },
          { status: 500 },
        ),
      ),
    );
    const { user } = open('worker', '/dashboard/first-timers/upload?upload=UP1');

    await user.click(await screen.findByRole('button', { name: 'Discard' }));

    expect(await screen.findByText('Something went wrong on our side.')).toBeInTheDocument();
  });

  test('names someone already in the church who declined follow-up in the church’s own words (phase M)', async () => {
    server.use(
      http.get(`${API}/follow-up/statuses`, () =>
        HttpResponse.json({ data: someFollowUpStatuses({ reasons: [{ key: 'declined_follow_up', label: 'Asked us to stop' }] }) }),
      ),
    );
    const existing = [{ row: 5, name: 'Chi', match: { added_by: 'Kemi Ade', added_on: '2026-11-17', declined_on: '2026-11-20', person_id: null } }];
    serve({ preview: { ...PREVIEW, existing } });
    const { user } = open('worker', '/dashboard/first-timers/upload?upload=UP1');

    await user.click(await screen.findByRole('tab', { name: 'Already in your church (1)' }));
    expect(await screen.findByText('Marked “Asked us to stop” on 20 Nov 2026.')).toBeInTheDocument();
  });

  test('can’t add anyone when nothing is ready', async () => {
    serve({ preview: { ...PREVIEW, counts: { ready: 0, problems: 1, existing: 1 }, ready: [] } });
    open('worker', '/dashboard/first-timers/upload?upload=UP1');

    expect(await screen.findByRole('button', { name: 'Add 0 people' })).toBeDisabled();
  });
});

describe('uploading members (phase B; phase O: from Members)', () => {
  test('an upload of members asks no source, gives them to nobody, and goes to Members', async () => {
    const preview = {
      ...PREVIEW,
      membership: 'member',
      ready: [
        {
          ...PREVIEW.ready[0],
          match: { membership: 'member', added_by: null, added_on: '2026-10-02', declined_on: null, person_id: null },
        },
        { ...PREVIEW.ready[1], match: null },
      ],
    };
    const seen = serve({ preview });
    const appended = [];
    const append = FormData.prototype.append;
    vi.spyOn(FormData.prototype, 'append').mockImplementation(function record(name, value) {
      appended.push([name, typeof value === 'string' ? value : value.name]);
      return append.call(this, name, value);
    });
    const { user, router } = open('admin', '/dashboard/members/upload');

    expect(await screen.findByRole('heading', { level: 1, name: 'Upload members' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Members' })).toHaveAttribute('href', '/dashboard/members');
    expect(screen.getByText(/Only First name is needed/)).toBeInTheDocument();
    await chooseAndUpload(user);

    await screen.findByRole('tab', { name: 'Ready (2)' });
    expect(appended).toEqual([
      ['file', 'people.csv'],
      ['membership', 'member'],
      ['consent', '1'],
    ]);
    expect(screen.getByText('A member since 2 Oct 2026.')).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: 'How did they come in?' })).not.toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: 'Who gets them' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add 2 people' }));

    await waitFor(() => expect(seen.confirm).toEqual({}));
    // The newest first, so those just added are at the top.
    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/members'));
    expect(router.state.location.search).toBe('?sort=-created_at');
  });

  test('an upload under First timers is of first timers: no question of who’s in the file', async () => {
    serve();
    open('admin');

    await screen.findByRole('button', { name: 'Upload' });
    expect(screen.queryByRole('radiogroup', { name: 'Who’s in this file?' })).not.toBeInTheDocument();
    expect(screen.getByText(/First name and Phone are needed/)).toBeInTheDocument();
  });

  test('only admins upload members', async () => {
    serve();
    open('leader', '/dashboard/members/upload');

    expect(await screen.findByRole('heading', { name: 'You don’t have access to this page' })).toBeInTheDocument();
  });

  test('offers Nobody to leaders, and an Upload button', async () => {
    server.use(http.get(`${API}/people/assignees`, () => HttpResponse.json(paginated([]))));
    const { user } = renderWithApp({ route: '/dashboard/first-timers', session: aSession(), me: aFollowUpLeader() });

    expect(await screen.findByRole('link', { name: 'Upload a list' })).toHaveAttribute('href', '/dashboard/first-timers/upload');
    await user.click(screen.getByRole('button', { name: /Assigned to/ }));
    expect(await screen.findByRole('option', { name: 'Nobody' })).toBeInTheDocument();
    within(screen.getByRole('listbox')).getByRole('option', { name: 'Nobody' });
  });
});

describe('after adding the people', () => {
  test('doesn’t reload the preview it just used up (the API has deleted it), and moves on to First timers', async () => {
    const seen = serve();
    const { user, router } = open('worker', '/dashboard/first-timers/upload?upload=UP1');

    await chooseSource(user);
    await user.click(screen.getByRole('button', { name: 'Add 2 people' }));

    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/first-timers'));
    expect(seen.previewLoads).toBe(1);
    expect(screen.queryByText('This preview isn’t available any more. Upload the file again.')).toBeNull();
  });

  test('while a preview loads, the "Add them" card has its choices’ shape: who they are, who gets them, the buttons', async () => {
    server.use(http.get(`${API}/people/uploads/:id`, () => new Promise(() => {})));
    open('leader', '/dashboard/first-timers/upload?upload=U9');

    const card = (await screen.findByText('Add them', { selector: '[aria-hidden="true"] *' })).closest(
      'section',
    );
    const choices = card.querySelectorAll('[data-skeleton-choices]');
    expect(choices).toHaveLength(2);
    expect(choices[0].lastChild.children).toHaveLength(2);
    expect(choices[1].lastChild.children).toHaveLength(3);
    expect(card.querySelectorAll('[data-skeleton-button]')).toHaveLength(2);
    expect(card.querySelector('.bg-primary-100')).not.toBeNull();
  });
});
