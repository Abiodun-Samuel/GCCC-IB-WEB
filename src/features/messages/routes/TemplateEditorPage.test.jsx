import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, aMessageTemplate, anEmailImage, paginated } from '@/test/fixtures';
import { aSession, pathOf, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const WELCOME = aMessageTemplate({ id: 'T1', name: 'Welcome', subject: 'Welcome, {first_name}', body_html: '<p>Hello {first_name}</p>' });

/** Serves the templates; records saves and deletes. */
function serve() {
  const seen = { created: null, updated: null, deleted: null };
  server.use(
    http.get(`${API}/message-templates`, () => HttpResponse.json(paginated([WELCOME]))),
    http.post(`${API}/message-templates`, async ({ request }) => {
      seen.created = await request.json();
      return HttpResponse.json({ data: aMessageTemplate({ id: 'T9', ...seen.created }) }, { status: 201 });
    }),
    http.patch(`${API}/message-templates/:id`, async ({ request, params }) => {
      seen.updated = { id: params.id, ...(await request.json()) };
      return HttpResponse.json({ data: { ...WELCOME, ...seen.updated } });
    }),
    http.delete(`${API}/message-templates/:id`, ({ params }) => {
      seen.deleted = params.id;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return seen;
}

const open = (route) => renderWithApp({ route, session: aSession(), me: aMe('admin') });

describe('TemplateEditorPage', () => {
  test('saves a new template, then shows the templates', async () => {
    const seen = serve();
    const { user, router } = open('/dashboard/messages/templates/new');

    await user.type(await screen.findByLabelText('Name'), 'Thank you');
    await user.type(screen.getByLabelText(/Subject/), 'Thanks for coming');
    await user.click(screen.getByRole('textbox', { name: 'Message' }));
    await user.click(screen.getByRole('button', { name: 'Insert' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Their first name' }));
    await user.click(screen.getByRole('button', { name: 'Save template' }));

    await waitFor(() => expect(seen.created).not.toBeNull());
    expect(seen.created).toEqual({ name: 'Thank you', subject: 'Thanks for coming', body_html: '<p>{first_name}</p>' });
    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/messages'));
    expect(router.state.location.search).toBe('?tab=templates');
    expect(await screen.findByText('Template saved')).toBeInTheDocument();
  });

  test('changes a template', async () => {
    const seen = serve();
    const { user } = open('/dashboard/messages/templates/T1');

    const name = await screen.findByLabelText('Name');
    expect(name).toHaveValue('Welcome');
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveTextContent('Hello {first_name}');
    await user.clear(name);
    await user.type(name, 'First welcome');
    await user.click(screen.getByRole('button', { name: 'Save template' }));

    await waitFor(() => expect(seen.updated).toMatchObject({ id: 'T1', name: 'First welcome', subject: 'Welcome, {first_name}' }));
  });

  test('deletes a template after asking', async () => {
    const seen = serve();
    const { user, router } = open('/dashboard/messages/templates/T1');

    await user.click(await screen.findByRole('button', { name: 'Delete template' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete template' }));

    await waitFor(() => expect(seen.deleted).toBe('T1'));
    await waitFor(() => expect(pathOf(router)).toBe('/dashboard/messages'));
  });

  test('says so when the template is gone', async () => {
    serve();
    open('/dashboard/messages/templates/GONE');

    expect(await screen.findByText('This template isn’t here')).toBeInTheDocument();
  });

  test('needs a name, a subject and some words', async () => {
    const seen = serve();
    const { user } = open('/dashboard/messages/templates/new');

    await user.click(await screen.findByRole('button', { name: 'Save template' }));

    expect(await screen.findByText('Name the template.')).toBeInTheDocument();
    expect(screen.getByText('Write a subject.')).toBeInTheDocument();
    expect(screen.getByText('Write the message.')).toBeInTheDocument();
    expect(seen.created).toBeNull();
  });
});

describe('editing the first-timer welcome (2E, ADR 0023)', () => {
  const FIRST_TIMER_WELCOME = aMessageTemplate({
    id: 'TW',
    name: 'First-timer welcome',
    subject: 'Welcome to {church_name}',
    body_html: '<p>Dear {first_name}, connect with us on: {social_links}</p>',
    kind: 'first_timer_welcome',
    can_delete: false,
  });

  test('Placeholders is a card with its heading by its icon (design A)', async () => {
    server.use(http.get(`${API}/message-templates`, () => HttpResponse.json(paginated([FIRST_TIMER_WELCOME, WELCOME]))));
    open('/dashboard/messages/templates/TW');

    await screen.findByDisplayValue('First-timer welcome');
    const help = screen.getByRole('region', { name: 'Placeholders' });
    expect(within(help).getByRole('heading', { level: 2, name: 'Placeholders' })).toBeInTheDocument();
    expect(help.querySelector('.bg-primary-100')).not.toBeNull();
  });

  test('offers {social_links} and can’t be deleted', async () => {
    server.use(http.get(`${API}/message-templates`, () => HttpResponse.json(paginated([FIRST_TIMER_WELCOME, WELCOME]))));
    open('/dashboard/messages/templates/TW');

    expect(await screen.findByDisplayValue('First-timer welcome')).toBeInTheDocument();
    expect(screen.getByText('{social_links}')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete template' })).not.toBeInTheDocument();
  });

  test('a first timer’s welcome doesn’t offer how they sign in, in the help or the Insert menu (phase O)', async () => {
    server.use(http.get(`${API}/message-templates`, () => HttpResponse.json(paginated([FIRST_TIMER_WELCOME, WELCOME]))));
    const { user } = open('/dashboard/messages/templates/TW');

    await screen.findByDisplayValue('First-timer welcome');
    expect(screen.queryByText('{sign_in_details}')).not.toBeInTheDocument();
    await user.click(screen.getByRole('textbox', { name: 'Message' }));
    await user.click(screen.getByRole('button', { name: 'Insert' }));
    expect(await screen.findByRole('menuitem', { name: /church’s name/ })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /sign in/ })).not.toBeInTheDocument();
  });

  test('every template offers the church’s links and how they sign in (phase B)', async () => {
    serve();
    open('/dashboard/messages/templates/T1');

    expect(await screen.findByRole('button', { name: 'Delete template' })).toBeInTheDocument();
    expect(screen.getByText('{social_links}')).toBeInTheDocument();
    expect(screen.getByText('{sign_in_details}')).toBeInTheDocument();
  });
});

describe('pictures in a template (phase B, spec 17.4)', () => {
  const PICNIC = anEmailImage({ id: 'I1', file_name: 'Church picnic.jpg', width: 800 });
  const CHOIR = anEmailImage({
    id: 'I2',
    file_name: 'Choir.png',
    url: 'https://res.cloudinary.com/demo/image/upload/c_limit,w_1200/q_auto/v1/gccc/email-images/choir.png',
    width: 320,
  });

  /** Serves the templates and the picture library; records an upload's content type. */
  function servePictures() {
    const seen = serve();
    seen.uploaded = null;
    server.use(
      http.get(`${API}/email-images`, () => HttpResponse.json(paginated([PICNIC, CHOIR], { per_page: 30 }))),
      http.post(`${API}/email-images`, async ({ request }) => {
        // jsdom's files can't be read back out of a request body here, so only
        // the kind of body is checked; e2e/email-images.spec.js uploads for real.
        seen.uploaded = request.headers.get('content-type');
        return HttpResponse.json({ data: PICNIC }, { status: 201 });
      }),
    );
    return seen;
  }

  async function writeTemplate(user) {
    await user.type(await screen.findByLabelText('Name'), 'Picnic');
    await user.type(screen.getByLabelText(/Subject/), 'Picnic on Saturday');
    await user.click(screen.getByRole('textbox', { name: 'Message' }));
    await user.click(screen.getByRole('button', { name: 'Picture' }));
    return screen.findByRole('dialog', { name: 'Add a picture' });
  }

  test('uploads a picture into the template, which is all it needs', async () => {
    const seen = servePictures();
    const { user } = open('/dashboard/messages/templates/new');

    const dialog = await writeTemplate(user);
    await user.upload(dialog.querySelector('input[type="file"]'), new File(['jpeg'], 'picnic.jpg', { type: 'image/jpeg' }));
    await user.type(within(dialog).getByRole('textbox', { name: /^Describe the picture/ }), 'Our picnic');
    await user.click(within(dialog).getByRole('button', { name: 'Insert' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: 'Save template' }));

    await waitFor(() => expect(seen.created).not.toBeNull());
    expect(seen.uploaded).toMatch(/^multipart\/form-data/);
    expect(seen.created.body_html).toContain(`<img src="${PICNIC.url}" alt="Our picnic" width="600">`);
  });

  test('refuses a file that isn’t a picture before uploading it', async () => {
    const seen = servePictures();
    const { user } = open('/dashboard/messages/templates/new');

    const dialog = await writeTemplate(user);
    // The picker only suggests picture types; a file of any kind can still be chosen.
    await userEvent
      .setup({ applyAccept: false })
      .upload(dialog.querySelector('input[type="file"]'), new File(['<svg></svg>'], 'notes.svg', { type: 'image/svg+xml' }));
    await user.click(within(dialog).getByRole('button', { name: 'Insert' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Choose a JPEG, PNG, GIF or WebP picture up to 5 MB.');
    expect(seen.uploaded).toBeNull();
  });

  test('picks a picture from the library', async () => {
    const seen = servePictures();
    const { user } = open('/dashboard/messages/templates/new');

    const dialog = await writeTemplate(user);
    await user.click(within(dialog).getByRole('tab', { name: 'Uploaded' }));
    await user.click(await within(dialog).findByRole('radio', { name: 'Choir.png' }));
    await user.click(within(dialog).getByRole('button', { name: 'Insert' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: 'Save template' }));

    await waitFor(() => expect(seen.created).not.toBeNull());
    expect(seen.created.body_html).toContain(`<img src="${CHOIR.url}" alt="" width="320">`);
    expect(seen.uploaded).toBeNull();
  });

  test('while the uploaded pictures load, shows their grid’s shape', async () => {
    serve();
    const pending = {};
    server.use(
      http.get(
        `${API}/email-images`,
        () => new Promise((resolve) => (pending.release = () => resolve(HttpResponse.json(paginated([PICNIC, CHOIR], { per_page: 30 }))))),
      ),
    );
    const { user } = open('/dashboard/messages/templates/new');

    const dialog = await writeTemplate(user);
    await user.click(within(dialog).getByRole('tab', { name: 'Uploaded' }));
    const skeleton = await within(dialog).findByTestId('picture-choices-skeleton');

    await waitFor(() => expect(pending.release).toBeTypeOf('function'));
    pending.release();
    const choices = await within(dialog).findByRole('radiogroup', { name: 'Uploaded pictures' });
    expect(choices.className).toBe(skeleton.className);
    expect(within(choices).getAllByRole('radio')).toHaveLength(2);
  });
});
