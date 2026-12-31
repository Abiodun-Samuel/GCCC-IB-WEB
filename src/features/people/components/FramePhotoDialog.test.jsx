import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { loadPhoto, photoFiles } from '@/lib/files/squareImage';
import { A_PHOTO, aBitmap, aPersonForPhotos, choosePhoto, openPersonPage } from '@/test/personPhoto';
import { API, server } from '@/test/server';
import { nudge, startFrame } from '../utils/photoFrame';

// jsdom can't decode or draw pictures: reading and redrawing are checked on their own (squareImage.test.js).
vi.mock('@/lib/files/squareImage', async (original) => ({
  ...(await original()),
  loadPhoto: vi.fn(),
  photoFiles: vi.fn(),
}));

const ADA = aPersonForPhotos();
const BITMAP = aBitmap(800, 1000);
const FILES = {
  photo: new File(['photo'], 'photo.webp', { type: 'image/webp' }),
  face: new File(['face'], 'face.webp', { type: 'image/webp' }),
};

/** Opens Ada's page and chooses a photo: the framing dialog opens. */
async function frameAPhoto() {
  openPersonPage(ADA);
  await choosePhoto('Add photo');
  return screen.findByRole('dialog', { name: 'Frame the face' });
}

const frameOf = (dialog) => within(dialog).getByRole('button', { name: 'Face frame' });
const placeOf = (frame) => ({
  x: Number(frame.dataset.x),
  y: Number(frame.dataset.y),
  side: Number(frame.dataset.side),
});

