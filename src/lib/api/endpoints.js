// Every API endpoint the web app calls, relative to VITE_API_URL, written as in
// docs/api/openapi.yaml. endpoints.test.js checks each against the spec.

/**
 * @typedef {{ method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, slow?: boolean }} Endpoint
 *   `slow`: the server does a lot of work, so the client waits as long as for an upload.
 */

const get = (path) => ({ method: 'GET', path });
const post = (path) => ({ method: 'POST', path });
const put = (path) => ({ method: 'PUT', path });
const patch = (path) => ({ method: 'PATCH', path });
const del = (path) => ({ method: 'DELETE', path });

/** @type {Readonly<Record<string, Endpoint>>} */
export const ENDPOINTS = Object.freeze({
  // Sign-in and passwords
  signIn: post('/auth/sign-in'),
  verifySignIn: post('/auth/sign-in/verify'),
  signOut: post('/auth/sign-out'),
  signOutEverywhere: post('/auth/sign-out-everywhere'),
  forgotPassword: post('/auth/password/forgot'),
  passwordLink: get('/auth/password-links/{token}'),
  setPassword: post('/auth/password'),

  // Signing in with Google (2C item 2)
  authProviders: get('/auth/providers'),
  googleExchange: post('/auth/google/exchange'),

  // The signed-in staff account
  me: get('/me'),
  updateMe: patch('/me'),
  changePassword: put('/me/password'),
  // The kinds of email they get (phase E).
  emailChoices: get('/me/email-choices'),
  saveEmailChoices: put('/me/email-choices'),
  churchEmails: get('/me/church-emails'),
  saveChurchEmails: put('/me/church-emails'),
  uploadAvatar: post('/me/avatar'),
  removeAvatar: del('/me/avatar'),

  // Joining a church
  joinLinkInfo: get('/join/{token}'),
  join: post('/join/{token}'),

  // Accounts
  accounts: get('/accounts'),
  createAccount: post('/accounts'),
  searchAccounts: post('/accounts/search'),
  account: get('/accounts/{user}'),
  updateAccount: patch('/accounts/{user}'),
  deactivateAccount: post('/accounts/{user}/deactivate'),
  reactivateAccount: post('/accounts/{user}/reactivate'),
  deleteAccount: del('/accounts/{user}'),
  resendInvitation: post('/accounts/{user}/invitation'),

  // Join requests and the join link
  joinRequests: get('/join-requests'),
  approveJoinRequest: post('/join-requests/{user}/approve'),
  rejectJoinRequest: post('/join-requests/{user}/reject'),
  churchSummary: get('/church/summary'),
  joinLink: get('/church/join-link'),
  replaceJoinLink: post('/church/join-link'),

  // People being followed up
  people: get('/people'),
  // Searches go in a POST body, so names and phones never land in a URL.
  searchPeople: post('/people/search'),
  createPerson: post('/people'),
  phoneCheck: post('/people/phone-check'),
  assignees: get('/people/assignees'),
  person: get('/people/{person}'),
  updatePerson: patch('/people/{person}'),
  deletePerson: del('/people/{person}'),
  personTimeline: get('/people/{person}/timeline'),
  // A first timer's visits, recorded by hand (phase O): the fifth makes them a member.
  recordVisit: post('/people/{person}/visits'),
  deleteVisit: del('/people/{person}/visits/{visit}'),
  reassignPerson: post('/people/{person}/assignment'),
  stopFollowUp: post('/people/{person}/stop'),
  // A reminder to whoever follows them up (owner, 2026-12-21).
  remindFollower: post('/people/{person}/reminders'),
  resumeFollowUp: post('/people/{person}/resume'),
  integratePerson: post('/people/{person}/integration'),
  retryEmail: post('/people/{person}/email-retry'),
  // The church's photo of them, with their agreement (phase R).
  savePersonPhoto: post('/people/{person}/photo'),
  removePersonPhoto: del('/people/{person}/photo'),
  // Members, in the Glory Team or not (phase O); searches go in a POST body too.
  searchMembers: post('/members/search'),
  recordContact: post('/people/{person}/contacts'),
  // Booked calls and visits (round 3A)
  personBookings: get('/people/{person}/bookings'),
  bookActivity: post('/people/{person}/bookings'),
  moveBooking: patch('/bookings/{activity}'),
  cancelBooking: post('/bookings/{activity}/cancel'),
  // The church's bookings (leaders and admins) and each member's Today list
  churchBookings: get('/bookings'),
  today: get('/me/today'),
  // Each person's own Home (phase F).
  myJourney: get('/me/journey'),
  nextService: get('/me/next-service'),
  teamBirthdays: get('/glory-team/birthdays'),
  // The leaders' and the super admin's Home (phase F).
  followUpOverview: get('/follow-up/overview'),
  emailHealth: get('/email-health'),
  // Who did what and when, for super admins (phase P).
  auditEvents: get('/audit-events'),
  // The charts' numbers (phase G).
  analytics: get('/analytics'),
  reportFirstTimers: get('/reports/first-timers'),
  reportMembers: get('/reports/members'),
  // The bell and the Notifications page: the signed-in account's own (round 3A, phase Q)
  notifications: get('/notifications'),
  unreadNotifications: get('/notifications/unread-count'),
  readNotifications: post('/notifications/read'),
  unreadNotificationsAgain: post('/notifications/unread'),
  deleteNotifications: post('/notifications/delete'),
  deleteReadNotifications: post('/notifications/delete-read'),
  readAllNotifications: post('/notifications/read-all'),
  // The first-timer welcome, sent from their page (2E, ADR 0023)
  personWelcome: get('/people/{person}/welcome'),
  welcomePerson: post('/people/{person}/welcome'),
  sendWelcomeEmails: post('/people/welcome-emails'),
  personData: get('/people/{person}/data'),
  // Birthdays, and a person's own birthday email in place of the general greeting (phase Q)
  // A list of them may hold a search, so it's always a POST: a name never lands in a URL (ADR 0059).
  searchBirthdays: post('/birthdays/search'),
  searchBirthdayMessages: post('/birthday-messages/search'),
  birthdayMessage: get('/people/{person}/birthday-message'),
  saveBirthdayMessage: put('/people/{person}/birthday-message'),
  deleteBirthdayMessage: del('/people/{person}/birthday-message'),
  uploadTemplate: get('/people/upload-template'),
  createUpload: post('/people/uploads'),
  upload: get('/people/uploads/{upload}'),
  // Adds up to 2,000 people in one go.
  confirmUpload: { ...post('/people/uploads/{upload}/confirm'), slow: true },
  discardUpload: del('/people/uploads/{upload}'),

  // Email messages to the people a church follows up (2C item 1)
  messages: get('/messages'),
  createMessage: post('/messages'),
  messageAudience: get('/messages/audience'),
  checkEmailList: post('/messages/email-list'),
  messageRecipients: get('/messages/{message}/recipients'),
  message: get('/messages/{message}'),
  cancelMessage: post('/messages/{message}/cancel'),
  // Messages by WhatsApp, sent by hand (round C2): a checklist's ticks, and one person's.
  markRecipientSent: post('/messages/{message}/recipients/{recipient}/sent'),
  skipRecipient: post('/messages/{message}/recipients/{recipient}/skip'),
  sendByHand: post('/people/{person}/messages-by-hand'),
  messageTemplates: get('/message-templates'),
  createMessageTemplate: post('/message-templates'),
  updateMessageTemplate: patch('/message-templates/{template}'),
  deleteMessageTemplate: del('/message-templates/{template}'),
  resetMessageTemplate: post('/message-templates/{template}/reset'),
  // Pictures for emails (phase B, spec 17.4)
  emailImages: get('/email-images'),
  uploadEmailImage: post('/email-images'),
  deleteEmailImage: del('/email-images/{image}'),
  // An email's "Stop these emails" link: public, the token is the permission.
  emailPreferences: get('/public/email-preferences'),
  stopEmails: post('/public/email-preferences/stop'),

  // The newsletter on the website (ADR 0067): signing up, and its emails' links (the token is the permission).
  signUpForNewsletter: post('/public/newsletter/subscriptions'),
  confirmNewsletter: post('/public/newsletter/confirm'),
  newsletterLink: get('/public/newsletter/unsubscribe'),
  unsubscribeFromNewsletter: post('/public/newsletter/unsubscribe'),
  // …and managing it: admins and super admins. A search goes in a POST's body.
  newsletters: get('/newsletters'),
  createNewsletter: post('/newsletters'),
  newsletterOverview: get('/newsletters/overview'),
  newsletterAudience: get('/newsletters/audience'),
  newsletter: get('/newsletters/{newsletter}'),
  updateNewsletter: put('/newsletters/{newsletter}'),
  deleteNewsletter: del('/newsletters/{newsletter}'),
  sendNewsletter: post('/newsletters/{newsletter}/send'),
  // It goes while they wait, so it takes longer.
  testNewsletter: { ...post('/newsletters/{newsletter}/test'), slow: true },
  cancelNewsletter: post('/newsletters/{newsletter}/cancel'),
  retryNewsletter: post('/newsletters/{newsletter}/retry'),
  duplicateNewsletter: post('/newsletters/{newsletter}/duplicate'),
  searchSubscribers: post('/newsletter-subscribers/search'),
  addSubscribers: post('/newsletter-subscribers'),
  unsubscribeSubscribers: post('/newsletter-subscribers/unsubscribe'),
  deleteSubscribers: post('/newsletter-subscribers/delete'),
  changeSubscriber: patch('/newsletter-subscribers/{subscriber}'),
  retrySubscriberAddress: post('/newsletter-subscribers/{subscriber}/email-retry'),
  exportSubscribers: { ...get('/newsletter-subscribers/export'), slow: true },
  // Its mailbox: super admins. A test email goes first.
  newsletterMailbox: get('/newsletter-mailbox'),
  changeNewsletterMailbox: { ...put('/newsletter-mailbox'), slow: true },
  removeNewsletterMailbox: del('/newsletter-mailbox'),
  // Hostinger is asked whether the key opens the mailbox before it's saved (ADR 0069).
  setNewsletterReportsKey: { ...put('/newsletter-mailbox/reports-key'), slow: true },
  removeNewsletterReportsKey: del('/newsletter-mailbox/reports-key'),

  // The first-timer form: public (no token), and its settings (admins)
  firstTimerForm: get('/public/first-timer-form'),
  submitFirstTimerForm: post('/public/first-timer-form'),
  // The church's forms (phase I): a prayer request, a question or a testimony, from anyone.
  sendForm: post('/public/form-responses'),
  publicServiceTimes: get('/public/service-times'),
  // …and reading them (admins and super admins): a search goes in a POST's body.
  searchFormResponses: post('/form-responses/search'),
  formResponse: get('/form-responses/{formResponse}'),
  setFormResponsesStatus: post('/form-responses/status'),
  deleteFormResponses: post('/form-responses/delete'),

  // Events (phase J): everyone reads them; admins manage them and their registrations.
  events: get('/events'),
  event: get('/events/{event}'),
  createEvent: post('/events'),
  updateEvent: patch('/events/{event}'),
  deleteEvent: del('/events/{event}'),
  uploadEventImage: post('/events/{event}/images'),
  makeEventImageCover: post('/events/{event}/images/{image}/cover'),
  deleteEventImage: del('/events/{event}/images/{image}'),
  registerMyself: post('/events/{event}/registration'),
  cancelMyRegistration: del('/events/{event}/registration'),
  searchEventRegistrations: post('/events/{event}/registrations/search'),
  exportEventRegistrations: { ...get('/events/{event}/registrations/export'), slow: true },
  removeEventRegistration: del('/events/{event}/registrations/{registration}'),
  // Emailing everyone registered (phase P).
  eventEmails: get('/events/{event}/emails'),
  emailRegistered: post('/events/{event}/emails'),
  // …and for visitors: the homepage's featured events, an event's page and registering from it.
  featuredEvents: get('/public/events'),
  publicEvent: get('/public/events/{eventSlug}'),
  registerForEvent: post('/public/events/{eventSlug}/registrations'),
  // Sermons (phase K): for everyone, the visible ones…
  sermons: get('/public/sermons'),
  sermonHighlights: get('/public/sermons/highlights'),
  sermonShelves: get('/public/sermons/shelves'),
  sermonFilters: get('/public/sermons/filters'),
  // …each day group's shelf (phase S)…
  sermonDays: get('/public/sermons/days'),
  publicSermon: get('/public/sermons/{videoId}'),
  // …and for admins and super admins: fetching them from YouTube and managing them.
  latestSermonFetch: get('/sermons/fetches/latest'),
  fetchSermons: post('/sermons/fetches'),
  managedSermons: get('/sermons'),
  updateSermon: patch('/sermons/{sermon}'),
  updateSermons: post('/sermons/bulk'),
  sermonGroups: get('/sermon-groups'),
  sermonGroupChoices: get('/sermon-groups/choices'),
  updateSermonGroup: patch('/sermon-groups/{sermonGroup}'),
  // The website's photos (ADR 0063): for everyone, the shown ones…
  websitePhotos: get('/public/website-photos'),
  gallery: get('/public/gallery'),
  galleryAlbums: get('/public/gallery/albums'),
  galleryPhoto: get('/public/gallery/{photo}'),
  // …and for admins and super admins: every section's photos and the gallery's albums.
  managedPhotos: get('/website-photos'),
  uploadPhoto: post('/website-photos'),
  updatePhoto: patch('/website-photos/{photo}'),
  orderPhotos: post('/website-photos/order'),
  updatePhotos: post('/website-photos/bulk'),
  deletePhotos: post('/website-photos/delete'),
  photoAlbums: get('/photo-albums'),
  createPhotoAlbum: post('/photo-albums'),
  orderPhotoAlbums: post('/photo-albums/order'),
  renamePhotoAlbum: patch('/photo-albums/{album}'),
  deletePhotoAlbum: del('/photo-albums/{album}'),
  // The verse of the day (phase M): everyone's, and for admins and super admins the list and the days chosen ahead.
  verseOfTheDay: get('/public/verse'),
  verses: get('/verses'),
  createVerse: post('/verses'),
  updateVerse: patch('/verses/{verse}'),
  deleteVerse: del('/verses/{verse}'),
  versePins: get('/verses/pins'),
  pinVerse: put('/verses/pins/{date}'),
  unpinVerse: del('/verses/pins/{date}'),
  firstTimerFormSettings: get('/church/first-timer-form'),
  updateFirstTimerFormSettings: patch('/church/first-timer-form'),

  // The church's services, kept by admins (phase D, phase O); attendance and visits are recorded against them.
  services: get('/services'),
  createService: post('/services'),
  updateService: patch('/services/{service}'),
  deleteService: del('/services/{service}'),

  // The church's follow-up statuses (phase M): everyone reads them; admins and super admins change them.
  followUpStatuses: get('/follow-up/statuses'),
  updateJourneyStage: patch('/follow-up/stages/{stage}'),
  createStopReason: post('/follow-up/stop-reasons'),
  orderStopReasons: post('/follow-up/stop-reasons/order'),
  updateStopReason: patch('/follow-up/stop-reasons/{stopReason}'),

  // Messaging between accounts (phase M): a conversation answers its current members only.
  peopleToMessage: get('/people-to-message'),
  conversations: get('/conversations'),
  startConversation: post('/conversations'),
  inboxUnreadCount: get('/conversations/unread-count'),
  conversation: get('/conversations/{conversation}'),
  readConversation: post('/conversations/{conversation}/read'),
  archiveConversation: post('/conversations/{conversation}/archive'),
  unarchiveConversation: post('/conversations/{conversation}/unarchive'),
  muteConversation: post('/conversations/{conversation}/mute'),
  leaveConversation: post('/conversations/{conversation}/leave'),
  sendConversationMessage: post('/conversations/{conversation}/messages'),
  editConversationMessage: patch('/conversations/{conversation}/messages/{message}'),
  deleteConversationMessage: del('/conversations/{conversation}/messages/{message}'),

  // Attendance (phase O): admins and the unit that records it (Ushering by default) record each service's
  // numbers; its leaders and the admins finalise them. Statistics also for those who see all people.
  attendance: get('/attendance'),
  recordAttendance: post('/attendance'),
  attendanceSetup: get('/attendance/setup'),
  attendanceStats: get('/attendance/stats'),
  chooseAttendanceUnit: put('/attendance/unit'),
  updateAttendance: patch('/attendance/{attendance}'),
  deleteAttendance: del('/attendance/{attendance}'),
  finaliseAttendance: post('/attendance/{attendance}/finalise'),
  reopenAttendance: post('/attendance/{attendance}/reopen'),
  // The units the Glory Team serve in, and who is in each (2D item 1; 2E, ADR 0022)
  units: get('/units'),
  createUnit: post('/units'),
  unit: get('/units/{unit}'),
  updateUnit: patch('/units/{unit}'),
  deleteUnit: del('/units/{unit}'),
  unitMembers: get('/units/{unit}/members'),
  addUnitMembers: post('/units/{unit}/members'),
  unitCandidates: get('/units/{unit}/candidates'),
  setUnitMember: put('/units/{unit}/members/{user}'),
  removeUnitMember: del('/units/{unit}/members/{user}'),

  // Church settings
  churchSettings: get('/church'),
  updateChurchSettings: patch('/church'),
  // Round C2: the church's public details (header, footer, titles) and setting it up.
  churchProfile: get('/church/profile'),
  // Who gets each church-wide notice (round C2, spec 18.4).
  notices: get('/notices'),
  setNoticeRecipients: put('/notices/{notice}'),
  automations: get('/automations'),
  setAutomation: patch('/automations/{automation}'),
  // How the church's email goes (phase S, ADR 0055): admins and super admins.
  emailSettings: get('/email-settings'),
  updateEmailSettings: put('/email-settings'),
  sendTestEmail: post('/email-settings/test'),
  // What email goes through, and ZeptoMail's reports (ADR 0059): super admins. A test email goes first, so it takes longer.
  changeEmailConnection: { ...put('/email-settings/connection'), slow: true },
  useServerEmail: { ...del('/email-settings/connection'), slow: true },
  makeReportsKey: post('/email-settings/reports-key'),
  // Background work (ADR 0057): super admins.
  backgroundWork: get('/background-work'),
  runScheduledTask: post('/background-work/tasks/{task}/run'),
  pauseScheduledTask: put('/background-work/tasks/{task}/paused'),
  failedWork: get('/background-work/failed'),
  retryFailedWork: post('/background-work/failed/retry'),
  deleteFailedWork: del('/background-work/failed'),
  churchLogo: post('/church/logo'),
  deleteChurchLogo: del('/church/logo'),
});
