import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { expect, test, vi } from 'vitest';
import { aUnit, FOLLOW_UP_UNIT, paginated } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';
import { AddToUnitDialog } from './AddToUnitDialog';

// Adding members to a unit (ADR 0061); Members' tests cover the bar and the row.
const ADA = { id: 'P1', name: 'Ada Obi', units: [] };
const BOLA = { id: 'P2', name: 'Bola Ojo' };

function openDialog(people, respond) {
  const onClose = vi.fn();
  const onAdded = vi.fn();
  server.use(
    http.get(`${API}/units`, () => HttpResponse.json(paginated([aUnit({ ...FOLLOW_UP_UNIT, kind: 'follow_up' }), aUnit({ id: 'U2', name: 'Media' })]))),
    http.post(`${API}/units/:unit/members`, respond),
  );
  const page = { path: '/', element: <AddToUnitDialog people={people} isOpen onClose={onClose} onAdded={onAdded} /> };
  return { ...renderWithApp({ routeList: [page] }), onClose, onAdded };
}
const choose = async (user, name) => {
  await user.click(await screen.findByRole('button', { name: /Unit$/ }));
  await user.click(await screen.findByRole('option', { name }));
};

test('says joining Follow-up signs them out once, and only for that unit', async () => {
  const { user } = openDialog([ADA, BOLA], () => HttpResponse.json({}));

  await choose(user, 'Media');
  expect(screen.getByText(/^They join as ordinary members\./)).toBeInTheDocument();
  expect(screen.queryByText(/signs each of them out once/)).not.toBeInTheDocument();
  await choose(user, FOLLOW_UP_UNIT.name);
  expect(screen.getByText(/signs each of them out once/)).toBeInTheDocument();
});

test('says so when they were all in it already', async () => {
  const { user, onClose, onAdded } = openDialog([ADA, BOLA], () =>
    HttpResponse.json({ data: { added: [], already_in: [{ id: 'P1', name: 'Ada Obi' }, { id: 'P2', name: 'Bola Ojo' }], skipped: [] } }),
  );

  await choose(user, 'Media');
  await user.click(screen.getByRole('button', { name: 'Add to the unit' }));

  const result = await screen.findByRole('dialog', { name: 'No one joined Media' });
  expect(within(result).getByRole('heading', { level: 3 })).toHaveTextContent('Already in it');
  expect(onClose).toHaveBeenCalled();
  // The ticks stay under what came of it, so the keyboard has a place to go back to.
  expect(onAdded).not.toHaveBeenCalled();
  await user.click(within(result).getByRole('button', { name: 'Done' }));
  expect(onAdded).toHaveBeenCalledOnce();
});

test('keeps the choice and says what went wrong when it’s refused', async () => {
  const { user, onClose } = openDialog([ADA], () =>
    HttpResponse.json(
      { message: 'Someone you chose is no longer in the list.', code: 'validation_failed', errors: { person_ids: ['Someone you chose is no longer in the list. Reload the page and choose again.'] } },
      { status: 422 },
    ),
  );

  await choose(user, 'Media');
  await user.click(screen.getByRole('button', { name: 'Add to the unit' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Someone you chose is no longer in the list.');
  expect(onClose).not.toHaveBeenCalled();
});
