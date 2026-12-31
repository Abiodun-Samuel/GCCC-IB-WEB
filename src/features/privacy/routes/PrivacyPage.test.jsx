import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aChurchProfile } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// What the church keeps about people and how to change it (phase P), in the homepage's frame.
const FIRST = { timeout: 10_000 };
const serveProfile = (overrides) => server.use(http.get(`${API}/church/profile`, () => HttpResponse.json({ data: aChurchProfile(overrides) })));

describe('PrivacyPage', () => {
  test('says what the church keeps, who sees it, and what people can ask for', async () => {
    serveProfile({});
    renderWithApp({ route: '/privacy' });

    expect(await screen.findByRole('heading', { level: 1, name: 'How we look after your details' }, FIRST)).toBeInTheDocument();
    const main = screen.getByRole('main');
    expect(within(main).getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      'What we keep',
      'What we use it for',
      'Who can see it',
      'Other companies involved',
      'How it’s kept safe',
      'On your device',
      'What you can ask for',
      'How to reach us',
    ]);
    expect(await within(main).findByText(/what GCCC Ibadan keeps about you/)).toBeInTheDocument();
  });

  test('says what ZeptoMail tells the church about its emails, and what is never kept (phase Q)', async () => {
    serveProfile({});
    renderWithApp({ route: '/privacy' });

    const main = await screen.findByRole('main');
    expect(
      await within(main).findByText(
        'Delivers our emails, so it handles your email address and what the email says. It tells us if one of our emails to you bounced or was marked as spam and, if we turn it on, when a message from us was opened or a link in it clicked (never a sign-in code or password email). We never keep where you were, your device or your internet address from that.',
      ),
    ).toBeInTheDocument();
  });

  test('says a photo is kept only with their agreement, who sees it, and when it goes (phase R)', async () => {
    serveProfile({});
    renderWithApp({ route: '/privacy' });

    const main = await screen.findByRole('main', {}, FIRST);
    expect(await within(main).findByText('A photo of you')).toBeInTheDocument();
    expect(
      within(main).getByText(
        'Only if you agree to one being taken, to help us put a face to your name. Whoever can see your details sees it, and it’s deleted with your record or whenever you ask.',
      ),
    ).toBeInTheDocument();
  });

  test('names the church and how to reach it', async () => {
    serveProfile({ contact_phone: '+2348031234567', contact_email: 'hello@gcccibadan.org' });
    renderWithApp({ route: '/privacy' });

    const reach = await screen.findByRole('region', { name: 'How to reach us' }, FIRST);
    expect(await within(reach).findByRole('link', { name: '0803 123 4567' })).toHaveAttribute('href', 'tel:+2348031234567');
    expect(within(reach).getByRole('link', { name: 'hello@gcccibadan.org' })).toHaveAttribute('href', 'mailto:hello@gcccibadan.org');
  });

  test('with no contact details saved, says who to ask', async () => {
    serveProfile({});
    renderWithApp({ route: '/privacy' });

    const reach = await screen.findByRole('region', { name: 'How to reach us' }, FIRST);
    expect(await within(reach).findByText('Ask one of our admins or leaders.')).toBeInTheDocument();
    expect(within(reach).queryByRole('link')).not.toBeInTheDocument();
  });
});
