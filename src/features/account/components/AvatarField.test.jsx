import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { aMe } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// jsdom can't draw pictures: the browser-side redraw is checked on its own (squareImage.test.js).
vi.mock('@/lib/files/squareImage', () => ({
  squareImage: vi.fn(async () => new File(['webp'], 'photo.webp', { type: 'image/webp' })),
}));

const PHOTO = 'http://localhost:8000/api/v1/avatars/01kphoto000000000000000000.webp?expires=1&signature=s';

describe('your photo on My profile (2C item 19)', () => {
  afterEach(() => vi.restoreAllMocks());

  test('adds a photo, prepared in the browser, and shows it in the header too', async () => {
    const me = aMe('worker');
    const appended = [];
    const append = FormData.prototype.append;
    vi.spyOn(FormData.prototype, 'append').mockImplementation(function record(name, value) {
      appended.push([name, typeof value === 'string' ? value : value.name]);
      return append.call(this, name, value);
    });
    server.use(
      http.post(`${API}/me/avatar`, () =>
        HttpResponse.json({ data: { ...me, account: { ...me.account, avatar_url: PHOTO } } }),
      ),
    );
    renderWithApp({ route: '/dashboard/profile', session: aSession(), me });

    const field = await screen.findByRole('group', { name: 'Photo' });
    fireEvent.change(field.querySelector('input[type="file"]'), {
      target: { files: [new File(['jpg'], 'me.jpg', { type: 'image/jpeg' })] },
    });

    await waitFor(() => expect(appended).toEqual([['avatar', 'photo.webp']]));
    expect(await screen.findByText('Photo saved')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: /Account menu/ }).querySelector('img')).toHaveAttribute('src', PHOTO));
  });

  test('removes the photo', async () => {
    const me = aMe('worker', { account: { avatar_url: PHOTO } });
    let removed = false;
    server.use(
      http.delete(`${API}/me/avatar`, () => {
        removed = true;
        return HttpResponse.json({ data: { ...me, account: { ...me.account, avatar_url: null } } });
      }),
    );
    const { user } = renderWithApp({ route: '/dashboard/profile', session: aSession(), me });

    const field = await screen.findByRole('group', { name: 'Photo' });
    await user.click(within(field).getByRole('button', { name: /Remove/ }));

    await waitFor(() => expect(removed).toBe(true));
    expect(await screen.findByText('Photo removed')).toBeInTheDocument();
  });

  test('says why the server refused it', async () => {
    server.use(
      http.post(`${API}/me/avatar`, () =>
        HttpResponse.json(
          { message: 'Invalid.', code: 'validation_failed', errors: { avatar: ['The photo is bigger than 1 MB.'] } },
          { status: 422 },
        ),
      ),
    );
    renderWithApp({ route: '/dashboard/profile', session: aSession(), me: aMe('worker') });

    const field = await screen.findByRole('group', { name: 'Photo' });
    fireEvent.change(field.querySelector('input[type="file"]'), {
      target: { files: [new File(['jpg'], 'me.jpg', { type: 'image/jpeg' })] },
    });

    expect(await screen.findByText('The photo is bigger than 1 MB.')).toBeInTheDocument();
  });
});
