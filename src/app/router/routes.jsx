import { PublicOnly, RequireStaff, SignedOutForLink } from './guards';
import { RouteRoot } from './RouteRoot';
import { PageLayout } from '../layouts/PageLayout';
import { NotFoundPage, PageLoading, RouteError } from '@/app/pages';
import {
  addsPeople,
  isSuperAdmin,
  managesUnits,
  readsForms,
  runsChurch,
  seesAllPeople,
  seesAccounts,
  recordsAttendance,
  seesAttendanceStats,
  worksWithPeople,
} from '@/app/session';

const page = (path, lazy) => ({ path, lazy, errorElement: <RouteError /> });

/** A lazy route for the named export of a page module. */
const lazyPage = (load, name) => async () => ({ Component: (await load())[name] });

/** Every page in the app. Each is loaded only when it's first visited. */
const pages = [
  {
    // The church's homepage (phase H, spec 13), for everyone, signed in or not;
    // its frame loads on its own, so the sign-in pages don't carry the theme menu's parts.
    path: '/',
    lazy: lazyPage(() => import('../layouts/landing/LandingLayout'), 'LandingLayout'),
    errorElement: <RouteError />,
    hydrateFallbackElement: <PageLoading />,
    children: [
      {
        index: true,
        lazy: lazyPage(() => import('@/features/homepage/routes/HomePage'), 'HomePage'),
        errorElement: <RouteError />,
      },
      // Who the church is (ADR 0068), in the homepage's frame.
      {
        path: 'about',
        lazy: lazyPage(() => import('@/features/about/routes/AboutPage'), 'AboutPage'),
        errorElement: <RouteError />,
      },
      // An event's public page (phase J), by its link.
      {
        path: 'events/:slug',
        lazy: lazyPage(() => import('@/features/events/routes/PublicEventPage'), 'PublicEventPage'),
        errorElement: <RouteError />,
      },
      // The church's sermons (phase K), in the homepage's frame: the library and each sermon's page.
      {
        path: 'sermons',
        lazy: lazyPage(() => import('@/features/sermons/routes/SermonsPage'), 'SermonsPage'),
        errorElement: <RouteError />,
      },
      {
        path: 'sermons/:videoId',
        lazy: lazyPage(() => import('@/features/sermons/routes/SermonPage'), 'SermonPage'),
        errorElement: <RouteError />,
      },
      // The church's gallery (ADR 0063), in the homepage's frame: its albums and the viewer.
      {
        path: 'gallery',
        lazy: lazyPage(() => import('@/features/photos/routes/GalleryPage'), 'GalleryPage'),
        errorElement: <RouteError />,
      },
      // What the church keeps about people, and what they can ask for (phase P).
      {
        path: 'privacy',
        lazy: lazyPage(() => import('@/features/privacy/routes/PrivacyPage'), 'PrivacyPage'),
        errorElement: <RouteError />,
      },
      // How to reach the church, and its contact form (ADR 0066), in the homepage's frame.
      {
        path: 'contact',
        lazy: lazyPage(() => import('@/features/contact/routes/ContactPage'), 'ContactPage'),
        errorElement: <RouteError />,
      },
      // The church's forms (phase I), in the homepage's frame: anyone, signed in or not.
      {
        path: 'forms',
        lazy: lazyPage(() => import('@/features/forms/routes/FormsPage'), 'FormsPage'),
        errorElement: <RouteError />,
      },
    ],
  },
  {
    element: <PageLayout />,
    errorElement: <RouteError />,
    hydrateFallbackElement: <PageLoading />,
    children: [
      // Open to anyone, signed in or not, so a church tablet can show it.
      page(
        '/first-timer',
        lazyPage(() => import('@/features/first-timer-form/routes/FirstTimerFormPage'), 'FirstTimerFormPage'),
      ),
      page(
        '/first-timer/thanks',
        lazyPage(
          () => import('@/features/first-timer-form/routes/FirstTimerThanksPage'),
          'FirstTimerThanksPage',
        ),
      ),
      // An email's "Stop these emails" link: anyone, signed in or not (2C item 1).
      page(
        '/emails/stop',
        lazyPage(() => import('@/features/messages/routes/StopEmailsPage'), 'StopEmailsPage'),
      ),
      // The newsletter's emailed links (ADR 0067): anyone, signed in or not.
      page(
        '/newsletter/confirm',
        lazyPage(() => import('@/features/newsletter/routes/ConfirmNewsletterPage'), 'ConfirmNewsletterPage'),
      ),
      page(
        '/newsletter/unsubscribe',
        lazyPage(() => import('@/features/newsletter/routes/UnsubscribePage'), 'UnsubscribePage'),
      ),
      {
        element: <PublicOnly />,
        errorElement: <RouteError />,
        // The sign-in pages lead home (owner, 2026-12-11: "add home link to auth pages").
        handle: { homeLink: true },
        children: [
          page(
            '/sign-in',
            lazyPage(() => import('@/features/auth/routes/SignInPage'), 'SignInPage'),
          ),
          page(
            '/sign-in/google',
            lazyPage(() => import('@/features/auth/routes/GoogleCallbackPage'), 'GoogleCallbackPage'),
          ),
          page(
            '/sign-in/code',
            lazyPage(() => import('@/features/auth/routes/SignInCodePage'), 'SignInCodePage'),
          ),
          page(
            '/forgot-password',
            lazyPage(() => import('@/features/auth/routes/ForgotPasswordPage'), 'ForgotPasswordPage'),
          ),
        ],
      },
      {
        // Opened from emailed or shared links (see SignedOutForLink).
        element: <SignedOutForLink />,
        errorElement: <RouteError />,
        handle: { homeLink: true },
        children: [
          page(
            '/set-password/:token',
            lazyPage(() => import('@/features/auth/routes/SetPasswordPage'), 'SetPasswordPage'),
          ),
          page(
            '/reset-password/:token',
            lazyPage(() => import('@/features/auth/routes/SetPasswordPage'), 'SetPasswordPage'),
          ),
          page(
            '/join/:token',
            lazyPage(() => import('@/features/join/routes/JoinPage'), 'JoinPage'),
          ),
        ],
      },
      // Any address the app doesn't know (phase Q: in this frame too).
      { path: '*', element: <NotFoundPage />, handle: { homeLink: true } },
    ],
  },
  {
    element: <RequireStaff />,
    errorElement: <RouteError />,
    hydrateFallbackElement: <PageLoading />,
    children: [
      {
        // Signed in on a starter password (phase B): the public frame, before anything else.
        element: <PageLayout />,
        errorElement: <RouteError />,
        children: [
          page(
            '/choose-password',
            lazyPage(() => import('@/features/auth/routes/ChoosePasswordPage'), 'ChoosePasswordPage'),
          ),
        ],
      },
      {
        // Loaded on its own, so the sign-in pages don't carry the signed-in frame.
        lazy: lazyPage(() => import('../layouts/DashboardLayout'), 'DashboardLayout'),
        errorElement: <RouteError />,
        children: [
          page(
            '/dashboard',
            lazyPage(() => import('@/features/home/routes/StaffHomePage'), 'StaffHomePage'),
          ),
          page(
            '/dashboard/profile',
            lazyPage(() => import('@/features/account/routes/AccountPage'), 'AccountPage'),
          ),
          {
            // Messages between accounts (phase M): everyone; the list stays beside the open conversation.
            path: '/dashboard/inbox',
            lazy: lazyPage(() => import('@/features/inbox/routes/InboxPage'), 'InboxPage'),
            errorElement: <RouteError />,
            children: [
              {
                index: true,
                lazy: lazyPage(() => import('@/features/inbox/routes/NoConversationPane'), 'NoConversationPane'),
              },
              page(
                '/dashboard/inbox/:id',
                lazyPage(() => import('@/features/inbox/routes/ConversationPane'), 'ConversationPane'),
              ),
            ],
          },
          // Everything the bell holds (phase Q): everyone; their own only.
          page(
            '/dashboard/notifications',
            lazyPage(() => import('@/features/notifications/routes/NotificationsPage'), 'NotificationsPage'),
          ),
          // Events (phase J): everyone reads them; admins manage them (below).
          page('/dashboard/events', lazyPage(() => import('@/features/events/routes/EventsPage'), 'EventsPage')),
          page('/dashboard/events/:id', lazyPage(() => import('@/features/events/routes/EventPage'), 'EventPage')),
          {
            // Attendance (phase O): admins and the unit that records it, the Ushering unit to begin with.
            element: <RequireStaff allow={recordsAttendance} />,
            errorElement: <RouteError />,
            children: [
              page('/dashboard/attendance', lazyPage(() => import('@/features/attendance/routes/AttendancePage'), 'AttendancePage')),
            ],
          },
          {
            // Its statistics: also for those who see all people (phase O).
            element: <RequireStaff allow={seesAttendanceStats} />,
            errorElement: <RouteError />,
            children: [
              page(
                '/dashboard/attendance/statistics',
                lazyPage(() => import('@/features/attendance/routes/AttendanceStatsPage'), 'AttendanceStatsPage'),
              ),
            ],
          },
          {
            element: <RequireStaff allow={worksWithPeople} />,
            errorElement: <RouteError />,
            children: [
              // First timers (phase O, was Follow-up): however they came in.
              page(
                '/dashboard/first-timers',
                lazyPage(() => import('@/features/people/routes/FirstTimersPage'), 'FirstTimersPage'),
              ),
              {
                // Adding and uploading: admins and the Follow-up unit (phase B).
                element: <RequireStaff allow={addsPeople} />,
                errorElement: <RouteError />,
                children: [
                  page(
                    '/dashboard/first-timers/new',
                    lazyPage(() => import('@/features/people/routes/NewPersonPage'), 'NewFirstTimerPage'),
                  ),
                  page(
                    '/dashboard/first-timers/upload',
                    lazyPage(() => import('@/features/people/routes/UploadPeoplePage'), 'UploadPeoplePage'),
                  ),
                ],
              },
              page(
                '/dashboard/first-timers/:id',
                lazyPage(() => import('@/features/people/routes/PersonPage'), 'PersonPage'),
              ),
              // Members, in the Glory Team or not (phase O): the same person page as a first timer's.
              page(
                '/dashboard/members',
                lazyPage(() => import('@/features/people/routes/MembersPage'), 'MembersPage'),
              ),
              {
                // Adding members, by hand or from a list: admins (phase B).
                element: <RequireStaff allow={runsChurch} />,
                errorElement: <RouteError />,
                children: [
                  page(
                    '/dashboard/members/new',
                    lazyPage(() => import('@/features/people/routes/NewPersonPage'), 'NewMemberPage'),
                  ),
                  page(
                    '/dashboard/members/upload',
                    lazyPage(() => import('@/features/people/routes/UploadPeoplePage'), 'UploadMembersPage'),
                  ),
                ],
              },
              page(
                '/dashboard/members/:id',
                lazyPage(() => import('@/features/people/routes/PersonPage'), 'PersonPage'),
              ),
              {
                // How a member signs in: admins and those who see every person (phase O, was the Glory Team page).
                element: <RequireStaff allow={seesAccounts} />,
                errorElement: <RouteError />,
                children: [
                  page(
                    '/dashboard/members/:id/account',
                    lazyPage(() => import('@/features/accounts/routes/MemberAccountPage'), 'MemberAccountPage'),
                  ),
                ],
              },
              // Birthdays, and a person's own birthday email (phase Q): whoever may email people.
              page('/dashboard/birthdays', lazyPage(() => import('@/features/birthdays/routes/BirthdaysPage'), 'BirthdaysPage')),
              page(
                '/dashboard/birthdays/:personId',
                lazyPage(() => import('@/features/birthdays/routes/BirthdayEmailPage'), 'BirthdayEmailPage'),
              ),
              // Email messages (2C item 1)
              page(
                '/dashboard/messages',
                lazyPage(() => import('@/features/messages/routes/MessagesPage'), 'MessagesPage'),
              ),
              page(
                '/dashboard/messages/new',
                lazyPage(() => import('@/features/messages/routes/NewMessagePage'), 'NewMessagePage'),
              ),
              // Pictures for emails (phase B, spec 17.4)
              page(
                '/dashboard/messages/images',
                lazyPage(() => import('@/features/messages/routes/EmailImagesPage'), 'EmailImagesPage'),
              ),
              page(
                '/dashboard/messages/:id',
                lazyPage(() => import('@/features/messages/routes/MessageDetailPage'), 'MessageDetailPage'),
              ),
            ],
          },
          {
            // The units: the admin's, and each one's leaders' (ADR 0022).
            element: <RequireStaff allow={managesUnits} />,
            errorElement: <RouteError />,
            children: [
              page(
                '/dashboard/units',
                lazyPage(() => import('@/features/units/routes/UnitsPage'), 'UnitsPage'),
              ),
              page(
                '/dashboard/units/:id',
                lazyPage(() => import('@/features/units/routes/UnitPage'), 'UnitPage'),
              ),
            ],
          },
          {
            // Templates are kept by those who see everyone; anyone who sends uses them.
            // Bookings are the church's, for those who see everyone too.
            element: <RequireStaff allow={seesAllPeople} />,
            errorElement: <RouteError />,
            children: [
              // The charts (phase G).
              page(
                '/dashboard/analytics',
                lazyPage(() => import('@/features/analytics/routes/AnalyticsPage'), 'AnalyticsPage'),
              ),
              page(
                '/dashboard/reports',
                lazyPage(() => import('@/features/reports/routes/ReportsPage'), 'ReportsPage'),
              ),
              // The church's booked calls and visits (round 3A)
              page(
                '/dashboard/calls-and-visits',
                lazyPage(() => import('@/features/bookings/routes/BookingsPage'), 'BookingsPage'),
              ),
              page(
                '/dashboard/messages/templates/new',
                lazyPage(() => import('@/features/messages/routes/TemplateEditorPage'), 'TemplateEditorPage'),
              ),
              page(
                '/dashboard/messages/templates/:id',
                lazyPage(() => import('@/features/messages/routes/TemplateEditorPage'), 'TemplateEditorPage'),
              ),
            ],
          },
          {
            // Who did what and when (phase P): the admins' own actions are in it, so super admins only.
            element: <RequireStaff allow={isSuperAdmin} />,
            errorElement: <RouteError />,
            children: [
              page(
                '/dashboard/activity-log',
                lazyPage(() => import('@/features/activity-log/routes/ActivityLogPage'), 'ActivityLogPage'),
              ),
              // The scheduled tasks, the queue and its failures (ADR 0057).
              page(
                '/dashboard/settings/background-work',
                lazyPage(() => import('@/features/background-work/routes/BackgroundWorkPage'), 'BackgroundWorkPage'),
              ),
            ],
          },
          {
            // The website's forms (phase I): admins, and whoever is chosen to hear of a kind (phase Q).
            element: <RequireStaff allow={readsForms} />,
            errorElement: <RouteError />,
            children: [
              page('/dashboard/form-responses', lazyPage(() => import('@/features/forms/routes/FormResponsesPage'), 'FormResponsesPage')),
              page('/dashboard/form-responses/:id', lazyPage(() => import('@/features/forms/routes/FormResponsePage'), 'FormResponsePage')),
            ],
          },
          {
            element: <RequireStaff allow={runsChurch} />,
            errorElement: <RouteError />,
            children: [
              page(
                '/dashboard/join-requests',
                lazyPage(
                  () => import('@/features/join-requests/routes/JoinRequestsPage'),
                  'JoinRequestsPage',
                ),
              ),
              page(
                '/dashboard/settings/church',
                lazyPage(() => import('@/features/church/routes/ChurchSettingsPage'), 'ChurchSettingsPage'),
              ),
              // The church's services (phase D, phase O).
              page('/dashboard/services', lazyPage(() => import('@/features/services/routes/ServicesPage'), 'ServicesPage')),
              // Who gets each church-wide notice (round C2, spec 18.4).
              page(
                '/dashboard/settings/notifications',
                lazyPage(() => import('@/features/notices/routes/NotificationSettingsPage'), 'NotificationSettingsPage'),
              ),
              // The newsletter (ADR 0067): its list, its subscribers and settings, and each newsletter.
              page('/dashboard/newsletter', lazyPage(() => import('@/features/newsletter/routes/NewsletterPage'), 'NewsletterPage')),
              page('/dashboard/newsletter/new', lazyPage(() => import('@/features/newsletter/routes/NewsletterDetailPage'), 'NewNewsletterPage')),
              page(
                '/dashboard/newsletter/subscribers/new',
                lazyPage(() => import('@/features/newsletter/routes/AddSubscribersPage'), 'AddSubscribersPage'),
              ),
              page('/dashboard/newsletter/:id', lazyPage(() => import('@/features/newsletter/routes/NewsletterDetailPage'), 'NewsletterDetailPage')),
              // How the church's email goes (phase S, ADR 0055).
              page(
                '/dashboard/settings/email',
                lazyPage(() => import('@/features/email-settings/routes/EmailSettingsPage'), 'EmailSettingsPage'),
              ),
              // The newsletter's settings, beside them (ADR 0069).
              page(
                '/dashboard/settings/newsletter',
                lazyPage(() => import('@/features/newsletter/routes/NewsletterSettingsPage'), 'NewsletterSettingsPage'),
              ),
              // Making, changing and the registrations of events (phase J).
              page('/dashboard/events/new', lazyPage(() => import('@/features/events/routes/EventEditorPage'), 'EventEditorPage')),
              page('/dashboard/events/:id/edit', lazyPage(() => import('@/features/events/routes/EventEditorPage'), 'EventEditorPage')),
              page(
                '/dashboard/events/:id/registrations',
                lazyPage(() => import('@/features/events/routes/EventRegistrationsPage'), 'EventRegistrationsPage'),
              ),
              // …and emailing everyone registered (phase P).
              page('/dashboard/events/:id/email', lazyPage(() => import('@/features/events/routes/EventEmailPage'), 'EventEmailPage')),
              // The website's sermons (phase K): fetching from YouTube, hiding, featuring and moving.
              page('/dashboard/sermons', lazyPage(() => import('@/features/sermons/routes/SermonsAdminPage'), 'SermonsAdminPage')),
              // The website's photos (ADR 0063): the homepage's gallery, About and hero, and the gallery's albums.
              page('/dashboard/website-photos', lazyPage(() => import('@/features/photos/routes/WebsitePhotosPage'), 'WebsitePhotosPage')),
              // The verse of the day (phase M): the verses' turn, the church's own and the days chosen.
              page('/dashboard/verses', lazyPage(() => import('@/features/verses/routes/VersesPage'), 'VersesPage')),
              // The church's follow-up statuses (phase M): the journey's stages and the stop reasons.
              page(
                '/dashboard/settings/follow-up-statuses',
                lazyPage(() => import('@/features/follow-up-statuses/routes/FollowUpStatusesPage'), 'FollowUpStatusesPage'),
              ),
              page(
                '/dashboard/settings/first-timer-form',
                lazyPage(
                  () => import('@/features/church/routes/FirstTimerFormSettingsPage'),
                  'FirstTimerFormSettingsPage',
                ),
              ),
            ],
          },
        ],
      },
    ],
  },
];

/** Every route in the app, under one root that starts each new page at its top. */
export const routes = [{ element: <RouteRoot />, children: pages }];
