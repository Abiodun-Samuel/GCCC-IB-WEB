import { fireEvent, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { aMe, aPerson } from './fixtures';
import { aSession, renderWithApp } from './render';
import { API, server } from './server';

/** The church's photo of Ada (phase R, OpenAPI PersonPhoto), as the API gives it. */
export const A_PHOTO = Object.freeze({
  face_url:
    'http://localhost:8000/api/v1/person-photos/01kphoto000000000000000000-face.webp?expires=1&signature=s',
  full_url:
    'http://localhost:8000/api/v1/person-photos/01kphoto000000000000000000.webp?expires=1&signature=s',
  width: 800,
  height: 1000,
  taken_by: { id: '01JACCOUNTWALE000000000000', name: 'Wale Bello' },
  taken_at: '2026-12-18T09:00:00Z',
});

/** Ada, who may have her photo taken by whoever is looking (`can.photo`), with `overrides`. */
export const aPersonForPhotos = (overrides = {}) =>
  aPerson({ ...overrides, can: { ...aPerson().can, photo: true, ...overrides.can } });

/** Opens `person`'s page as a Follow-up member, with an empty timeline. */
export function openPersonPage(person) {
  server.use(
    http.get(`${API}/people/${person.id}`, () => HttpResponse.json({ data: person })),
    http.get(`${API}/people/${person.id}/timeline`, () =>
      HttpResponse.json({ data: [], links: {}, meta: { next_cursor: null } }),
    ),
  );
  return renderWithApp({
    route: `/dashboard/first-timers/${person.id}`,
    session: aSession(),
    me: aMe('worker'),
  });
}

/** Chooses `file` with the photo button named `name` (its file input sits beside it). */
export async function choosePhoto(name, file = new File(['jpg'], 'ada.jpg', { type: 'image/jpeg' })) {
  const button = await screen.findByRole('button', { name });
  fireEvent.change(button.parentElement.querySelector('input[type="file"]'), { target: { files: [file] } });
}

/** A decoded photo, as loadPhoto gives it. */
export const aBitmap = (width = 800, height = 1000) => ({ width, height, close: () => {} });
