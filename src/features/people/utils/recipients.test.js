import { describe, expect, test, vi } from 'vitest';
import { aPersonRow } from '@/test/fixtures';
import { composeBirthday, composeWelcome, toSelected, welcomeWaiting } from './recipients';

describe('welcoming people (phase B, spec 17.1)', () => {
  test('waiting means not welcomed yet, after a failed email too', () => {
    expect(welcomeWaiting({ welcome_status: 'pending' })).toBe(true);
    expect(welcomeWaiting({ welcome_status: 'email_failed' })).toBe(true);
    expect(welcomeWaiting({ welcome_status: 'sending' })).toBe(false);
    expect(welcomeWaiting({ welcome_status: 'whatsapp' })).toBe(false);
    expect(welcomeWaiting({ welcome_status: null })).toBe(false);
  });

  test('a ticked person keeps what the viewer may do with them', () => {
    expect(toSelected(aPersonRow({ can: { email: true, welcome_email: true } }))).toMatchObject({ can_email: true, can_welcome: true });
    expect(toSelected(aPersonRow({ can: { email: false } }))).toMatchObject({ can_email: false, can_welcome: false });
  });

  test('their welcome opens in the composer, to them as a recipient', () => {
    const ada = aPersonRow({ source: 'outreach', welcome_status: 'pending', has_account: true });
    const navigate = vi.fn();

    composeWelcome(navigate, [ada]);

    expect(navigate).toHaveBeenCalledWith('/dashboard/messages/new?purpose=welcome&template=outreach_welcome', {
      state: { recipients: [{ id: ada.id, name: 'Ada Okafor', first_name: 'Ada', has_email: false, has_account: true }] },
    });
  });

  test('starts from a welcome only when everyone came in the same way', () => {
    const navigate = vi.fn();

    composeWelcome(navigate, [aPersonRow({ id: 'P1', source: 'form' }), aPersonRow({ id: 'P2', source: 'form' })]);
    composeWelcome(navigate, [aPersonRow({ id: 'P1', source: 'form' }), aPersonRow({ id: 'P2', source: 'personal' })]);

    expect(navigate.mock.calls.map(([to]) => to)).toEqual([
      '/dashboard/messages/new?purpose=welcome&template=first_timer_welcome',
      '/dashboard/messages/new?purpose=welcome',
    ]);
  });
});

test('a birthday message starts from the birthday greeting (phase B, spec 17.3)', () => {
  const navigate = vi.fn();

  composeBirthday(navigate, [aPersonRow({ has_email: true })]);

  expect(navigate).toHaveBeenCalledWith('/dashboard/messages/new?purpose=birthday&template=birthday_greeting', {
    state: { recipients: [expect.objectContaining({ name: 'Ada Okafor', has_email: true })] },
  });
});
