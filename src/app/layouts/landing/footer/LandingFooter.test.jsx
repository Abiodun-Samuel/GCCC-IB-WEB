import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { TOUCH_HEIGHT, TOUCH_SQUARE } from '@/components/ui/controlSize';
import { homeChurch } from '@/features/homepage';
import { aChurchProfile } from '@/test/fixtures';
import { renderWithApp } from '@/test/render';
import { LandingFooter } from './LandingFooter';

// The globe stands in for three.js: what matters is when the footer mounts it.
vi.mock('./globe/LiveGlobe', () => ({ default: () => <div data-testid="globe" /> }));

/** IntersectionObserver whose observed elements come into view when the test says so. */
const observers = [];
class ControlledObserver {
  constructor(callback) {
    this.callback = callback;
    this.elements = [];
    observers.push(this);
  }
  observe(element) {
    this.elements.push(element);
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
const bringIntoView = () =>
  act(() => {
    for (const observer of observers) {
      observer.callback(
        observer.elements.map((target) => ({ target, isIntersecting: true, intersectionRatio: 1 })),
        observer,
      );
    }
  });

const SET_UP = aChurchProfile({
  address: 'Plot 13, Ayo Oluwole Street',
  city: 'Ibadan',
  contact_phone: '+2348031234567',
  contact_email: 'hello@example.org',
  socials: [{ network: 'youtube', url: 'https://youtube.com/@gccc', label: 'YouTube' }],
});
const ADDRESS = 'Plot 13, Ayo Oluwole Street, Ibadan';
const EVERYTHING = { events: true, gallery: true };

const showFooter = (profile = {}, { has, path = '/' } = {}) =>
  renderWithApp({ route: path, routeList: [{ path, element: <LandingFooter home={homeChurch(profile)} has={has} /> }] });
const renderFooter = async (profile, options) => {
  showFooter(profile, options);
  return within(await screen.findByRole('contentinfo'));
};
const pageLinks = (footer) => within(footer.getByRole('list', { name: 'Pages' })).getAllByRole('link');

afterEach(() => {
  observers.length = 0;
  vi.unstubAllGlobals();
});

describe('the website’s footer (owner, 2026-12-30: the globe, the newsletter and the links, wherever it is)', () => {
  test('has its three parts, in order', async () => {
    const footer = await renderFooter({ data: SET_UP });

    expect(footer.getAllByRole('heading').map((heading) => `${heading.tagName} ${heading.textContent}`)).toEqual([
      'H2 Find Your Way Home',
      'H2 Get Our Newsletter',
      'H2 Pages',
      'H2 Reach us',
    ]);
    // Where "Join Our Community" and the newsletter's own link go.
    expect(footer.getByRole('region', { name: 'Find Your Way Home' })).toHaveAttribute('id', 'visit');
    expect(footer.getByRole('region', { name: 'Get Our Newsletter' })).toHaveAttribute('id', 'newsletter');
  });

  test('is the same on every page of the website', async () => {
    const seen = [];
    for (const path of ['/', '/about', '/sermons', '/gallery', '/contact', '/forms', '/privacy', '/events/x']) {
      const { unmount } = showFooter({ data: SET_UP }, { has: EVERYTHING, path });
      const footer = await screen.findByRole('contentinfo');
      const links = within(footer).getAllByRole('link').map((link) => `${link.textContent} ${link.getAttribute('href')}`);
      seen.push([footer.textContent, ...links].join('\n'));
      unmount();
    }
    expect(seen[0]).toContain('Contact us');
    expect(new Set(seen).size).toBe(1);
  });

  test('says each thing once', async () => {
    const footer = await renderFooter({ data: SET_UP }, { has: EVERYTHING });

    expect(footer.getAllByText(new RegExp(ADDRESS))).toHaveLength(1);
    expect(footer.getAllByRole('link', { name: /directions/i })).toHaveLength(1);
    for (const name of ['0803 123 4567', 'hello@example.org', 'YouTube (opens in a new tab)', 'Privacy']) {
      expect(footer.getAllByRole('link', { name })).toHaveLength(1);
    }
    // The contact page alone is there twice, as the owner asked: with the globe, and among the pages. The logo leads home, as Home does.
    const hrefs = footer.getAllByRole('link').map((link) => link.getAttribute('href'));
    expect(hrefs.filter((href, index) => hrefs.indexOf(href) !== index).sort()).toEqual(['/', '/contact']);
  });

  test('where the church is: its map, directions and the way to the contact page', async () => {
    const footer = await renderFooter({ data: SET_UP });
    const visit = within(footer.getByRole('region', { name: 'Find Your Way Home' }));

    // The app's own policy (security.md): Google learns the site, not the page.
    expect(visit.getByTitle('Where GCCC Ibadan is, on Google Maps')).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    expect(visit.getByRole('link', { name: 'Get directions (opens in a new tab)' })).toHaveAttribute('href', expect.stringContaining('/maps/dir/'));
    expect(visit.getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '/contact');
  });

  test('how to reach it: the address, which opens the map, then its phone and email, each with its icon', async () => {
    const footer = await renderFooter({ data: SET_UP });
    const ways = within(footer.getByRole('list', { name: 'Reach us' })).getAllByRole('link');

    expect(ways.map((link) => link.getAttribute('href'))).toEqual([
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`GCCC Ibadan, ${ADDRESS}`)}`,
      'tel:+2348031234567',
      'mailto:hello@example.org',
    ]);
    expect(ways[0]).toHaveAccessibleName(`${ADDRESS} (opens the map in a new tab)`);
    expect(ways[0]).toHaveAttribute('rel', 'noopener noreferrer');
    for (const link of ways) expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  test('a church with no address yet is still on the map, by its name', async () => {
    const footer = await renderFooter({ data: aChurchProfile({ address: null, city: null, state: null }) });

    expect(footer.getByRole('link', { name: 'GCCC Ibadan (opens the map in a new tab)' })).toBeInTheDocument();
  });

  test('while the church’s details load, a block stands in for them', async () => {
    const footer = await renderFooter({ isPending: true });

    expect(document.querySelector('[data-visit-loading]')).toHaveAttribute('aria-hidden', 'true');
    expect(document.querySelector('iframe')).toBeNull();
    // Reach us holds its place: the address, the phone and the email.
    expect(footer.getByRole('heading', { name: 'Reach us' })).toBeInTheDocument();
    expect(document.querySelectorAll('[data-reach-loading] > *')).toHaveLength(3);
    expect(footer.getByRole('link', { name: 'Contact us' })).toBeInTheDocument();
  });

  test('…so nothing moves when they arrive: “Contact us” keeps its look beside where the directions go, and the social pages their row', async () => {
    const { unmount } = showFooter({ isPending: true });
    const waiting = within(await screen.findByRole('contentinfo'));
    const look = waiting.getByRole('link', { name: 'Contact us' }).className;
    const directions = document.querySelector('[data-directions-loading]');
    expect(directions).toHaveAttribute('aria-hidden', 'true');
    expect(directions.nextElementSibling).toBe(waiting.getByRole('link', { name: 'Contact us' }));
    expect(document.querySelector('[data-socials-loading]')).toHaveAttribute('aria-hidden', 'true');
    unmount();

    const footer = await renderFooter({ data: SET_UP });
    expect(footer.getByRole('link', { name: 'Contact us' }).className).toBe(look);
    expect(document.querySelector('[data-directions-loading], [data-socials-loading]')).toBeNull();
  });

  test('…and for its logo and words: the default ones never show first, then change', async () => {
    const footer = await renderFooter({ isPending: true });

    expect(document.querySelector('img')).toBeNull();
    expect(document.querySelector('[data-logo-skeleton]')).not.toBeNull();
    expect(footer.getByRole('link', { name: 'GCCC Ibadan homepage' })).toHaveAttribute('href', '/');
    expect(document.querySelector('[data-blurb-loading]')).toHaveAttribute('aria-hidden', 'true');
    expect(footer.queryByText(/growing community/)).not.toBeInTheDocument();
  });

  test('when they can’t load, there’s no empty map, and still a way to write', async () => {
    const footer = await renderFooter({});

    expect(document.querySelector('iframe')).toBeNull();
    expect(footer.queryByRole('link', { name: /directions/i })).not.toBeInTheDocument();
    expect(footer.queryByRole('heading', { name: 'Reach us' })).not.toBeInTheDocument();
    expect(footer.getByRole('link', { name: 'Contact us' })).toBeInTheDocument();
  });

  test('the globe, its code and pictures, and the newsletter’s form load only as they near the screen', async () => {
    vi.stubGlobal('IntersectionObserver', ControlledObserver);
    const footer = await renderFooter({});

    expect(screen.queryByTestId('globe')).not.toBeInTheDocument();
    expect(footer.queryByRole('button', { name: 'Subscribe' })).not.toBeInTheDocument();
    await waitFor(() => expect(observers.length).toBeGreaterThan(0));
    await bringIntoView();
    expect(screen.getByTestId('globe')).toBeInTheDocument();
    expect(await footer.findByRole('button', { name: 'Subscribe' }, { timeout: 10_000 })).toBeInTheDocument();
  });

  test('links to the pages: events only with some, and the gallery only with photos in it (ADR 0063)', async () => {
    const footer = await renderFooter({ data: SET_UP });
    // Sermons always (phase O, item 11): its page says so when there are none.
    expect(pageLinks(footer).map((link) => `${link.textContent} ${link.getAttribute('href')}`)).toEqual([
      'Home /',
      'About /about',
      'Sermons /sermons',
      'Contact /contact',
      'Forms /forms',
      'Privacy /privacy',
    ]);
    for (const link of pageLinks(footer)) expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  test('…and with both', async () => {
    const footer = await renderFooter({ data: SET_UP }, { has: EVERYTHING });
    expect(pageLinks(footer).map((link) => link.textContent)).toEqual(['Home', 'About', 'Events', 'Sermons', 'Gallery', 'Contact', 'Forms', 'Privacy']);
  });

  test('Events goes to its section without changing the address behind the router', async () => {
    const pushState = vi.spyOn(window.history, 'pushState');
    const footer = await renderFooter({ data: SET_UP }, { has: { events: true } });
    const events = document.createElement('section');
    events.id = 'events';
    events.scrollIntoView = vi.fn();
    document.body.append(events);

    await userEvent.click(footer.getByRole('link', { name: 'Events' }));

    expect(events.scrollIntoView).toHaveBeenCalled();
    expect(document.activeElement).toBe(events);
    expect(pushState).not.toHaveBeenCalled();
    events.remove();
  });

  test('every link is a control’s size on touch screens', async () => {
    const footer = await renderFooter({ data: SET_UP });

    expect(footer.getByRole('link', { name: /^YouTube/ }).className).toContain(TOUCH_SQUARE);
    for (const link of [...pageLinks(footer), ...within(footer.getByRole('list', { name: 'Reach us' })).getAllByRole('link')]) {
      expect(link.className).toContain(TOUCH_HEIGHT);
    }
  });
});
