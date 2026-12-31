import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { aChurchProfile, someWebsitePhotos } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { API, server } from '@/test/server';

// The church's About page (owner, 2026-12-30, ADR 0068), in the website's frame.
const FIRST = { timeout: 10_000 };

const withChurch = (overrides) =>
  server.use(http.get(`${API}/church/profile`, () => HttpResponse.json({ data: aChurchProfile(overrides) })));
const withPhotos = (counts) =>
  server.use(http.get(`${API}/public/website-photos`, () => HttpResponse.json({ data: someWebsitePhotos({ hero: 0, about: 0, gallery: 0, ...counts }) })));
const withTimes = (data) => server.use(http.get(`${API}/public/service-times`, () => HttpResponse.json({ data })));

const openPage = async () => {
  renderWithApp({ route: '/about' });
  await screen.findByRole('heading', { level: 1, name: 'About us' }, FIRST);
  return within(screen.getByRole('main'));
};

describe('AboutPage', () => {
  test('tells the church’s own story, from its details', async () => {
    withChurch({ name: 'GCCC Bodija', about: 'We are a family on mission.\n\nWe love God and people.', tagline: 'Home is where you are' });
    const page = await openPage();

    expect(await page.findByText('Home is where you are')).toBeInTheDocument();
    const story = within(page.getByRole('region', { name: 'Where Love, Family & Kingdom converge.' }));
    expect(story.getByText('We are a family on mission.')).toBeInTheDocument();
    expect(story.getByText('We love God and people.')).toBeInTheDocument();
    expect(story.getByText(/^We do the Word, yield to the Spirit/)).toBeInTheDocument();
    await waitFor(() => expect(document.title).toMatch(/^About us/));
  });

  test('a church with nothing written yet has the website’s own words, with its name', async () => {
    withChurch({ name: 'GCCC Bodija', about: null, tagline: null });
    const page = await openPage();

    expect(await page.findByText(/^GCCC Bodija is a growing community of close-knit believers/)).toBeInTheDocument();
    expect(page.getByText('A vibrant family rooted and growing in the Grace and Knowledge of God.')).toBeInTheDocument();
  });

  test('says what it lives by: Love, Family and Kingdom, each with its meaning', async () => {
    const page = await openPage();

    const values = page.getByRole('region', { name: 'What we live by' });
    expect([...values.querySelectorAll('dt')].map((term) => term.textContent)).toEqual(['Love', 'Family', 'Kingdom']);
    expect(within(values).getByText('Extending the love of Christ to every person, no conditions.')).toBeInTheDocument();
  });

  test('says when it meets each week, and where to go from here', async () => {
    withTimes([
      { name: 'Celebration service', mode: 'onsite', weekday: 0, starts_at: '08:00', ends_at: null },
      { name: 'Friday prayer', mode: 'online', weekday: 5, starts_at: '17:30', ends_at: null },
    ]);
    const page = await openPage();

    const next = within(page.getByRole('region', { name: 'The plan is to take our generation for Jesus.' }));
    expect(await next.findByText('Celebration service')).toBeInTheDocument();
    expect(next.getByText('Sundays at 8:00 am')).toBeInTheDocument();
    expect(next.getByText('Fridays at 5:30 pm, online')).toBeInTheDocument();
    expect(next.getByRole('link', { name: 'Find your way here' })).toHaveAttribute('href', '#visit');
    expect(next.getByRole('link', { name: 'Listen to our sermons' })).toHaveAttribute('href', '/sermons');
    expect(next.getByRole('link', { name: 'Send a prayer request' })).toHaveAttribute('href', '/forms?tab=prayer');
  });

  test('while the service times load, their rows stand in; with none saved, that part is left out', async () => {
    let answer;
    server.use(
      http.get(`${API}/public/service-times`, async () => {
        await new Promise((resolve) => {
          answer = resolve;
        });
        return HttpResponse.json({ data: [] });
      }),
    );
    const page = await openPage();

    expect(page.getByText('When we meet')).toBeInTheDocument();
    expect(document.querySelectorAll('[data-time-skeleton]')).toHaveLength(3);
    await waitFor(() => expect(answer).toBeDefined());
    answer();
    await waitFor(() => expect(page.queryByText('When we meet')).not.toBeInTheDocument());
    expect(document.querySelector('[data-time-skeleton]')).toBeNull();
  });

  test('without photos the church’s logo stands in, and there’s no row of them', async () => {
    withPhotos({ about: 0 });
    const page = await openPage();

    await waitFor(() => expect(document.querySelector('[data-story-photo] [data-photo-skeleton]')).toBeNull());
    expect(document.querySelector('[data-story-photo] img')).toHaveAttribute('src', '/images/logo/gccc.png');
    expect(page.queryByRole('region', { name: 'Life together' })).not.toBeInTheDocument();
  });

  test('its first photo is beside the story, and the next three are in a row that leads to the gallery', async () => {
    withPhotos({ about: 6, gallery: 12 });
    const page = await openPage();

    expect(await page.findByRole('img', { name: 'About photo 1' })).toBeInTheDocument();
    const row = within(page.getByRole('region', { name: 'Life together' }));
    expect(row.getAllByRole('img').map((photo) => photo.alt)).toEqual(['About photo 2', 'About photo 3', 'About photo 4']);
    expect(row.getByRole('link', { name: 'See the gallery' })).toHaveAttribute('href', '/gallery');
  });

  test('too few photos for a row: only the first shows; and no way to a gallery with nothing in it', async () => {
    withPhotos({ about: 3 });
    const page = await openPage();

    expect(await page.findByRole('img', { name: 'About photo 1' })).toBeInTheDocument();
    expect(page.getAllByRole('img')).toHaveLength(1);

    expect(page.queryByRole('link', { name: 'See the gallery' })).not.toBeInTheDocument();
  });

  test('while the church’s details load, lines stand in for its story', async () => {
    server.use(http.get(`${API}/church/profile`, () => new Promise(() => {})));
    const page = await openPage();

    expect(document.querySelector('[data-story-skeleton]')).not.toBeNull();
    expect(page.queryByText(/is a growing community/)).not.toBeInTheDocument();
    // What it does is ours to say either way, so it's there from the start and only the story is waited for.
    expect(page.getByText(/^We do the Word, yield to the Spirit/)).toBeInTheDocument();
  });

  test('…and for its tagline; and neither the default logo nor its words show meanwhile', async () => {
    server.use(http.get(`${API}/church/profile`, () => new Promise(() => {})));
    const page = await openPage();

    await waitFor(() => expect(document.querySelector('[data-tagline-skeleton]')).toHaveAttribute('aria-hidden', 'true'));
    expect(page.queryByText(/^A vibrant family/)).not.toBeInTheDocument();
    // With no photos the logo would stand in for the first: it isn't known yet.
    expect(document.querySelector('[data-story-photo] [data-photo-skeleton]')).not.toBeNull();
    expect(document.querySelectorAll('img[src^="/images/logo/"]')).toHaveLength(0);
  });

  test('while the photos load, a block keeps the first one’s room', async () => {
    server.use(http.get(`${API}/public/website-photos`, () => new Promise(() => {})));
    await openPage();

    expect(document.querySelector('[data-story-photo] [data-photo-skeleton]')).not.toBeNull();
  });
});

describe('the ways to the About page', () => {
  test('the header, the footer and the homepage’s About section all lead to it', async () => {
    renderWithApp({ route: '/' });

    const about = within(await screen.findByRole('region', { name: 'A Family on Mission' }, FIRST));
    expect(about.getByRole('link', { name: 'More about us' })).toHaveAttribute('href', '/about');
    const header = within(screen.getByRole('navigation', { name: 'Main' }));
    for (const link of header.getAllByRole('link', { name: 'About', hidden: true })) expect(link).toHaveAttribute('href', '/about');
    expect(within(screen.getByRole('contentinfo')).getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about');
  });
});
