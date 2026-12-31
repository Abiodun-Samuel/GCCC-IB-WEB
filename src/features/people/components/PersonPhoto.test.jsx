import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { loadPhoto } from '@/lib/files/squareImage';
import { A_PHOTO, aBitmap, aPersonForPhotos, choosePhoto, openPersonPage } from '@/test/personPhoto';

// jsdom can't decode or draw pictures: reading and redrawing are checked on their own (squareImage.test.js).
vi.mock('@/lib/files/squareImage', async (original) => ({
  ...(await original()),
  loadPhoto: vi.fn(),
  photoFiles: vi.fn(),
}));

// The face sits in the banner at the top of the page (design A), a region named by their name.
const summary = () => screen.findByRole('region', { name: 'Ada Okafor' });

describe('the face on a person’s page (phase R)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });
  afterEach(() => vi.restoreAllMocks());

  test('shows the church’s photo, else their own account photo, else their initials', async () => {
    const { unmount } = openPersonPage(aPersonForPhotos({ photo: A_PHOTO }));
    const view = await within(await summary()).findByRole('button', { name: 'View Ada Okafor’s photo' });
    expect(view.querySelector('img')).toHaveAttribute('src', A_PHOTO.face_url);
    expect(view.firstChild).toHaveClass('size-24');
    unmount();

    const own = 'http://localhost:8000/api/v1/avatars/01kown00000000000000000000.webp?expires=1&signature=s';
    const second = openPersonPage(aPersonForPhotos({ avatar_url: own }));
    const card = await summary();
    await waitFor(() => expect(card.querySelector(`img[src="${own}"]`)).not.toBeNull());
    // Their own account photo has no large view.
    expect(within(card).queryByRole('button', { name: /View .* photo/ })).not.toBeInTheDocument();
    second.unmount();

    openPersonPage(aPersonForPhotos());
    const plain = await summary();
    await waitFor(() => expect(plain.querySelector('[data-initials="AO"].size-24')).not.toBeNull());
  });

  test('offers Add photo, or Change photo, only to those who may change it', async () => {
    const { unmount } = openPersonPage(aPersonForPhotos());
    expect(await within(await summary()).findByRole('button', { name: 'Add photo' })).toBeInTheDocument();
    unmount();

    const second = openPersonPage(aPersonForPhotos({ photo: A_PHOTO }));
    expect(await within(await summary()).findByRole('button', { name: 'Change photo' })).toBeInTheDocument();
    second.unmount();

    openPersonPage(aPersonForPhotos({ photo: A_PHOTO, can: { photo: false } }));
    const card = await summary();
    // The face still opens the large view.
    expect(await within(card).findByRole('button', { name: 'View Ada Okafor’s photo' })).toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: 'Add photo' })).not.toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: 'Change photo' })).not.toBeInTheDocument();
  });

  test.each([
    ['too small', () => Promise.resolve(aBitmap(300, 900)), 'Choose a photo at least 320 pixels across.'],
    ['too narrow', () => Promise.resolve(aBitmap(6000, 1000)), 'This photo is too narrow. Choose another.'],
    [
      'not a picture it can read',
      () => Promise.reject(new DOMException('bad', 'InvalidStateError')),
      'Choose a JPEG, PNG or WebP photo.',
    ],
  ])('says when the photo is %s, and opens nothing', async (_, load, message) => {
    loadPhoto.mockImplementation(load);
    openPersonPage(aPersonForPhotos());

    await choosePhoto('Add photo');

    // The round camera button has no room for words under it: the reason is a notice.
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Frame the face' })).not.toBeInTheDocument();
  });

  test('refuses a file that isn’t a JPEG, PNG or WebP before reading it', async () => {
    openPersonPage(aPersonForPhotos());

    await choosePhoto('Add photo', new File(['gif'], 'ada.gif', { type: 'image/gif' }));

    expect(await screen.findByText('Choose a JPEG, PNG or WebP photo.')).toBeInTheDocument();
    expect(loadPhoto).not.toHaveBeenCalled();
  });

  test('reads a photo the phone gave no type for, and frames it when it is one', async () => {
    loadPhoto.mockResolvedValue(aBitmap(800, 1000));
    openPersonPage(aPersonForPhotos());

    await choosePhoto('Add photo', new File(['jpg'], 'IMG_0001', { type: '' }));

    expect(await screen.findByRole('dialog', { name: 'Frame the face' })).toBeInTheDocument();
  });
});
