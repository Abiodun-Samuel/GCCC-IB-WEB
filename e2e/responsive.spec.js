import { expect, test } from '@playwright/test';
import { E2E_API_URL } from '../playwright.config.js';
import { addPerson, lagosDay, memberIdByName, seeded, signedInAs, uniquePhone } from './fixtures.js';

// Every main page fits a phone and a tablet (2D item 8): no sideways
// scrolling, and no heading, caption or line of text squeezed into a sliver
// beside buttons (the person page's header and the message page's table were,
// on tablets), and nothing cut off or pushed off the screen (owner,
// 2026-12-11: "nothing must be omitted or misplaced"). Phones and tablets
// have touch on, so controls are their 42px touch size; the desktop doesn't.
const SIZES = [
  { name: 'a small phone', viewport: { width: 320, height: 640 }, touch: true },
  { name: 'a phone', viewport: { width: 375, height: 740 }, touch: true },
  { name: 'a tablet', viewport: { width: 768, height: 1024 }, touch: true },
  { name: 'a tablet across', viewport: { width: 1024, height: 768 }, touch: true },
  { name: 'a desktop', viewport: { width: 1440, height: 900 }, touch: false },
];

/**
 * What doesn't fit: sideways scrolling, text squeezed narrower than 120px, and
 * words, controls or pictures reaching past the screen's edge (cut off by a
 * clipping parent, or pushed out) — except inside a region marked
 * data-scrolls, which moves or scrolls on purpose.
 */
const layoutProblems = (page) =>
  page.evaluate(() => {
    const problems = [];
    const root = document.documentElement;
    if (root.scrollWidth > root.clientWidth) problems.push(`scrolls sideways (${root.scrollWidth}px wide)`);
    // Not drawn, or inside a screen-reader-only box (1px by 1px). A squeezed
    // heading is 0px wide but tall, so it isn't taken for hidden.
    const hidden = (element) => {
      if (element.getClientRects().length === 0) return true;
      // A closed drawer or menu: there, but not shown.
      if (getComputedStyle(element).visibility === 'hidden') return true;
      for (let node = element; node && node !== document.body; node = node.parentElement) {
        const box = node.getBoundingClientRect();
        if (box.width <= 1 && box.height <= 1) return true;
      }
      return false;
    };
    for (const element of document.querySelectorAll('h1, h2, h3, caption, main p')) {
      const { width } = element.getBoundingClientRect();
      const text = element.textContent.trim();
      // Short text can be narrow.
      if (hidden(element) || text.length <= 12) continue;
      if (width < 120)
        problems.push(
          `${element.tagName.toLowerCase()} “${text.slice(0, 30)}” squeezed to ${Math.round(width)}px`,
        );
    }
    const edge = root.clientWidth;
    // dt and dd: the facts in a details list (a banner's email, say) are words too.
    for (const element of document.querySelectorAll('h1, h2, h3, h4, p, a, button, label, input, select, textarea, img, dt, dd')) {
      // Decoration (alt="") may be cropped by its card on purpose; words, controls and pictures may not.
      if (hidden(element) || element.closest('[data-scrolls]') || element.getAttribute('alt') === '') continue;
      const { left, right, width } = element.getBoundingClientRect();
      if (width === 0) continue;
      if (left < -1 || right > edge + 1) {
        const name = (element.getAttribute('aria-label') || element.textContent || element.getAttribute('alt') || '').trim().slice(0, 30);
        problems.push(`${element.tagName.toLowerCase()} “${name}” off the screen (${Math.round(left)}–${Math.round(right)}px of ${edge})`);
      }
    }
    return problems;
  });

/**
 * Scrolls the page to its end and back, as a reader would, so every part that
 * comes in as it's scrolled into view has arrived before the page is measured.
 */
