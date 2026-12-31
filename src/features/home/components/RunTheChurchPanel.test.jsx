import { screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { aFollowUpLeader, aMe } from '@/test/fixtures';
import { aSession, renderWithApp } from '@/test/render';

// Phase F (spec 12): the admin's and super admin's links to running the church.
describe('RunTheChurchPanel', () => {
  test('links to who signs in, church details, notifications, services and the first-timer form', async () => {
    renderWithApp({ route: '/dashboard', session: aSession(), me: aMe('admin') });

    const panel = await screen.findByRole('region', { name: 'Run the church' });
    expect(
      within(panel)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      // Accounts are on Members now (phase O).
      ['Who signs in', '/dashboard/members?account=active'],
      ['Church details', '/dashboard/settings/church'],
      ['Notification settings', '/dashboard/settings/notifications'],
      ['Services', '/dashboard/services'],
      ['First-timer form', '/dashboard/settings/first-timer-form'],
    ]);
  });

  test('isn’t on a Follow-up leader’s Home', async () => {
    renderWithApp({ route: '/dashboard', session: aSession(), me: aFollowUpLeader() });

    await screen.findByRole('region', { name: 'Follow-up' });
    expect(screen.queryByRole('region', { name: 'Run the church' })).not.toBeInTheDocument();
  });
});
