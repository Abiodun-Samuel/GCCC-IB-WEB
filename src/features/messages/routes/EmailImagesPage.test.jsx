import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aMe, anEmailImage, paginated } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

const UNUSED = anEmailImage({ id: 'I1', file_name: 'Church picnic.jpg' });
const USED = anEmailImage({
  id: 'I2',
  file_name: 'Choir.png',
  used_in: [
    { type: 'template', id: 'T1', name: 'Welcome' },
    { type: 'message', id: 'M1', name: 'Picnic on Saturday' },
    { type: 'birthday_message', id: 'P1', name: 'Bola Ade' },
  ],
});
const THEIRS = anEmailImage({ id: 'I3', file_name: 'Hall.jpg', uploaded_by: { id: 'A2', name: 'Tunde Bello' }, can_delete: false });
const USES = [
  { type: 'template', id: 'T1', name: 'Welcome' },
  { type: 'message', id: 'M2', name: 'Harvest' },
];

/** Serves the library; records deletes, answering each with `deleteAnswer` (204 by default). */
function serve({ images = [UNUSED, USED, THEIRS], deleteAnswer } = {}) {
  const seen = { deleted: null };
  server.use(
    http.get(`${API}/email-images`, () =>
      HttpResponse.json(paginated(images.filter((image) => image.id !== seen.deleted), { per_page: 30 })),
    ),
    http.delete(`${API}/email-images/:id`, ({ params }) => {
      if (deleteAnswer) return deleteAnswer;
      seen.deleted = params.id;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return seen;
}

const open = () => renderWithApp({ route: '/dashboard/messages/images', session: aSession(), me: aMe('admin') });

/** The card of the picture with this file name. */
const card = async (name) => (await screen.findByRole('heading', { level: 2, name })).closest('li');

describe('EmailImagesPage', () => {
  test('shows every picture, who added it, and where it’s used', async () => {
    serve();
    open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Images' })).toBeInTheDocument();
    const list = await screen.findByRole('list', { name: 'Pictures' });
    expect(within(list).getAllByRole('heading', { level: 2 })).toHaveLength(3);

    const used = await card('Choir.png');
    expect(within(used).getByText('Welcome (template)')).toBeInTheDocument();
    expect(within(used).getByText('Picnic on Saturday (scheduled message)')).toBeInTheDocument();
    expect(within(used).getByText('Bola Ade (birthday email)')).toBeInTheDocument();
    const unused = await card('Church picnic.jpg');
    expect(within(unused).getByText('Not in any template or email waiting to go.')).toBeInTheDocument();
    expect(within(unused).getByText(/Ada Obi/)).toBeInTheDocument();
    expect(within(unused).getByRole('button', { name: 'Delete Church picnic.jpg' })).toBeInTheDocument();
    // Only an admin or whoever uploaded it deletes it.
    expect(within(await card('Hall.jpg')).queryByRole('button', { name: /Delete/ })).not.toBeInTheDocument();
  });

  test('the Images page deletes an unused picture', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(within(await card('Church picnic.jpg')).getByRole('button', { name: 'Delete Church picnic.jpg' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete “Church picnic.jpg”?' });
    expect(dialog).toHaveTextContent('Emails already sent with it will show an empty space where it was.');
    await user.click(within(dialog).getByRole('button', { name: 'Delete picture' }));

    await waitFor(() => expect(seen.deleted).toBe('I1'));
    expect(await screen.findByText('Picture deleted')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('heading', { level: 2, name: 'Church picnic.jpg' })).not.toBeInTheDocument());
  });

  test('a picture in use says where and keeps it', async () => {
    const seen = serve();
    const { user } = open();

    await user.click(within(await card('Choir.png')).getByRole('button', { name: 'Delete Choir.png' }));
    const dialog = await screen.findByRole('dialog', { name: '“Choir.png” is still in use' });
    expect(within(dialog).getByText('Welcome (template)')).toBeInTheDocument();
    expect(within(dialog).getByText('Picnic on Saturday (scheduled message)')).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'Delete picture' })).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(seen.deleted).toBeNull();
  });

  test('a picture that came into use meanwhile says where instead', async () => {
    serve({
      deleteAnswer: HttpResponse.json(
        { message: 'This picture is still in an email.', code: 'image_in_use', details: { uses: USES }, request_id: 'R1' },
        { status: 409 },
      ),
    });
    const { user } = open();

    await user.click(within(await card('Church picnic.jpg')).getByRole('button', { name: 'Delete Church picnic.jpg' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete picture' }));

    const dialog = await screen.findByRole('dialog', { name: '“Church picnic.jpg” is still in use' });
    expect(within(dialog).getByText('Harvest (scheduled message)')).toBeInTheDocument();
  });

  test('names a message someone else scheduled without its subject (phase B minors)', async () => {
    serve({ images: [anEmailImage({ id: 'I4', file_name: 'Harvest.jpg', used_in: [{ type: 'message', id: 'M3', name: null }] })] });
    open();

    expect(within(await card('Harvest.jpg')).getByText('Someone else’s scheduled message')).toBeInTheDocument();
  });

  test('Delete follows the list once a picture is taken out of its last email (phase B minors)', async () => {
    serve({ images: [USED] });
    const { user, queryClient } = open();
    expect(within(await card('Choir.png')).getByText('Welcome (template)')).toBeInTheDocument();

    const seen = serve({ images: [{ ...USED, used_in: [] }] });
    await queryClient.invalidateQueries();
    const choir = await card('Choir.png');
    expect(await within(choir).findByText('Not in any template or email waiting to go.')).toBeInTheDocument();

    await user.click(within(choir).getByRole('button', { name: 'Delete Choir.png' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete “Choir.png”?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete picture' }));
    await waitFor(() => expect(seen.deleted).toBe('I2'));
    expect(await screen.findByText('Picture deleted')).toBeInTheDocument();
  });

  test('says how to add pictures when there are none', async () => {
    serve({ images: [] });
    open();

    expect(await screen.findByRole('heading', { name: 'No pictures yet' })).toBeInTheDocument();
    expect(screen.getByText('Add one from a message or a template: pick Picture above the text.')).toBeInTheDocument();
  });

  test('while loading, shows the grid of pictures’ shape', async () => {
    const pending = {};
    server.use(
      http.get(
        `${API}/email-images`,
        () => new Promise((resolve) => (pending.release = () => resolve(HttpResponse.json(paginated([UNUSED, USED]))))),
      ),
    );
    open();

    expect(await screen.findByRole('heading', { level: 1, name: 'Images' })).toBeInTheDocument();
    const skeleton = await screen.findByTestId('pictures-skeleton');
    const cards = skeleton.querySelectorAll('[data-skeleton-card]');
    expect(cards).toHaveLength(6);
    for (const placeholder of cards) {
      expect(placeholder.querySelector('[data-skeleton-thumbnail]')).not.toBeNull();
    }

    await waitFor(() => expect(pending.release).toBeTypeOf('function'));
    pending.release();
    const list = await screen.findByRole('list', { name: 'Pictures' });
    // The same grid, loaded.
    expect(list.className).toBe(skeleton.className);
  });
});
