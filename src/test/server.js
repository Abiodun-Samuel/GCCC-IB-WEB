import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  aChurchProfile,
  aFirstTimerFormSettings,
  aFollowUpOverview,
  aJourney,
  anAnalytics,
  anEmailHealth,
  anAttendanceSetup,
  someAttendanceStats,
  aVerseOfTheDay,
  aWelcome,
  paginated,
  someFollowUpStatuses,
  someWebsitePhotos,
  someAutomations,
  someEmailChoices,
} from './fixtures';

// The API base URL in tests (matches .env.example / VITE_API_URL).
export const API = 'http://localhost:8000/api/v1';

// The API mock every test shares. Tests add the handlers they need with
// server.use(...); anything unhandled fails the test (see setup.js). The
// defaults are what every visit loads: a home page's counts, waiting list,
// join link and people (empty).
const NOW = () => new Date().toISOString();
export const server = setupServer(
  // Every page's header, footer and title show the church's details (round C2).
  http.get(`${API}/church/profile`, () => HttpResponse.json({ data: aChurchProfile() })),
  // The Notifications page's automatic messages, as set up (round C2).
  http.get(`${API}/automations`, () => HttpResponse.json({ data: someAutomations() })),
  http.get(`${API}/me/email-choices`, () => HttpResponse.json({ data: someEmailChoices() })),
  http.get(`${API}/me/church-emails`, () => HttpResponse.json({ data: { on: true, stopped_at: null } })),
  // The menu's Inbox counts unread conversations (phase M): none by default.
  http.get(`${API}/conversations/unread-count`, () => HttpResponse.json({ data: { count: 0 } })),
  // The sign-in pages ask whether Google sign-in is set up (not, by default).
  http.get(`${API}/auth/providers`, () => HttpResponse.json({ data: { google: false } })),
  http.get(`${API}/church/summary`, () =>
    HttpResponse.json({
      data: {
        staff: { active: 1, invited: 0 },
        join_requests: { pending: 0, oldest_requested_at: null },
        follow_up: { members: 0, receiving: 0, overdue_bookings: 0 },
        people: { first_timers: 0, members: 0 },
        units: 0,
        computed_at: NOW(),
      },
    }),
  ),
  http.get(`${API}/join-requests`, () => HttpResponse.json(paginated([]))),
  http.get(`${API}/church/join-link`, () =>
    HttpResponse.json({ data: { url: 'https://followup.example/join/link-token', replaced_at: null } }),
  ),
  // First timers shows the form's link and code to whoever adds them (phase Q).
  http.get(`${API}/church/first-timer-form`, () => HttpResponse.json({ data: aFirstTimerFormSettings() })),
  // My profile and church settings list the church's units (none by default).
  http.get(`${API}/units`, () => HttpResponse.json(paginated([]))),
  // Home's Today list for those who work with people (nothing booked by default; round 3A).
  http.get(`${API}/me/today`, () =>
    HttpResponse.json({
      data: { date: '2026-12-01', overdue: [], today: [], tomorrow_visits: [], to_send: [] },
    }),
  ),
  // Each person's own Home (phase F): a journey for first timers, no next service, no birthdays.
  http.get(`${API}/me/journey`, () => HttpResponse.json({ data: aJourney() })),
  http.get(`${API}/me/next-service`, () => HttpResponse.json({ data: null })),
  http.get(`${API}/glory-team/birthdays`, () => HttpResponse.json({ data: [] })),
  // Events (phase J): every Home's Upcoming events, and the homepage's featured ones (none by default).
  http.get(`${API}/events`, () => HttpResponse.json(paginated([]))),
  http.get(`${API}/public/events`, () => HttpResponse.json({ data: [] })),
  // The verse of the day (phase M).
  http.get(`${API}/public/verse`, () => HttpResponse.json({ data: aVerseOfTheDay() })),
  // The church's follow-up statuses (phase M), as a new church starts with them.
  http.get(`${API}/follow-up/statuses`, () => HttpResponse.json({ data: someFollowUpStatuses() })),
  // Attendance (phase O): none recorded yet.
  http.get(`${API}/attendance`, () => HttpResponse.json(paginated([], { per_page: 20 }))),
  http.get(`${API}/attendance/setup`, () => HttpResponse.json({ data: anAttendanceSetup() })),
  // Sermons (phase K): none by default, so the homepage has no sermons section.
  http.get(`${API}/public/sermons/highlights`, () => HttpResponse.json({ data: [] })),
  http.get(`${API}/public/sermons/shelves`, () => HttpResponse.json(paginated([]))),
  http.get(`${API}/public/sermons/filters`, () => HttpResponse.json({ data: { groups: [], years: [] } })),
  http.get(`${API}/public/sermons/days`, () => HttpResponse.json({ data: [] })),
  http.get(`${API}/public/sermons`, () => HttpResponse.json(paginated([]))),
  // When the church meets, for the contact page (ADR 0066): no services by default.
  http.get(`${API}/public/service-times`, () => HttpResponse.json({ data: [] })),
  // The website's photos (ADR 0063): none by default, so the hero and About show their placeholders and there's no gallery.
  http.get(`${API}/public/website-photos`, () => HttpResponse.json({ data: someWebsitePhotos({ hero: 0, about: 0, gallery: 0 }) })),
  http.get(`${API}/public/gallery`, () => HttpResponse.json(paginated([], { per_page: 24 }))),
  http.get(`${API}/public/gallery/albums`, () => HttpResponse.json({ data: [] })),
  // The leaders' follow-up picture and the super admin's email health (phase F).
  http.get(`${API}/follow-up/overview`, () => HttpResponse.json({ data: aFollowUpOverview() })),
  http.get(`${API}/email-health`, () => HttpResponse.json({ data: anEmailHealth() })),
  // The charts' numbers (phase G): a small church's four weeks.
  http.get(`${API}/analytics`, () => HttpResponse.json({ data: anAnalytics() })),
  // The bell: nothing unread, nothing listed (round 3A).
  http.get(`${API}/notifications/unread-count`, () => HttpResponse.json({ data: { count: 0 } })),
  http.get(`${API}/notifications`, () => HttpResponse.json(paginated([]))),
  // The church's message templates (none by default), for the person page's Message (round C2).
  http.get(`${API}/message-templates`, () => HttpResponse.json(paginated([]))),
  // A person's page lists their open bookings (none by default; round 3A).
  http.get(`${API}/people/:person/bookings`, () => HttpResponse.json(paginated([]))),
  // …and loads their welcome with them: none by default, as for a member (2E).
  http.get(`${API}/people/:person/welcome`, () =>
    HttpResponse.json({ data: aWelcome({ status: null, text: null, can: { email: false, mark: false } }) }),
  ),
  // A worker's Home lists the people assigned to them (none by default).
  http.post(`${API}/people/search`, () => HttpResponse.json(paginated([]))),
  // Home's attendance for admins and Follow-up leaders (phase O): the last 4 weeks.
  http.get(`${API}/attendance/stats`, () => HttpResponse.json({ data: someAttendanceStats() })),
  // Members (phase O): nobody by default.
  http.post(`${API}/members/search`, () => HttpResponse.json(paginated([]))),
  // Forms that offer a service to choose (phase O): none by default.
  http.get(`${API}/services`, () => HttpResponse.json(paginated([]))),
);