describe('framing the face (phase R)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    loadPhoto.mockResolvedValue(BITMAP);
    photoFiles.mockResolvedValue(FILES);
  });
  afterEach(() => vi.restoreAllMocks());

  test('starts the frame where a face usually is, and says how to move it', async () => {
    const dialog = await frameAPhoto();
    const frame = frameOf(dialog);

    expect(placeOf(frame)).toEqual(startFrame(800, 1000));
    expect(frame).toHaveAccessibleDescription(
      'Drag the circle onto their face, or use the arrow keys. Plus and minus zoom.',
    );
    expect(within(dialog).getByRole('slider', { name: 'Zoom' })).toHaveValue('1.5');
    expect(within(dialog).getByText('How it will look')).toBeInTheDocument();
  });

  test('puts the zoom, the tick and Save in a column of their own, beside the photo on a wide screen', async () => {
    const dialog = await frameAPhoto();
    const zoom = within(dialog).getByRole('slider', { name: 'Zoom' });
    const tick = within(dialog).getByRole('checkbox', { name: 'They agreed to this photo' });
    const save = within(dialog).getByRole('button', { name: 'Save' });

    let column = zoom.parentElement;
    while (!column.contains(save)) column = column.parentElement;
    expect(column).toContainElement(tick);
    expect(column).not.toContainElement(frameOf(dialog));
  });

  test('frames the face by keyboard: arrows move it, plus and minus zoom', async () => {
    const user = userEvent.setup();
    const dialog = await frameAPhoto();
    const frame = frameOf(dialog);
    let expected = startFrame(800, 1000);
    frame.focus();

    for (const key of ['ArrowRight', 'ArrowDown', '+', 'ArrowLeft', '-', '=']) {
      await user.keyboard(key.length === 1 ? key : `{${key}}`);
      expected = nudge(expected, key, 800, 1000);
      expect(placeOf(frame)).toEqual(expected);
    }
  });

  test('frames the face by dragging, at the scale the photo is drawn', async () => {
    const dialog = await frameAPhoto();
    const frame = frameOf(dialog);
    // The photo drawn 400 pixels wide: half its size, so 50 screen pixels are 100 of the photo's.
    vi.spyOn(frame.parentElement, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 400, 500));
    const start = placeOf(frame);

    fireEvent.pointerDown(frame, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(frame, { pointerId: 1, clientX: 150, clientY: 90 });
    fireEvent.pointerUp(frame, { pointerId: 1, clientX: 150, clientY: 90 });
    fireEvent.pointerMove(frame, { pointerId: 1, clientX: 300, clientY: 300 });

    expect(placeOf(frame)).toEqual({ x: start.x + 100, y: start.y - 20, side: start.side });
  });

  test('zooms with the slider and puts it all back with Reset', async () => {
    const user = userEvent.setup();
    const dialog = await frameAPhoto();
    const frame = frameOf(dialog);

    within(dialog).getByRole('slider', { name: 'Zoom' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(placeOf(frame).side).toBe(Math.round(800 / 1.75));

    await user.click(within(dialog).getByRole('button', { name: 'Reset' }));
    expect(placeOf(frame)).toEqual(startFrame(800, 1000));
  });

  test('keeps Save off until they agreed', async () => {
    const user = userEvent.setup();
    const dialog = await frameAPhoto();
    const save = within(dialog).getByRole('button', { name: 'Save' });

    expect(save).toBeDisabled();
    await user.click(within(dialog).getByRole('checkbox', { name: 'They agreed to this photo' }));
    expect(save).toBeEnabled();
  });

  test('sends the photo and the face, then shows the face and says Photo saved', async () => {
    const user = userEvent.setup();
    // Reading a multipart body isn't possible under jsdom, so the test records what was appended.
    const appended = [];
    const append = FormData.prototype.append;
    vi.spyOn(FormData.prototype, 'append').mockImplementation(function record(name, value) {
      appended.push([name, typeof value === 'string' ? value : value.name]);
      return append.call(this, name, value);
    });
    server.use(
      http.post(`${API}/people/${ADA.id}/photo`, () =>
        HttpResponse.json({ data: { ...ADA, photo: A_PHOTO } }),
      ),
    );
    const dialog = await frameAPhoto();

    await user.click(within(dialog).getByRole('checkbox', { name: 'They agreed to this photo' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Photo saved')).toBeInTheDocument();
    expect(photoFiles).toHaveBeenCalledWith(BITMAP, startFrame(800, 1000));
    expect(appended).toEqual([
      ['photo', 'photo.webp'],
      ['face', 'face.webp'],
      ['agreed', '1'],
    ]);
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Frame the face' })).not.toBeInTheDocument(),
    );
    const view = await screen.findByRole('button', { name: 'View Ada Okafor’s photo' });
    expect(view.querySelector('img')).toHaveAttribute('src', A_PHOTO.face_url);
  });

  test('keeps the dialog open, the framing and the tick, and says why when saving fails', async () => {
    const user = userEvent.setup();
    let answer = () =>
      HttpResponse.json(
        {
          message: 'The face must be a 320-pixel square.',
          code: 'validation_failed',
          errors: { face: ['The face must be a 320-pixel square.'] },
        },
        { status: 422 },
      );
    server.use(http.post(`${API}/people/${ADA.id}/photo`, () => answer()));
    const dialog = await frameAPhoto();
    const frame = frameOf(dialog);
    frame.focus();
    await user.keyboard('{ArrowRight}');
    const moved = placeOf(frame);
    const agreed = within(dialog).getByRole('checkbox', { name: 'They agreed to this photo' });
    await user.click(agreed);

    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'The face must be a 320-pixel square.',
    );
    expect(placeOf(frame)).toEqual(moved);
    expect(agreed).toBeChecked();

    answer = () => HttpResponse.error();
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'We couldn’t reach the server. Try again.',
    );
    expect(screen.getByRole('dialog', { name: 'Frame the face' })).toBeInTheDocument();
  });

  test('closes with Cancel and lets the photo go', async () => {
    const user = userEvent.setup();
    const close = vi.fn();
    loadPhoto.mockResolvedValue({ ...BITMAP, close });
    const dialog = await frameAPhoto();

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Frame the face' })).not.toBeInTheDocument(),
    );
    expect(close).toHaveBeenCalled();
  });
});