const readToTheEnd = (page) =>
  page.evaluate(async () => {
    const pause = (ms = 150) => new Promise((resolve) => setTimeout(resolve, ms));
    for (let y = 0; y < document.documentElement.scrollHeight; y += Math.round(window.innerHeight * 0.7)) {
      window.scrollTo(0, y);
      await pause();
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
    // Long enough for the last parts to notice they're in view, even on a busy machine.
    await pause(600);
    window.scrollTo(0, 0);
    await pause();
  });

/**
 * A first timer with a long name and email, a birthday this month, a visit
 * and a message sent to them, so the person, message and Birthdays pages
 * have something to show.
 */
async function somethingToShow(request) {
  const headers = { Authorization: `Bearer ${seeded().admin.token}`, Accept: 'application/json' };
  const today = new Date();
  const person = await addPerson(request, 'admin', {
    first_name: 'Oluwatobiloba',
    last_name: 'Adebayo-Ogunleye',
    phone: uniquePhone(test.info()).national,
    email: 'oluwatobiloba.adebayo-ogunleye@longmail-example.test',
    birth_day: today.getUTCDate(),
    birth_month: today.getUTCMonth() + 1,
  });
  const sent = await request.post(`${E2E_API_URL}/messages`, {
    headers,
    data: {
      subject: 'Welcome to our Sunday service',
      body_html: '<p>Hello {first_name}, thanks for coming.</p>',
      person_ids: [person.id],
    },
  });
  expect(sent.status()).toBe(201);
  // Their own birthday email (ADR 0059), on the Birthdays list and under Personal emails.
  const written = await request.put(`${E2E_API_URL}/people/${person.id}/birthday-message`, {
    headers,
    data: { subject: 'Happy birthday, {first_name}, from every one of us at the church in Bodija', body_html: '<p>Many happy returns.</p>' },
  });
  expect(written.ok()).toBeTruthy();
  // A member who signs in (phase O: their page and their sign-in page are under Members).
  const memberId = await memberIdByName(request, 'admin', 'Wale Worker');
  // The Follow-up unit: the church always has it (ADR 0022), with the seeded members in it.
  const units = await (await request.get(`${E2E_API_URL}/units`, { headers })).json();
  const unitId = units.data.find((unit) => unit.kind === 'follow_up').id;
  // Last Sunday's attendance (phase O), with a long note; already there on a rerun.
  const services = await (await request.get(`${E2E_API_URL}/services`, { headers })).json();
  const sunday = services.data.find((service) => service.name === 'Sunday service');
  const { typed } = [0, 1, 2, 3, 4, 5, 6].map((back) => lagosDay(-back)).find((day) => day.shown.startsWith('Sun'));
  const heldOn = `${typed.slice(4)}-${typed.slice(2, 4)}-${typed.slice(0, 2)}`;
  const counted = await request.post(`${E2E_API_URL}/attendance`, {
    headers,
    data: {
      service_id: sunday.id,
      held_on: heldOn,
      men: 1240,
      women: 1876,
      children: 657,
      online: 1530,
      note: 'The overflow hall was opened at half past nine, so the count there was taken by a second team.',
    },
  });
  expect([201, 422]).toContain(counted.status());
  // The first timer's visit to it (phase O).
  const visited = await request.post(`${E2E_API_URL}/people/${person.id}/visits`, {
    headers,
    data: { service_id: sunday.id, held_on: heldOn },
  });
  expect(visited.status()).toBe(201);
  // A group conversation (phase M) with a long name, a long message and a web address in it. Never
  // whoever comes first: a first timer can only be with the people who look after them.
  const others = await (await request.get(`${E2E_API_URL}/people-to-message`, { headers })).json();
  const team = ['Chidi Leader', 'Mobolaji Media', 'Uche Usher', 'Wale Worker'];
  const conversation = await request.post(`${E2E_API_URL}/conversations`, {
    headers,
    data: {
      user_ids: others.data.filter((other) => team.includes(other.name)).map((other) => other.id),
      title: 'Thanksgiving and Harvest Celebration planning with the whole team',
      body: 'Please read the plan before Saturday: https://example.test/plans/thanksgiving-and-harvest-celebration-with-the-whole-church-family-2026\nThen tell me what is missing.',
    },
  });
  expect(conversation.status()).toBe(201);
  // An event with a long title and a question (phase J), and a prayer request from the website (phase I).
  const event = await request.post(`${E2E_API_URL}/events`, {
    headers,
    data: {
      title: 'Thanksgiving and Harvest Celebration with the Whole Church Family',
      description: 'A day of songs, thanks and food together.',
      venue: 'The church auditorium, Bodija',
      starts_on: '2030-06-01',
      starts_time: '10:00',
      ends_on: '2030-06-01',
      ends_time: '14:00',
      featured: false,
      published: true,
      registration_mode: 'anyone',
      questions: [{ label: 'Which service will you attend?', type: 'text', required: false }],
    },
  });
  expect(event.status()).toBe(201);
  const registered = await request.post(`${E2E_API_URL}/public/events/${(await event.json()).data.slug}/registrations`, {
    headers: { Accept: 'application/json' },
    data: {
      first_name: 'Oluwatobiloba',
      last_name: 'Adebayo-Ogunleye',
      phone: uniquePhone(test.info()).national,
      email: 'oluwatobiloba.adebayo-ogunleye@longmail-example.test',
    },
  });
  expect(registered.status()).toBe(201);
  const form = await request.post(`${E2E_API_URL}/public/form-responses`, {
    headers: { Accept: 'application/json' },
    data: { kind: 'prayer', first_name: 'Adaeze', last_name: 'Okonkwo-Williams', phone: uniquePhone(test.info()).national, message: 'Please pray for my family as we travel this week.' },
  });
  expect(form.status()).toBe(201);
  // A testimony too: an open count on a tab that a phone scrolls out of sight (Testimonies).
  const testimony = await request.post(`${E2E_API_URL}/public/form-responses`, {
    headers: { Accept: 'application/json' },
    data: { kind: 'testimony', first_name: 'Adaeze', last_name: 'Okonkwo-Williams', phone: uniquePhone(test.info()).national, message: 'God answered my prayer for a new job.', wants_to_share: true },
  });
  expect(testimony.status()).toBe(201);
  const forms = await (await request.get(`${E2E_API_URL}/form-responses`, { headers })).json();
  // A newsletter (ADR 0067), with a long subject, for its list and its own page.
  const newsletter = await request.post(`${E2E_API_URL}/newsletters`, {
    headers,
    data: {
      subject: 'Thanksgiving and Harvest Celebration with the Whole Church Family',
      body_html: '<p>Come and give thanks with us.</p>',
      // Everyone, so the names of who it's for are long too (ADR 0069).
      audience: { groups: ['subscribers', 'members', 'glory_team', 'leaders', 'first_timers'], unit_ids: [unitId] },
    },
  });
  expect(newsletter.status()).toBe(201);
  return {
    eventId: (await event.json()).data.id,
    eventSlug: (await event.json()).data.slug,
    formId: forms.data[0].id,
    newsletterId: (await newsletter.json()).data.id,
    conversationId: (await conversation.json()).data.id,
    personId: person.id,
    messageId: (await sent.json()).data.id,
    memberId,
    unitId,
  };
}

for (const size of SIZES) {
  test(`the main pages fit ${size.name} (${size.viewport.width}px${size.touch ? ', touch' : ''})`, async ({ browser, request }) => {
    test.skip(
      test.info().project.name.startsWith('Mobile'),
      'the desktop projects try every size',
    );
    test.setTimeout(420_000);
    const { personId, messageId, memberId, unitId, eventId, eventSlug, formId, newsletterId, conversationId } = await somethingToShow(request);
    // The seeded admin with the longest name and email: their sign-in banner must wrap both.
    const longAdminId = await memberIdByName(request, 'admin', 'Oluwatobiloba Adeyemi-Okonkwo');
    const pages = {
      admin: [
        '/dashboard',
        // Messages between accounts (phase M): the list, then an open conversation.
        '/dashboard/inbox',
        '/dashboard/notifications',
        `/dashboard/inbox/${conversationId}`,
        // First timers and Members (phase O), each with its pages.
        '/dashboard/first-timers',
        `/dashboard/first-timers/${personId}`,
        '/dashboard/first-timers/new',
        '/dashboard/first-timers/upload',
        '/dashboard/members',
        `/dashboard/members/${memberId}`,
        `/dashboard/members/${memberId}/account`,
        `/dashboard/members/${longAdminId}/account`,
        '/dashboard/members/new',
        '/dashboard/members/upload',
        // Birthdays and a person's own birthday email (phase Q).
        '/dashboard/birthdays',
        '/dashboard/birthdays?tab=personal',
        `/dashboard/birthdays/${personId}`,
        '/dashboard/calls-and-visits',
        '/dashboard/join-requests',
        // Attendance and its statistics, and the services (phase O).
        '/dashboard/attendance',
        '/dashboard/attendance/statistics',
        '/dashboard/services',
        '/dashboard/messages',
        `/dashboard/messages/${messageId}`,
        '/dashboard/messages/new',
        '/dashboard/messages/images',
        '/dashboard/messages/templates/new',
        // The newsletter (ADR 0067).
        '/dashboard/newsletter',
        '/dashboard/newsletter?tab=subscribers',
        '/dashboard/newsletter?tab=settings',
        '/dashboard/newsletter/new',
        '/dashboard/newsletter/subscribers/new',
        `/dashboard/newsletter/${newsletterId}`,
        '/dashboard/units',
        `/dashboard/units/${unitId}`,
        '/dashboard/settings/church',
        '/dashboard/settings/notifications',
        // How the church's email goes (phase S).
        '/dashboard/settings/email',
        // The newsletter's settings, on a page of their own (ADR 0069).
        '/dashboard/settings/newsletter',
        '/dashboard/settings/first-timer-form',
        // The website's forms (phase I).
        '/dashboard/form-responses',
        `/dashboard/form-responses/${formId}`,
        // Events (phase J).
        '/dashboard/events',
        '/dashboard/events/new',
        `/dashboard/events/${eventId}`,
        `/dashboard/events/${eventId}/edit`,
        `/dashboard/events/${eventId}/registrations`,
        // Emailing everyone registered (phase P): a visitor registered above, so there's somebody to email.
        `/dashboard/events/${eventId}/email`,
        // The website's photos (ADR 0063), sermons (phase K), the verses and the follow-up statuses (phase M).
        '/dashboard/website-photos',
        '/dashboard/sermons',
        '/dashboard/verses',
        '/dashboard/settings/follow-up-statuses',
        // Analytics and reports (phase G).
        '/dashboard/analytics',
        '/dashboard/reports',
        '/dashboard/profile',
        '/first-timer',
      ],
      // A first timer's own Home, and choosing a password after a phone sign-in (phase B).
      first_timer: ['/dashboard'],
      // A Follow-up member's Home (phase F), and the usher's, who records attendance (phase O).
      worker: ['/dashboard'],
      usher: ['/dashboard', '/dashboard/attendance'],
      starter: ['/choose-password'],
      // Who did what and when (phase P), Background work (ADR 0057), and what only they change on
      // Church details, Email settings (ADR 0059) and Newsletter settings (ADR 0069).
      super_admin: [
        '/dashboard/activity-log',
        '/dashboard/settings/background-work',
        '/dashboard/settings/church',
        '/dashboard/settings/email',
        '/dashboard/settings/newsletter',
      ],
      // The homepage (phase H), as a visitor sees it.
      // …with its sermons, the library and a sermon's page (phase K, the made-up channel).
      // …and the pages for signing in, a form's thanks, an event's page and a page that isn't there.
      visitor: [
        '/',
        '/about',
        '/gallery',
        '/contact',
        '/forms?tab=testimony',
        '/sermons',
        '/sermons?year=2026',
        '/sermons/fakeSermon1',
        `/events/${eventSlug}`,
        '/sign-in',
        '/forgot-password',
        '/privacy',
        '/first-timer/thanks',
        '/newsletter/unsubscribe?token=short',
        '/no-such-page',
      ],
    };

    for (const [who, urls] of Object.entries(pages)) {
      // Measured settled: reduced motion, so nothing is caught halfway through sliding into view.
      const context = await browser.newContext({ viewport: size.viewport, hasTouch: size.touch, isMobile: size.touch, reducedMotion: 'reduce' });
      const page = await context.newPage();
      if (who !== 'visitor') await signedInAs(page, who);
      for (const url of urls) {
        await page.goto(url);
        await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
        await page.waitForLoadState('networkidle');
        await readToTheEnd(page);
        expect.soft(await layoutProblems(page), `${url} at ${size.viewport.width}px`).toEqual([]);
      }
      await context.close();
    }
  });
}
