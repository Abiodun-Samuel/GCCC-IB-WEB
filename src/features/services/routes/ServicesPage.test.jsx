import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, aService, paginated } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// The church's services (phase D; phase O: onsite or online, a meeting link, an optional end, no "counts as").
const FIRST = { timeout: 10_000 };
const SUNDAY = aService();
const TUESDAY = aService({
  id: '01JSERVICETUESDAY000000000',
  name: 'Tuesday service',
  weekday: 2,
  starts_at: '17:15',
  can: { delete: true },
});
const FRIDAY = aService({
  id: '01JSERVICEFRIDAY0000000000',
  name: 'Friday service',
  weekday: 5,
  mode: 'online',
  starts_at: '17:30',
  meeting_url: 'https://meet.example.org/friday',
});
const CAROL = aService({
  id: '01JSERVICECAROL00000000000',
  name: 'Carol service',
  kind: 'one_off',
  weekday: null,
  held_on: '2026-12-20',
  starts_at: '17:00',
  ends_at: '19:30',
  can: { delete: true },
});
const COLUMNS = ['Service', 'When', 'Where', 'Actions'];

/** Serves the services, and records what was added, changed and deleted. */
function serve(services = [SUNDAY, TUESDAY, FRIDAY, CAROL]) {
  let list = [...services];
  const seen = { created: null, changed: null, deleted: null };
  server.use(
    http.get(`${API}/services`, () => HttpResponse.json(paginated(list))),
    http.post(`${API}/services`, async ({ request }) => {
      seen.created = await request.json();
      const service = aService({
        id: '01JSERVICENEW0000000000000',
        ...seen.created,
        held_on: seen.created.held_on ?? null,
        can: { delete: true },
      });
      list = [...list, service];
      return HttpResponse.json({ data: service }, { status: 201 });
    }),
    http.patch(`${API}/services/:id`, async ({ params, request }) => {
      seen.changed = { id: params.id, body: await request.json() };
      list = list.map((service) =>
        service.id === params.id ? { ...service, ...seen.changed.body } : service,
      );
      return HttpResponse.json({ data: list.find((service) => service.id === params.id) });
    }),
    http.delete(`${API}/services/:id`, ({ params }) => {
      seen.deleted = params.id;
      list = list.filter((service) => service.id !== params.id);
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return seen;
}

const open = () => renderWithApp({ route: '/dashboard/services', session: aSession(), me: aMe('admin') });
const rowOf = async (name) => {
  const table = await screen.findByRole('table', { name: 'Services' }, FIRST);
  return within(table)
    .getAllByRole('row')
    .find((row) => row.textContent.includes(name));
};
const choose = async (user, dialog, field, option) => {
  // A select's button is named by its value, then its label.
  await user.click(within(dialog).getByRole('button', { name: new RegExp(field) }));
  await user.click(await screen.findByRole('option', { name: option }));
};
const addDialog = async (user) => {
  await user.click(await screen.findByRole('button', { name: 'Add a service' }, FIRST));
  return screen.findByRole('dialog', { name: 'Add a service' });
};

describe('ServicesPage', () => {
  test('lists each service with when and where it is, on the 12-hour clock, and an online one’s meeting link', async () => {
    serve();
    open();

    const table = await screen.findByRole('table', { name: 'Services' }, FIRST);
    expect(screen.getByRole('heading', { level: 1, name: 'Services' })).toBeInTheDocument();
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(COLUMNS);
    expect(await rowOf('Sunday service')).toHaveTextContent('Sundays at 8:00 am');
    expect(await rowOf('Sunday service')).toHaveTextContent('Onsite');
    expect(await rowOf('Tuesday service')).toHaveTextContent('Tuesdays at 5:15 pm');
    const friday = await rowOf('Friday service');
    expect(friday).toHaveTextContent('Fridays at 5:30 pm');
    expect(friday).toHaveTextContent('Online');
    expect(within(friday).getByRole('link', { name: /Meeting link/ })).toHaveAttribute(
      'href',
      'https://meet.example.org/friday',
    );
    expect(await rowOf('Carol service')).toHaveTextContent('Sun 20 Dec 2026, 5:00 pm to 7:30 pm');
    expect(table).not.toHaveTextContent(/Counts/);
  });

  test('adds a weekly onsite service with no end time', async () => {
    const seen = serve();
    const { user } = open();

    const dialog = await addDialog(user);
    await user.type(within(dialog).getByLabelText('Name'), 'Prayer meeting');
    await choose(user, dialog, 'Day', 'Wednesday');
    await choose(user, dialog, 'Starts', '6:00 pm');
    expect(within(dialog).queryByLabelText(/Meeting link/)).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Add service' }));

    expect(await screen.findByText('Service added')).toBeInTheDocument();
    expect(seen.created).toEqual({
      name: 'Prayer meeting',
      kind: 'weekly',
      mode: 'onsite',
      weekday: 3,
      starts_at: '18:00',
      ends_at: null,
      meeting_url: null,
    });
  });

  test('adds an online service with its meeting link', async () => {
    const seen = serve();
    const { user } = open();

    const dialog = await addDialog(user);
    await user.type(within(dialog).getByLabelText('Name'), 'Saturday prayer');
    await choose(user, dialog, 'Day', 'Saturday');
    await user.click(within(dialog).getByRole('radio', { name: 'Online' }));
    await user.type(within(dialog).getByLabelText(/Meeting link/), '  https://meet.example.org/sat  ');
    await choose(user, dialog, 'Starts', '6:00 am');
    await choose(user, dialog, 'Ends', '7:00 am');
    await user.click(within(dialog).getByRole('button', { name: 'Add service' }));

    await waitFor(() =>
      expect(seen.created).toEqual({
        name: 'Saturday prayer',
        kind: 'weekly',
        mode: 'online',
        weekday: 6,
        starts_at: '06:00',
        ends_at: '07:00',
        meeting_url: 'https://meet.example.org/sat',
      }),
    );
  });

  test('says what’s missing or wrong before sending: the time, a link that isn’t https, an end before the start', async () => {
    const seen = serve();
    const { user } = open();

    const dialog = await addDialog(user);
    await user.type(within(dialog).getByLabelText('Name'), 'Vigil');
    await choose(user, dialog, 'Day', 'Friday');
    await user.click(within(dialog).getByRole('button', { name: 'Add service' }));
    expect(await within(dialog).findByText('Choose a time.')).toBeInTheDocument();

    await choose(user, dialog, 'Starts', '10:00 pm');
    await choose(user, dialog, 'Ends', '8:00 pm');
    await user.click(within(dialog).getByRole('radio', { name: 'Online' }));
    await user.type(within(dialog).getByLabelText(/Meeting link/), 'meet.example.org/vigil');
    await user.click(within(dialog).getByRole('button', { name: 'Add service' }));

    expect(await within(dialog).findByText('It must end after it starts.')).toBeInTheDocument();
    expect(within(dialog).getByText('Enter the full link, starting with https://.')).toBeInTheDocument();
    expect(seen.created).toBeNull();
  });

  test('edits a service: an end time added, its kind never sent', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(
      within(await rowOf('Sunday service')).getByRole('button', { name: 'Actions for Sunday service' }),
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit Sunday service' });
    expect(within(dialog).queryByRole('radiogroup', { name: 'How often' })).not.toBeInTheDocument();
    await choose(user, dialog, 'Ends', '10:00 am');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Service saved')).toBeInTheDocument();
    expect(seen.changed).toEqual({
      id: SUNDAY.id,
      body: {
        name: 'Sunday service',
        mode: 'onsite',
        weekday: 0,
        starts_at: '08:00',
        ends_at: '10:00',
        meeting_url: null,
      },
    });
  });

  test('an online service moved onsite loses its meeting link', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(
      within(await rowOf('Friday service')).getByRole('button', { name: 'Actions for Friday service' }),
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit Friday service' });
    expect(within(dialog).getByLabelText(/Meeting link/)).toHaveValue('https://meet.example.org/friday');
    await user.click(within(dialog).getByRole('radio', { name: 'Onsite' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(seen.changed?.body).toMatchObject({ mode: 'onsite', meeting_url: null }));
  });

  test('archives a weekly service and deletes a one-off nothing was recorded for', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(
      within(await rowOf('Sunday service')).getByRole('button', { name: 'Actions for Sunday service' }),
    );
    expect(screen.queryByRole('menuitem', { name: 'Delete' })).not.toBeInTheDocument();
    await user.click(await screen.findByRole('menuitem', { name: 'Archive' }));
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Archive service' }),
    );
    await waitFor(() => expect(seen.changed).toEqual({ id: SUNDAY.id, body: { archived: true } }));
    expect(await rowOf('Sunday service')).toHaveTextContent('Archived');

    await user.click(
      within(await rowOf('Carol service')).getByRole('button', { name: 'Actions for Carol service' }),
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete service' }),
    );
    await waitFor(() => expect(seen.deleted).toBe(CAROL.id));
  });

  test('the loading state mirrors the table', async () => {
    server.use(http.get(`${API}/services`, () => new Promise(() => {})));
    open();

    const skeleton = await screen.findByTestId('table-skeleton', {}, FIRST);
    expect([...skeleton.querySelectorAll('thead th')].map((th) => th.textContent)).toEqual(COLUMNS);
  });
});
