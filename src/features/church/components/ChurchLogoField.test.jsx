import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import { aChurch, aMe } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';
import { ChurchLogoField } from './ChurchLogoField';

const LOGO = 'https://res.cloudinary.com/demo/image/upload/v2/ojodu';

const fileOf = (name, type, bytes = 100) => new File([new Uint8Array(bytes)], name, { type });

const open = (church = aChurch()) => {
  const onChange = vi.fn();
  const utils = renderWithApp({
    session: aSession(),
    me: aMe('admin'),
    routeList: [
      {
        path: '*',
        element: <ChurchLogoField church={church} onChange={onChange} />,
      },
    ],
  });
  return { ...utils, onChange, choose: (file) => fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [file] } }) };
};

/** Answers POST /church/logo with each response in turn, counting calls. */
const serveUpload = (...responses) => {
  const calls = [];
  server.use(
    http.post(`${API}/church/logo`, () => {
      calls.push(1);
      return responses[Math.min(calls.length, responses.length) - 1]();
    }),
  );
  return calls;
};

describe('ChurchLogoField', () => {
  test('checks the type and size before uploading anything', async () => {
    const calls = serveUpload(() => HttpResponse.json({ data: aChurch({ logo_url: LOGO }) }));
    const { choose } = open();

    choose(fileOf('logo.svg', 'image/svg+xml'));
    expect(await screen.findByText('Choose a PNG, JPEG or WebP image up to 2 MB.')).toBeInTheDocument();

    choose(fileOf('big.png', 'image/png', 3 * 1024 * 1024));
    expect(screen.getByText('Choose a PNG, JPEG or WebP image up to 2 MB.')).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  test('uploads a logo and shows it', async () => {
    serveUpload(() => HttpResponse.json({ data: aChurch({ logo_url: LOGO }) }));
    const { choose, onChange } = open();

    choose(fileOf('logo.png', 'image/png'));

    expect(await screen.findByText('Logo saved')).toBeInTheDocument();
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ logo_url: LOGO })));
  });

  test('when Cloudinary can’t be reached, says so and lets you try again', async () => {
    const calls = serveUpload(
      () =>
        HttpResponse.json(
          { message: 'We couldn’t upload the logo just now. Try again in a minute.', code: 'logo_upload_failed' },
          { status: 503 },
        ),
      () => HttpResponse.json({ data: aChurch({ logo_url: LOGO }) }),
    );
    const { choose, user, onChange } = open();

    choose(fileOf('logo.png', 'image/png'));
    expect(await screen.findByText('We couldn’t upload the logo just now. Try again in a minute.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Logo saved')).toBeInTheDocument();
    expect(calls).toHaveLength(2);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test('shows the server’s reason when it refuses the file', async () => {
    serveUpload(() =>
      HttpResponse.json(
        {
          message: 'The given data was invalid.',
          code: 'validation_failed',
          errors: { logo: ['Choose an image up to 4000 pixels wide and tall.'] },
        },
        { status: 422 },
      ),
    );
    const { choose } = open();

    choose(fileOf('tiny.png', 'image/png'));

    expect(await screen.findByText('Choose an image up to 4000 pixels wide and tall.')).toBeInTheDocument();
  });

  test('asks before removing the logo, then removes it', async () => {
    let deleted = false;
    server.use(
      http.delete(`${API}/church/logo`, () => {
        deleted = true;
        return HttpResponse.json({ data: aChurch({ logo_url: null }) });
      }),
    );
    const { user, onChange } = open(aChurch({ logo_url: LOGO }));

    expect(screen.getByRole('img', { name: 'GCCC Ojodu logo' })).toHaveAttribute('src', LOGO);
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    expect(await screen.findByRole('alertdialog', { name: 'Remove the logo?' })).toBeInTheDocument();
    expect(deleted).toBe(false);

    await user.click(screen.getByRole('button', { name: 'Remove logo' }));

    expect(await screen.findByText('Logo removed')).toBeInTheDocument();
    expect(deleted).toBe(true);
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ logo_url: null }));
  });
});
