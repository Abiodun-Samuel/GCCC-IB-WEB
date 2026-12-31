import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { loadPhoto } from '@/lib/files/squareImage';
import { A_PHOTO, aBitmap, aPersonForPhotos, choosePhoto, openPersonPage } from '@/test/personPhoto';
import { API, server } from '@/test/server';

vi.mock('@/lib/files/squareImage', async (original) => ({
  ...(await original()),
  loadPhoto: vi.fn(),
  photoFiles: vi.fn(),
}));

const ADA = aPersonForPhotos({ photo: A_PHOTO });

async function viewThePhoto(person = ADA) {
  const user = userEvent.setup();
  openPersonPage(person);
  await user.click(await screen.findByRole('button', { name: 'View Ada Okafor’s photo' }));
  return { user, viewer: await screen.findByRole('dialog', { name: 'Ada Okafor' }) };
}

describe('the large view of a person’s photo (phase R)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });
  afterEach(() => vi.restoreAllMocks());

  test('opens the whole photo large, with who took it and when, and Change and Remove for those allowed', async () => {
    const { viewer } = await viewThePhoto();
    const photo = within(viewer).getByRole('img', { name: 'Ada Okafor' });

    expect(photo).toHaveAttribute('src', A_PHOTO.full_url);
    // A box in the photo's own shape holds a skeleton until the photo arrives.
    expect(photo.parentElement).toHaveStyle({ aspectRatio: '800 / 1000' });
    expect(viewer.querySelector('[data-skeleton-photo]')).not.toBeNull();
    fireEvent.load(photo);
    expect(viewer.querySelector('[data-skeleton-photo]')).toBeNull();
    expect(within(viewer).getByText('Taken by Wale Bello on 18 Dec 2026')).toBeInTheDocument();
    expect(within(viewer).getByRole('button', { name: 'Change' })).toBeInTheDocument();
    expect(within(viewer).getByRole('button', { name: 'Remove' })).toBeInTheDocument();
    expect(viewer.closest('.bg-surface-raised')).toHaveClass('h-dvh', 'sm:max-w-5xl');
  });

  test('shows only the photo to those who may not change it', async () => {
    const { viewer } = await viewThePhoto(aPersonForPhotos({ photo: A_PHOTO, can: { photo: false } }));

    expect(within(viewer).getByRole('img', { name: 'Ada Okafor' })).toBeInTheDocument();
    expect(within(viewer).queryByRole('button', { name: 'Change' })).not.toBeInTheDocument();
    expect(within(viewer).queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument();
  });

  test('asks before removing; removed, the initials show again', async () => {
    let removed = false;
    server.use(
      http.delete(`${API}/people/${ADA.id}/photo`, () => {
        removed = true;
        return HttpResponse.json({ data: { ...ADA, photo: null } });
      }),
    );
    const { user, viewer } = await viewThePhoto();

    await user.click(within(viewer).getByRole('button', { name: 'Remove' }));
    const ask = await screen.findByRole('alertdialog', { name: 'Remove Ada’s photo?' });
    expect(removed).toBe(false);
    await user.click(within(ask).getByRole('button', { name: 'Remove photo' }));

    expect(await screen.findByText('Photo removed')).toBeInTheDocument();
    expect(removed).toBe(true);
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Ada Okafor' })).not.toBeInTheDocument());
    const card = screen.getByRole('region', { name: 'Ada Okafor' });
    await waitFor(() => expect(card.querySelector('[data-initials="AO"]')).not.toBeNull());
    expect(within(card).getByRole('button', { name: 'Add photo' })).toBeInTheDocument();
  });

  test('says the photo couldn’t load when its link has run out', async () => {
    const { viewer } = await viewThePhoto();

    fireEvent.error(within(viewer).getByRole('img', { name: 'Ada Okafor' }));

    expect(
      within(viewer).getByText('The photo couldn’t load. Reload the page to try again.'),
    ).toBeInTheDocument();
    expect(viewer.querySelector('[data-skeleton-photo]')).toBeNull();
  });

  test('changes the photo from the large view: the framing dialog opens in its place', async () => {
    loadPhoto.mockResolvedValue(aBitmap());
    await viewThePhoto();

    await choosePhoto('Change');

    expect(await screen.findByRole('dialog', { name: 'Frame the face' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Ada Okafor' })).not.toBeInTheDocument();
  });
});
