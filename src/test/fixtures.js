// Sample API objects, shaped like docs/api/openapi.yaml's schemas, for tests.

/** A person's first and last name from their full name, unless given (as the API sends both). */
const withNameParts = (person) => {
  const [first, ...rest] = person.name.trim().split(/\s+/);
  return { first_name: first, last_name: rest.join(' ') || null, ...person };
};

export const aChurch = (overrides = {}) => ({
  id: '01JCHURCH00000000000000000',
  name: 'GCCC Ojodu',
  // Worked out from the name by the API (phase N).
  short_name: 'GCCC Oj',
  country_code: 'NG',
  timezone: 'Africa/Lagos',
  sign_off_name: 'Church Admin',
  tagline: null,
  about: null,
  address: null,
  city: 'Lagos',
  postal_code: null,
  state: null,
  map_url: null,
  contact_phone: null,
  whatsapp_phone: null,
  contact_email: null,
  website: null,
  facebook_url: null,
  instagram_url: null,
  youtube_url: null,
  x_url: null,
  tiktok_url: null,
  telegram_url: null,
  logo_url: null,
  ...overrides,
});

/** GET /church/profile (round C2): what anyone may see of the church. */
export const aChurchProfile = (overrides = {}) => ({
  name: 'GCCC Ibadan',
  short_name: 'GCCC Ib',
  country_code: 'NG',
  tagline: null,
  about: null,
  logo_url: null,
  address: null,
  city: 'Lagos',
  postal_code: null,
  state: null,
  map_url: null,
  contact_phone: null,
  whatsapp_phone: null,
  contact_email: null,
  website: null,
  socials: [],
  ...overrides,
});

export const anAccount = (overrides = {}) =>
  withNameParts({
    id: '01JACCOUNT0000000000000000',
    name: 'Ada Obi',
    email: 'ada@example.com',
    phone: '+2348031234567',
    gender: 'female',
    role: 'worker',
    status: 'active',
    in_follow_up: true,
    receives_first_timers: true,
    last_sign_in_at: '2026-11-28T13:05:00Z',
    created_at: '2026-11-01T09:00:00Z',
    ...overrides,
  });

/** A profile's own details (GET /me and one account's page, 2D item 1). */
const NO_DETAILS = {
  whatsapp: null,
  birthday: null,
  address: null,
  area: null,
  city: null,
  state: null,
  landmark: null,
  units: [],
};

/** The church's Follow-up unit (ADR 0022). */
export const FOLLOW_UP_UNIT = Object.freeze({
  id: '01JUNITF0110WUP00000000000',
  name: 'Follow-up',
  kind: 'follow_up',
});

/**
 * What /me says each role may do, as a plain account of it would (ADR 0022):
 * a super admin and an admin run the church; a member (worker) is in the
 * Follow-up unit, so works with people but records no attendance. Each is a Glory Team member with a password of their own (phase B).
 */
const A_TEAM_MEMBER = { membership: 'member', glory_team: true, must_change_password: false };
const RUNS_CHURCH = {
  sees_all_people: true,
  sees_first_timers: true,
  works_with_people: true,
  adds_people: true,
  records_attendance: true,
  sees_attendance_stats: true,
  follow_up_position: null,
  led_unit_ids: [],
  sees_accounts: true,
  form_kinds: ['question', 'prayer', 'testimony', 'contact'],
  ...A_TEAM_MEMBER,
};
const ACCESS = {
  super_admin: RUNS_CHURCH,
  admin: RUNS_CHURCH,
  worker: {
    sees_all_people: false,
    sees_first_timers: true,
    works_with_people: true,
    adds_people: true,
    records_attendance: false,
    sees_attendance_stats: false,
    follow_up_position: 'member',
    led_unit_ids: [],
    sees_accounts: false,
    form_kinds: [],
    ...A_TEAM_MEMBER,
  },
};

/** The /me payload: the account, what it may do, and its church. */
export const aMe = (role = 'worker', overrides = {}) => ({
  account: anAccount({ role, ...NO_DETAILS, ...(overrides.account ?? {}) }),
  access: { ...ACCESS[role], ...(overrides.access ?? {}) },
  // church: null is a church not set up yet (round C2).
  church: overrides.church === null ? null : aChurch(overrides.church ?? {}),
});

/** A member who leads the Follow-up unit: sees every person, and members' accounts (ADR 0022, phase O). */
export const aFollowUpLeader = (overrides = {}) =>
  aMe('worker', {
    ...overrides,
    account: { units: [{ ...FOLLOW_UP_UNIT, position: 'leader' }], ...(overrides.account ?? {}) },
    access: {
      sees_all_people: true,
      sees_attendance_stats: true,
      follow_up_position: 'leader',
      led_unit_ids: [FOLLOW_UP_UNIT.id],
      sees_accounts: true,
      ...(overrides.access ?? {}),
    },
  });

/**
 * A /me for a test that opens a page as someone: 'leader' (a Follow-up
 * leader), or a role ('super_admin', 'admin', 'worker').
 */
export const aMeAs = (who, overrides = {}) =>
  who === 'leader' ? aFollowUpLeader(overrides) : aMe(who, overrides);

/**
 * A first timer or a plain member who signs in (phase B): in no unit, no
 * people, not in the Glory Team. Their sign-in was made for them.
 * @param {'first_timer' | 'member'} membership
 */
export const aSignedInPerson = (membership = 'first_timer', overrides = {}) =>
  aMe('worker', {
    ...overrides,
    account: { in_follow_up: false, receives_first_timers: false, ...(overrides.account ?? {}) },
    access: {
      sees_first_timers: false,
      works_with_people: false,
      adds_people: false,
      records_attendance: false,
      sees_attendance_stats: false,
      follow_up_position: null,
      membership,
      glory_team: false,
      ...(overrides.access ?? {}),
    },
  });

/** The church's Ushering unit, which records attendance (phase M, phase O). */
export const USHERING_UNIT = Object.freeze({ id: '01JUNITUSHER00000000000000', name: 'Ushering', kind: 'ushering' });

/**
 * A member in no Follow-up unit, in the Ushering unit (`position`): no people,
 * no Glory Team (ADR 0022); they record attendance and see its statistics (phase O).
 */
export const anUsher = (overrides = {}, position = 'member') =>
  aMe('worker', {
    ...overrides,
    account: {
      in_follow_up: false,
      units: [{ ...USHERING_UNIT, position }],
      ...(overrides.account ?? {}),
    },
    access: {
      sees_first_timers: false,
      works_with_people: false,
      adds_people: false,
      records_attendance: true,
      sees_attendance_stats: true,
      follow_up_position: null,
      led_unit_ids: position === 'member' ? [] : [USHERING_UNIT.id],
      ...(overrides.access ?? {}),
    },
  });

/** A unit as the Units pages get it (OpenAPI Unit): the admin's view by default. */
export const aUnit = (overrides = {}) => ({
  id: '01JUNITMEDIA00000000000000',
  name: 'Media',
  kind: null,
  members_count: 0,
  leaders: [],
  my_position: null,
  can: { manage: true, appoint: true },
  ...overrides,
});

/** The Programs unit (round C2): its leaders get the day's birthdays by default. */
export const PROGRAMS_UNIT = { id: '01JUNITPROGRAMS00000000000', name: 'Programs' };
export const FOLLOW_UP_UNIT_ID = '01JUNITFOLLOWUP00000000000';

/** An automatic message and how it goes (OpenAPI Automation, round C2): the birthday greeting by default. */
export const anAutomation = (overrides = {}) => ({
  automation: 'birthday_greeting',
  label: 'Birthday greeting',
  description: 'On someone’s birthday, at the time you choose.',
  email: true,
  by_hand: 'no_email',
  send_at: '08:00',
  ...overrides,
});

/** GET /automations with nothing changed: every automatic message with its defaults. */
export const someAutomations = () => [
  anAutomation({
    automation: 'form_welcome',
    label: 'First-timer welcome',
    description: 'When someone fills in the first-timer form.',
    send_at: null,
  }),
  anAutomation({
    automation: 'member_welcome',
    label: 'Member welcome',
    description: 'When someone becomes a member.',
    send_at: null,
  }),
  anAutomation(),
];

/** The kinds of email an account gets (phase E, GET /me/email-choices): all on at first. */
export const someEmailChoices = (off = []) =>
  [
    [
      'people',
      'Your people',
      'When you’re given someone to follow up, their welcome waits, a visit is due or a birthday comes.',
    ],
    ['notices', 'Church notices', 'The church’s notices you were chosen for, such as join requests, new members and forms sent from the website.'],
    ['digests', 'Your day and summaries', '“Your day” at 7:00 am, and the Monday summaries.'],
    ['units', 'Your units', 'When you’re added to a unit, given a new place in it, or removed.'],
    ['messages', 'Messages', 'When a message to you is still unread 15 minutes after it was sent.'],
  ].map(([category, label, description]) => ({ category, label, description, on: !off.includes(category) }));

/** The first-timer form's link, questions and code (OpenAPI FirstTimerFormSettings). */
export const aFirstTimerFormSettings = (overrides = {}) => ({
  url: 'http://localhost:5173/first-timer',
  city: 'Ibadan',
  questions: [],
  qr: { size: 21, rows: Array.from({ length: 21 }, (_, y) => Array.from({ length: 21 }, (_, x) => ((x * y) % 3 ? '0' : '1')).join('')) },
  ...overrides,
});

/** A church-wide notice and who gets it (OpenAPI Notice, round C2). */
export const aNotice = (overrides = {}) => ({
  notice: 'birthdays_today',
  label: 'Birthdays today',
  description: 'Each morning, everyone born that day. Whoever follows someone up is still told of their own.',
  group: 'birthdays',
  recipients: [{ kind: 'unit_leaders', unit_id: PROGRAMS_UNIT.id, unit_name: PROGRAMS_UNIT.name }],
  ...overrides,
});

const followUpLeaders = [{ kind: 'unit_leaders', unit_id: FOLLOW_UP_UNIT_ID, unit_name: 'Follow-up' }];

/** GET /notices as set up (round C2): every notice with its default recipients. */
export const someNotices = () => [
  aNotice(),
  aNotice({
    notice: 'birthdays_this_week',
    label: 'Birthdays this week',
    description: 'On Mondays, the week’s birthdays.',
    recipients: [{ kind: 'admins' }, ...followUpLeaders],
  }),
  ...[
    ['new_first_timer', 'New first timers'],
    ['not_contacted_5_days', 'Not reached after 5 days'],
    ['visit_due', 'Visits due'],
    ['stopped_coming', 'Stopped coming'],
    ['stop_status', 'Follow-up stopped'],
    ['made_member', 'New members'],
    ['back_around', 'Back from travelling'],
  ].map(([notice, label]) =>
    aNotice({
      notice,
      label,
      description: `About ${label.toLowerCase()}.`,
      group: 'follow_up',
      recipients: notice === 'made_member' ? [{ kind: 'admins' }, ...followUpLeaders] : followUpLeaders,
    }),
  ),
  // Phase E: the Monday summaries.
  ...[
    ['follow_up_summary', 'Monday follow-up summary', followUpLeaders],
    ['weekly_summary', 'Weekly summary', [{ kind: 'admins' }]],
  ].map(([notice, label, recipients]) =>
    aNotice({
      notice,
      label,
      description: `About the ${label.toLowerCase()}.`,
      group: 'summaries',
      recipients,
    }),
  ),
  aNotice({
    notice: 'join_request',
    label: 'Join requests',
    description:
      'In the bell, when someone asks to join with the church’s link. In Your day each morning, the requests still waiting.',
    group: 'accounts',
    recipients: [{ kind: 'admins' }],
  }),
  // Phase Q: the website's forms, to the admins until someone else is chosen.
  ...[
    ['form_testimony', 'Testimonies'],
    ['form_prayer', 'Prayer requests'],
    ['form_question', 'Questions'],
    ['form_contact', 'Contact messages'],
  ].map(([notice, label]) =>
    aNotice({
      notice,
      label,
      description: `Whoever you choose can read all ${label.toLowerCase()}.`,
      group: 'forms',
      recipients: [{ kind: 'admins' }],
    }),
  ),
];

/** Someone in a unit, with their place (OpenAPI UnitMember). */
export const aUnitMember = (overrides = {}) => ({
  id: '01JACCOUNT0000000000000000',
  name: 'Ada Obi',
  email: 'ada@example.com',
  avatar_url: null,
  role: 'worker',
  position: 'member',
  ...overrides,
});

/** A person being followed up, as GET /people/{person} sends it (OpenAPI Person). */
export const aPerson = (overrides = {}) =>
  withNameParts({
    id: '01JPERSON00000000000000000',
    name: 'Ada Okafor',
    phone: '+2348031234567',
    whatsapp: null,
    email: null,
    emails_stopped_at: null,
    email_bounced_at: null,
    gender: 'female',
    birthday: null,
    birthday_greeting: null,
    address: '12 Bodija Road',
    area: 'Bodija',
    city: 'Ibadan',
    state: 'Oyo',
    landmark: null,
    membership: 'first_timer',
    glory_team: false,
    has_account: false,
    source: 'evangelism',
    welcome_status: null,
    // The journey and its stop status (phase C).
    journey_status: 'not_contacted',
    stop_status: null,
    stopped_at: null,
    back_around_on: null,
    first_visit_on: null,
    visit_due_on: null,
    visit_done_at: null,
    member_since: null,
    new_member: false,
    // Visits (phase O): the first, then each one recorded by hand; the fifth makes them a member.
    visit_count: 0,
    visits: [],
    // Their account's photo, units and (for those who see accounts) the account itself (phase O).
    avatar_url: null,
    // The church's photo of them, taken with their agreement (phase R).
    photo: null,
    units: [],
    account: null,
    reached_on: '2026-11-17',
    reached_place: 'Bodija market',
    added_by: { id: '01JACCOUNT0000000000000000', name: 'Tunde Adebayo' },
    assigned_to: { id: '01JACCOUNT0000000000000000', name: 'Tunde Adebayo' },
    assigned_at: '2026-11-17T09:00:00Z',
    // Today's reminder to whoever follows them up (one a day), or null.
    reminded_today: null,
    consent: {
      method: 'manual',
      at: '2026-11-17T09:00:00Z',
      recorded_by: { id: '01JACCOUNT0000000000000000', name: 'Tunde Adebayo' },
    },
    first_timer: null,
    can: {
      update: true,
      edit: true,
      reassign: false,
      stop: true,
      resume: false,
      integrate: false,
      record_visit: false,
      delete: false,
      download_data: false,
      email: false,
      photo: false,
      remind: false,
    },
    created_at: '2026-11-17T09:00:00Z',
    updated_at: '2026-11-17T09:00:00Z',
    ...overrides,
  });

/** An open booking: a call on Thu 10 Dec 2026 at 11:30 in Lagos, for the person's member (round 3A). */
export const aBooking = (overrides = {}) => ({
  id: '01JBOOKING0000000000000000',
  kind: 'call',
  status: 'booked',
  outcome: null,
  notes: null,
  due_at: '2026-12-10T10:30:00Z',
  happened_at: null,
  booked_by: { id: '01JACCOUNT0000000000000000', name: 'Tunde Adebayo' },
  recorded_by: null,
  users: [{ id: '01JACCOUNT0000000000000000', name: 'Tunde Adebayo' }],
  person: { id: '01JPERSON00000000000000000', name: 'Ada Okafor', membership: 'first_timer' },
  ...overrides,
});

/** A bell notification, unread: a first timer assigned to the viewer (round 3A). */
export const aNotification = (overrides = {}) => ({
  id: '9b2f6c1e-0000-4000-8000-000000000001',
  type: 'person_assigned',
  group: 'people',
  text: 'Ada Okafor is now yours to follow up.',
  to: '/dashboard/first-timers/01JPERSON00000000000000000',
  read_at: null,
  created_at: '2026-12-01T09:00:00Z',
  ...overrides,
});

/** A row of the people list (no phone, WhatsApp or address). */
export const aPersonRow = (overrides = {}) => {
  const {
    id,
    name,
    first_name,
    last_name,
    membership,
    glory_team,
    has_account,
    journey_status,
    stop_status,
    visit_due_on,
    new_member,
    area,
    source,
    welcome_status,
    assigned_to,
    assigned_at,
    created_at,
    email,
  } = aPerson(overrides);
  const last_visit_on = overrides.last_visit_on ?? null;
  // The church's photo's face, else their account's own photo (phase R).
  const face_url = overrides.face_url ?? null;
  const has_email = overrides.has_email ?? email !== null;
  // A list row's `can`: whether the viewer may email them (true unless said otherwise), and send them their welcome (ADR 0061).
  const can = { email: overrides.can?.email ?? true, welcome_email: overrides.can?.welcome_email ?? false };
  return {
    id,
    name,
    first_name,
    last_name,
    face_url,
    membership,
    glory_team,
    has_account,
    journey_status,
    stop_status,
    visit_due_on,
    last_visit_on,
    new_member,
    area,
    source,
    welcome_status,
    has_email,
    can,
    assigned_to,
    assigned_at,
    created_at,
  };
};

/**
 * A row of the Members list (phase O, OpenAPI MemberListItem): Kemi, a Glory
 * Team member in the Choir, with her contact details; her account only for
 * those who see accounts (here, none: pass `account`).
 */
export const aMemberRow = (overrides = {}) => ({
  id: '01JPERSONKEMI0000000000000',
  name: 'Kemi Bello',
  first_name: 'Kemi',
  last_name: 'Bello',
  face_url: null,
  gender: 'female',
  phone: '+2348031112222',
  whatsapp: null,
  email: 'kemi@example.com',
  birthday: { day: 7, month: 3 },
  area: 'Bodija',
  member_since: '2025-03-02',
  new_member: false,
  glory_team: true,
  has_account: true,
  units: [{ id: '01JUNITCHOIR00000000000000', name: 'Choir', position: 'member' }],
  account: null,
  assigned_to: null,
  stop_status: null,
  can: { email: true },
  created_at: '2025-03-02T09:00:00Z',
  ...overrides,
});

/** A visit recorded by hand (phase O): last Sunday's, their second, recorded by Tunde. */
export const aVisit = (overrides = {}) => ({
  id: '01JVISIT000000000000000001',
  service: { id: '01JSERVICESUNDAY0000000000', name: 'Sunday service' },
  held_on: '2026-12-06',
  first: false,
  recorded_by: { id: '01JACCOUNT0000000000000000', name: 'Tunde Adebayo' },
  can: { delete: true },
  ...overrides,
});

/** A timeline entry (OpenAPI TimelineEntry). */
export const aTimelineEntry = (overrides = {}) => ({
  id: '01JENTRY000000000000000000',
  kind: 'created',
  occurred_at: '2026-11-17T09:00:00Z',
  actor: { id: '01JACCOUNT0000000000000000', name: 'Tunde Adebayo' },
  details: {
    source: 'evangelism',
    entered: 'hand',
    assigned_to: { id: '01JACCOUNT0000000000000000', name: 'Tunde Adebayo' },
    consent_method: 'manual',
  },
  note: null,
  ...overrides,
});

/** An email message (OpenAPI Message), sent to one person. */
export const aMessage = (overrides = {}) => ({
  id: '01JMESSAGE0000000000000000',
  channel: 'email',
  subject: 'Welcome, {first_name}',
  body_html: '<p>Hello {first_name}, we were glad to meet you.</p>',
  body_text: null,
  status: 'sent',
  send_at: null,
  sent_at: '2026-12-03T09:00:00Z',
  sender: { id: '01JACCOUNT0000000000000000', name: 'Ada Obi' },
  counts: { total: 1, pending: 0, to_send: 0, sent: 1, skipped: 0, failed: 0 },
  tracking: null,
  can: { cancel: false, tick: false },
  created_at: '2026-12-03T09:00:00Z',
  ...overrides,
});

/**
 * A checklist by hand (OpenAPI Message, round C2): a WhatsApp message to Ada
 * (still to send, with her words and number) and Bola (sent), for its writer.
 */
export const aChecklist = (overrides = {}) =>
  aMessage({
    id: '01JCHECKLIST00000000000000',
    channel: 'whatsapp',
    subject: null,
    body_html: null,
    body_text: 'Hello {first_name}, we missed you.',
    status: 'to_send',
    sent_at: null,
    counts: { total: 2, pending: 0, to_send: 1, sent: 1, skipped: 0, failed: 0 },
    can: { cancel: false, tick: true },
    recipients: [
      {
        id: '01JROWADA00000000000000000',
        person: { id: '01JPERSONADA00000000000000', name: 'Ada Okafor', membership: 'first_timer' },
        status: 'to_send',
        skip_reason: null,
        sent_at: null,
        words: 'Hello Ada, we missed you.',
        phone: '+2348031234567',
        cant_send: null,
      },
      {
        id: '01JROWBOLA0000000000000000',
        person: { id: '01JPERSONBOLA0000000000000', name: 'Bola Ade', membership: 'member' },
        status: 'sent',
        skip_reason: null,
        sent_at: '2026-12-03T10:00:00Z',
        words: null,
        phone: null,
        cant_send: null,
      },
    ],
    ...overrides,
  });

/** A message template (OpenAPI MessageTemplate). */
export const aMessageTemplate = (overrides = {}) => ({
  id: '01JTEMPLATE000000000000000',
  name: 'Welcome',
  subject: 'Welcome, {first_name}',
  body_html: '<p>Hello {first_name}, thank you for visiting {church_name}.</p>',
  text: 'Hello {first_name}, thank you for visiting {church_name}.',
  kind: null,
  sent_by_itself: false,
  can_delete: true,
  updated_at: '2026-12-01T09:00:00Z',
  ...overrides,
});

/** A picture in the email library (OpenAPI EmailImage, phase B): unused, deletable. */
export const anEmailImage = (overrides = {}) => ({
  id: '01JIMAGE000000000000000000',
  url: 'https://res.cloudinary.com/demo/image/upload/c_limit,w_1200/q_auto/v1/gccc/email-images/picnic.jpg',
  thumbnail_url:
    'https://res.cloudinary.com/demo/image/upload/c_fill,w_320,h_200/f_auto/q_auto/v1/gccc/email-images/picnic',
  width: 800,
  height: 600,
  file_name: 'Church picnic.jpg',
  uploaded_by: { id: '01JACCOUNT0000000000000000', name: 'Ada Obi' },
  created_at: '2026-12-05T09:00:00Z',
  used_in: [],
  can_delete: true,
  ...overrides,
});

/** A first timer's welcome (OpenAPI PersonWelcome): not welcomed yet by default (2E, ADR 0023). */
export const aWelcome = (overrides = {}) => ({
  status: 'pending',
  welcomed_at: null,
  welcomed_by: null,
  text: 'Dear Ada,\n\nWe are glad you attended our service at GCCC Ojodu.',
  can: { email: false, mark: true },
  ...overrides,
});

/**
 * One of the church's services (phase D, phase O; OpenAPI Service): the
 * Sunday service a church starts with, weekly at 8:00 am, onsite, no end time.
 */
export const aService = (overrides = {}) => ({
  id: '01JSERVICESUNDAY0000000000',
  name: 'Sunday service',
  kind: 'weekly',
  mode: 'onsite',
  weekday: 0,
  held_on: null,
  starts_at: '08:00',
  ends_at: null,
  meeting_url: null,
  archived: false,
  can: { delete: false },
  ...overrides,
});

/** A paginated list response, as Laravel sends it. */
export const paginated = (items, meta = {}) => ({
  data: items,
  links: { first: null, last: null, prev: null, next: null },
  meta: {
    current_page: 1,
    from: items.length ? 1 : null,
    last_page: 1,
    per_page: 20,
    to: items.length || null,
    total: items.length,
    ...meta,
  },
});

/** A sign-in response's data (token + account). */
export const anAccessToken = (account, overrides = {}) => ({
  token: '1|token-value',
  expires_at: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
  account,
  ...overrides,
});

/** GET /me/journey (phase F): a second timer that Wale Bello follows up. */
export const aJourney = (overrides = {}) => ({
  journey_status: 'second_timer',
  visits: 2,
  visits_to_member: 5,
  first_visit_on: '2026-12-06',
  visit_due_on: '2026-12-20',
  visited: false,
  follow_up: {
    name: 'Wale Bello',
    first_name: 'Wale',
    phone: '+2348031112222',
    whatsapp: '+2348039998888',
    avatar_url: null,
  },
  ...overrides,
});

/** GET /me/next-service (phase F). */
export const aNextService = (overrides = {}) => ({
  service_id: '01JSERVICESUNDAY0000000000',
  name: 'Sunday service',
  mode: 'onsite',
  meeting_url: null,
  held_on: '2026-12-13',
  starts_at: '09:00',
  ends_at: '12:00',
  ...overrides,
});

/** One Glory Team birthday this month (GET /glory-team/birthdays, phase F). */
export const aTeamBirthday = (overrides = {}) => ({
  account_id: '01JACCOUNTKEMI000000000000',
  name: 'Kemi Ade',
  avatar_url: null,
  date: '2026-12-24',
  today: false,
  ...overrides,
});

/** GET /follow-up/overview (phase F): an empty church unless overridden. */
export const aFollowUpOverview = (overrides = {}) => ({
  pipeline: [
    'not_contacted',
    'contact_made',
    'invited_back',
    'second_timer',
    'third_timer',
    'fourth_timer',
  ].map((status) => ({
    status,
    count: 0,
  })),
  visits: { due: 0, overdue: 0 },
  waiting: 0,
  quiet: 0,
  away: 0,
  load: [],
  load_total: 0,
  ...overrides,
});

/** GET /email-health (phase F): a quiet week unless overridden. */
export const anEmailHealth = (overrides = {}) => ({
  since: '2026-12-03T12:00:00Z',
  people: { sent: 0, skipped: 0, failed: 0 },
  app_failed: 0,
  bounced: 0,
  spam: 0,
  failures: [],
  ...overrides,
});

/** GET /analytics (phase G): four weeks of a small church unless overridden. */
export const anAnalytics = (overrides = {}) => ({
  from: '2026-11-13',
  to: '2026-12-10',
  arrivals: [
    { week_to: '2026-11-19', first_timers: 0 },
    { week_to: '2026-11-26', first_timers: 1 },
    { week_to: '2026-12-03', first_timers: 2 },
    { week_to: '2026-12-10', first_timers: 1 },
  ],
  funnel: [
    { status: 'not_contacted', count: 4 },
    { status: 'contact_made', count: 3 },
    { status: 'invited_back', count: 2 },
    { status: 'second_timer', count: 2 },
    { status: 'third_timer', count: 1 },
    { status: 'fourth_timer', count: 1 },
    { status: 'fully_integrated', count: 1 },
  ],
  cohort: 4,
  integrated: 1,
  integration_rate: 0.25,
  first_contact: { contacted: 3, within_48h: 2, not_yet: 1, median_hours: 24 },
  visits: { due: 3, on_time: 1, late: 1, not_done: 1 },
  sources: [
    { source: 'form', count: 2 },
    { source: 'evangelism', count: 1 },
    { source: null, count: 1 },
  ],
  load: [{ user_id: '01JACCOUNTWALE000000000000', name: 'Wale Bello', people: 3 }],
  units: [{ unit_id: '01JUNITPRAYER0000000000000', name: 'Prayer', members: 12 }],
  ...overrides,
});

/** One of the website's forms as a row in the admins' list (phase I). */
export const aFormResponseRow = (overrides = {}) => ({
  id: '01JFORM0000000000000000001',
  kind: 'prayer',
  name: 'Ada Okafor',
  first_name: 'Ada',
  last_name: 'Okafor',
  phone: '+2348031234567',
  // A contact message's only (ADR 0066).
  email: null,
  subject: null,
  excerpt: 'Please pray for my exams.',
  wants_to_share: null,
  status: 'open',
  created_at: '2026-12-09T09:00:00Z',
  ...overrides,
});

/** One of the website's forms in full (phase I). */
export const aFormResponse = (overrides = {}) => ({
  ...aFormResponseRow(),
  message: 'Please pray for my exams.\n\nThey start on Monday.',
  handled_at: null,
  handled_by: null,
  ...overrides,
});

/** A page of the website's forms, with how many of each kind are open. */
export const aFormResponsePage = (rows, open = { question: 0, prayer: rows.length, testimony: 0, contact: 0 }) => ({
  data: rows,
  links: {},
  meta: { current_page: 1, last_page: 1, per_page: 25, total: rows.length, open },
});

/** How a newsletter's copies went; `returned` are among those sent (ADR 0069). */
export const aCopyCount = (overrides = {}) => ({
  total: 0,
  sent: 0,
  waiting: 0,
  failed: 0,
  skipped: 0,
  unsubscribed: 0,
  returned: 0,
  returned_dead: 0,
  returned_spam: 0,
  ...overrides,
});

/** A newsletter as the list has it (ADR 0067): sent to 3, 1 of whom left by its link. */
export const aNewsletterRow = (overrides = {}) => ({
  id: '01jnews00000000000000000001',
  subject: 'December news',
  status: 'sent',
  send_at: null,
  started_at: '2026-12-03T09:00:00Z',
  sent_at: '2026-12-03T09:05:00Z',
  created_at: '2026-12-02T09:00:00Z',
  updated_at: '2026-12-03T09:05:00Z',
  created_by: { id: '01JACCOUNT0000000000000000', name: 'Ada Obi' },
  audience: { groups: ['subscribers'], units: [] },
  problem: null,
  counts: aCopyCount({ total: 3, sent: 3, unsubscribed: 1 }),
  ...overrides,
});

/** The same in full, with its words. */
export const aNewsletter = (overrides = {}) => ({ ...aNewsletterRow(), body_html: '<p>Hello {first_name}, here is our news.</p>', ...overrides });

/** A newsletter still being written. */
export const aNewsletterDraft = (overrides = {}) =>
  aNewsletter({
    id: '01jnews00000000000000000002',
    subject: 'January news',
    status: 'draft',
    started_at: null,
    sent_at: null,
    counts: aCopyCount(),
    ...overrides,
  });

/** The newsletter at a glance: 120 subscribers, and a mailbox with 100 left today. */
export const aNewsletterOverview = ({ subscribers = {}, mailbox = {}, ...overrides } = {}) => ({
  subscribers: { subscribed: 120, pending: 4, unsubscribed: 6, bounced: 0, ...subscribers },
  growth: ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'].map((month) => ({
    month,
    joined: month === '2026-12' ? 120 : 0,
    left: month === '2026-12' ? 6 : 0,
  })),
  mailbox: { ready: true, address: 'newsletter@example.org', daily_limit: 100, left_today: 100, on_hold: false, reports: { set_up: false, read_at: null, problem: null }, ...mailbox },
  ...overrides,
});

/** Someone on the newsletter's list. */
export const aSubscriber = (overrides = {}) => ({
  id: '01jsubs00000000000000000001',
  first_name: 'Ada',
  email: 'ada@example.com',
  status: 'subscribed',
  source: 'website',
  confirmed_at: '2026-12-09T09:00:00Z',
  unsubscribed_at: null,
  bounced_at: null,
  created_at: '2026-12-09T08:55:00Z',
  ...overrides,
});

/** A row of the activity log (phase P), as the API words it. */
export const anAuditEntry = (overrides = {}) => ({
  id: '01JAUDIT000000000000000001',
  created_at: '2026-12-15T10:00:00Z',
  group: 'accounts',
  who: 'Root Admin',
  text: 'Made Ada Obi an admin (was a member)',
  ip: '203.0.113.9',
  ...overrides,
});

/** An event as a card (phase J): Carol Night, Sun 20 Dec 2026 18:00–21:00 in Lagos, open to anyone's registration. */
export const anEventCard = (overrides = {}) => ({
  id: '01JEVENT000000000000000001',
  slug: 'carol-night-ab12cd',
  title: 'Carol Night',
  starts_at: '2026-12-20T17:00:00Z',
  ends_at: '2026-12-20T20:00:00Z',
  time_zone: 'Africa/Lagos',
  timing: 'upcoming',
  venue: 'The church hall',
  has_service: false,
  excerpt: 'Songs and the Christmas story.',
  cover: null,
  featured: true,
  published: true,
  registration: { mode: 'anyone', state: 'open', opens_at: null, closes_at: '2026-12-20T17:00:00Z' },
  registered: false,
  ...overrides,
});

/** The verse of the day (phase M). */
export const aVerseOfTheDay = (overrides = {}) => ({
  reference: 'Psalm 118:24',
  text: 'This is the day which the LORD hath made; we will rejoice and be glad in it.',
  translation: 'KJV',
  date: '2026-12-12',
  ...overrides,
});

/** A verse in the admins' list (phase M). */
export const aVerse = (overrides = {}) => ({
  id: '01JVERSE000000000000000001',
  reference: 'Psalm 23:1',
  text: 'The LORD is my shepherd; I shall not want.',
  translation: 'KJV',
  builtin: true,
  active: true,
  ...overrides,
});

/** A sermon in a list (phase K): a Sunday service in its playlist, in the Sunday day group (phase S). */
export const aSermonCard = (overrides = {}) => ({
  video_id: 'graceUpon01',
  title: 'Grace upon grace',
  preached_at: '2026-12-06T09:00:00+00:00',
  day: 'sunday',
  duration_seconds: 3723,
  thumbnail: {
    src: 'https://i.ytimg.com/vi/graceUpon01/hqdefault.jpg',
    srcset: 'https://i.ytimg.com/vi/graceUpon01/mqdefault.jpg 320w, https://i.ytimg.com/vi/graceUpon01/hqdefault.jpg 480w',
    width: 480,
    height: 360,
  },
  group: { id: '01JSRMNGRPHSTS000000000001', title: 'Sunday services' },
  time_zone: 'Africa/Lagos',
  ...overrides,
});

/** A sermon's page (phase K). */
export const aSermon = (overrides = {}) => ({
  ...aSermonCard(),
  description: 'Grace for every season.\n\nA word from Sunday.',
  embeddable: true,
  watch_url: 'https://www.youtube.com/watch?v=graceUpon01',
  more: [],
  ...overrides,
});

/** One of the website's photos (ADR 0063), as visitors get it: a landscape one unless its size says otherwise. */
export const aPhoto = ({ id = '01jph0t00000000000000000001', ...overrides } = {}) => ({
  id,
  description: 'Three women laughing together',
  src: `https://res.cloudinary.com/demo/image/upload/c_limit,w_1200/v1/${id}`,
  srcset: [480, 800, 1200].map((width) => `https://res.cloudinary.com/demo/image/upload/c_limit,w_${width}/v1/${id} ${width}w`).join(', '),
  width: 1500,
  height: 1000,
  focus: { x: 50, y: 35 },
  ...overrides,
});

/** The shapes photos come in: landscape, portrait, landscape, square. */
const PHOTO_SIZES = [
  [1500, 1000],
  [900, 1200],
  [1600, 1100],
  [1000, 1000],
];

/** Several photos ("Gallery photo 1", …), their shapes mixed. */
export const somePhotos = (count, name = 'Gallery') =>
  Array.from({ length: count }, (_, index) => {
    const [width, height] = PHOTO_SIZES[index % PHOTO_SIZES.length];
    const number = index + 1;
    return aPhoto({
      id: `${name.toLowerCase()}-photo-${String(number).padStart(3, '0')}`,
      description: `${name} photo ${number}`,
      width,
      height,
    });
  });

/** The homepage's photos (ADR 0063): how many each section shows, and how many the gallery has in all. */
export const someWebsitePhotos = ({ hero = 12, about = 6, gallery = 12, total = gallery } = {}) => ({
  hero: somePhotos(hero, 'Hero'),
  about: somePhotos(about, 'About'),
  gallery: somePhotos(gallery, 'Gallery'),
  gallery_total: total,
});

/** A website photo as admins get it (ADR 0063). */
export const aManagedPhoto = ({
  section = 'gallery',
  hidden = false,
  album_id = null,
  uploaded_by = { id: 'user-ada', name: 'Ada Obi' },
  created_at = '2026-12-28T10:00:00Z',
  ...photo
} = {}) => ({
  ...aPhoto(photo),
  section,
  hidden,
  album_id,
  uploaded_by,
  created_at,
});

/** An event in full (phase J), with a choice question; `local` as admins get it. */
export const anEvent = (overrides = {}) => ({
  ...anEventCard(),
  description: 'Songs and the Christmas story.\n\nBring a friend.',
  video_url: 'https://youtube.com/watch?v=abc',
  audio_url: null,
  images: [],
  questions: [{ key: 'service', label: 'Which service?', type: 'choice', options: ['First', 'Second'], required: true }],
  registrations_count: 3,
  service: null,
  local: {
    starts_on: '2026-12-20',
    starts_time: '18:00',
    ends_on: '2026-12-20',
    ends_time: '21:00',
    registration_opens_on: null,
    registration_closes_on: null,
  },
  ...overrides,
});

/** An email sent to everyone registered for an event (OpenAPI EventEmail, phase P). */
export const anEventEmail = (overrides = {}) => ({
  id: '01JEVENTEMAIL0000000000001',
  subject: 'Come early',
  preview: 'Doors open at 5 PM.',
  recipients: 12,
  sender: { id: '01JACCOUNT0000000000000000', name: 'Tolu Bello' },
  created_at: '2026-12-10T09:00:00Z',
  sent_at: '2026-12-10T09:00:05Z',
  ...overrides,
});

/** A picture of an event (phase J). */
export const anEventImage = (overrides = {}) => ({
  id: '01JIMAGE000000000000000001',
  src: 'https://res.cloudinary.com/demo/image/upload/c_limit,w_1280/f_auto/q_auto/v1/event-images/a',
  srcset: 'https://res.cloudinary.com/demo/a 640w, https://res.cloudinary.com/demo/b 1280w',
  width: 1600,
  height: 900,
  ...overrides,
});

/** A service's attendance (phase O, OpenAPI Attendance): last Sunday's, open, recorded by an usher. */
export const anAttendance = (overrides = {}) => ({
  id: '01JATTENDANCE0000000000001',
  service: { id: '01JSERVICESUNDAY0000000000', name: 'Sunday service', mode: 'onsite' },
  held_on: '2026-12-06',
  men: 120,
  women: 180,
  children: 85,
  in_person: 385,
  online: 230,
  total: 615,
  note: null,
  final: false,
  finalised_at: null,
  finalised_by: null,
  recorded_by: { id: '01JUSERUSHER00000000000001', name: 'Kemi Usher' },
  updated_at: '2026-12-06T11:30:00+00:00',
  can: { update: true, finalise: false, reopen: false, delete: false },
  ...overrides,
});

/** The Friday online service's attendance (phase O): only how many joined online. */
export const anOnlineAttendance = (overrides = {}) =>
  anAttendance({
    id: '01JATTENDANCE0000000000002',
    service: { id: '01JSERVICEFRIDAY0000000000', name: 'Friday service', mode: 'online' },
    held_on: '2026-12-04',
    men: 0,
    women: 0,
    children: 0,
    in_person: 0,
    online: 142,
    total: 142,
    ...overrides,
  });

/** What the attendance form needs (phase O): the services, the unit that records it, what the viewer may do. */
export const anAttendanceSetup = (overrides = {}) => ({
  unit: { id: USHERING_UNIT.id, name: USHERING_UNIT.name },
  services: [{ id: '01JSERVICESUNDAY0000000000', name: 'Sunday service', kind: 'weekly', mode: 'onsite', weekday: 0, held_on: null }],
  can: { create: true, finalise: false, choose_unit: false },
  ...overrides,
});

/** Attendance statistics (phase O, OpenAPI AttendanceStats): four weeks of the Sunday service and the Friday online one. */
export const someAttendanceStats = (overrides = {}) => ({
  weeks: 4,
  from: '2026-11-15',
  to: '2026-12-12',
  summary: {
    services: 3,
    total: 1100,
    in_person: 720,
    online: 380,
    men: 230,
    women: 330,
    children: 160,
    average: 366.7,
    highest: { service: 'Sunday service', held_on: '2026-12-06', total: 615 },
    lowest: { service: 'Friday service', held_on: '2026-12-04', total: 142 },
    previous: { services: 2, average: 326 },
    change: 0.125,
  },
  trend: [
    { service_id: '01JSERVICESUNDAY0000000000', service: 'Sunday service', mode: 'onsite', held_on: '2026-11-29', men: 110, women: 150, children: 75, in_person: 335, online: 8, total: 343 },
    { service_id: '01JSERVICEFRIDAY0000000000', service: 'Friday service', mode: 'online', held_on: '2026-12-04', men: 0, women: 0, children: 0, in_person: 0, online: 142, total: 142 },
    { service_id: '01JSERVICESUNDAY0000000000', service: 'Sunday service', mode: 'onsite', held_on: '2026-12-06', men: 120, women: 180, children: 85, in_person: 385, online: 230, total: 615 },
  ],
  by_service: [
    { service_id: '01JSERVICESUNDAY0000000000', service: 'Sunday service', mode: 'onsite', times: 2, average: 479, online_average: 119, highest: 615, lowest: 343, latest: { held_on: '2026-12-06', total: 615 }, previous_average: 410, change: 0.168 },
    { service_id: '01JSERVICEFRIDAY0000000000', service: 'Friday service', mode: 'online', times: 1, average: 142, online_average: 142, highest: 142, lowest: 142, latest: { held_on: '2026-12-04', total: 142 }, previous_average: null, change: null },
  ],
  by_month: [
    { month: '2026-11', services: 1, men: 110, women: 150, children: 75, online: 8, total: 343, average: 343 },
    { month: '2026-12', services: 2, men: 120, women: 180, children: 85, online: 372, total: 757, average: 378.5 },
  ],
  ...overrides,
});

/** A stop reason as the API sends it (phase M): a church's own by default, with no rules but the leaders hearing. */
export const aStopReason = (overrides = {}) => ({
  id: '01JSTOPREASONCUSTOM0000001',
  key: 'custom_abcdefghijklmnopqrst',
  label: 'Serving elsewhere',
  description: 'They serve with another ministry.',
  builtin: false,
  active: true,
  position: 6,
  rules: { first_timers_only: false, back_around: false, declined: false, tells_leaders: true },
  can: { retire: true },
  ...overrides,
});

const BUILT_IN_REASONS = [
  ['just_visiting', 'Just visiting', 'A first timer visiting from elsewhere, not looking for a church.'],
  ['currently_travelling', 'Currently travelling', 'Away for a while; follow-up picks up again when they’re back.'],
  ['moved_away', 'Moved away', 'They live somewhere else now.'],
  ['joined_another_church', 'Joined another church', 'They worship with another church.'],
  ['declined_follow_up', 'Declined follow-up', 'They asked not to be followed up. Nobody contacts them until they agree again.'],
  ['not_reachable', 'Not reachable', 'Every way of reaching them has failed.'],
];

const STAGES = [
  ['not_contacted', 'Not contacted', 'Added, and nobody has reached them yet.'],
  ['contact_made', 'Contact made', 'Someone from the Glory Team has reached them.'],
  ['invited_back', 'Invited back', 'They were invited to come again.'],
  ['second_timer', 'Second timer', 'They came to a second service.'],
  ['third_timer', 'Third timer', 'They came to a third service.'],
  ['fourth_timer', 'Fourth timer', 'They came to a fourth service.'],
  ['fully_integrated', 'Fully integrated', 'They came a fifth time and became a member.'],
];

/**
 * The church's follow-up statuses (phase M), as a new church starts with
 * them: the journey's stages and the built-in stop reasons. `stages` and
 * `reasons` change or add to them, by key.
 * @param {{ stages?: Record<string, object>, reasons?: object[] }} [changes]
 */
export const someFollowUpStatuses = ({ stages = {}, reasons = [] } = {}) => {
  const builtIn = BUILT_IN_REASONS.map(([key, label, description], position) =>
    aStopReason({
      id: `01JSTOPREASON${String(position).padStart(13, '0')}`,
      key,
      label,
      description,
      builtin: true,
      position,
      rules: {
        first_timers_only: key === 'just_visiting',
        back_around: key === 'currently_travelling',
        declined: key === 'declined_follow_up',
        tells_leaders: !['just_visiting', 'currently_travelling'].includes(key),
      },
      can: { retire: key !== 'declined_follow_up' },
    }),
  );
  const changed = reasons.filter((reason) => builtIn.some((one) => one.key === reason.key));
  return {
    stages: STAGES.map(([key, label, description]) => ({
      key,
      label,
      description,
      colour: key === 'fully_integrated' ? 'success' : 'brand',
      ...stages[key],
    })),
    stop_reasons: [
      ...builtIn.map((one) => ({ ...one, ...changed.find((reason) => reason.key === one.key) })),
      ...reasons.filter((reason) => !changed.includes(reason)),
    ],
    colours: ['brand', 'success', 'warning', 'danger', 'neutral'],
  };
};

// Messaging between accounts (phase M). The viewer is Ada Obi (anAccount).
export const CONVERSATION_ID = '01JCONVERSATION00000000000';
const BOLA = { id: '01JACCOUNTBOLA000000000000', name: 'Bola Ade', avatar_url: null };

/** Someone the viewer may message (GET /people-to-message, OpenAPI MessageRecipient). */
export const aMessageRecipient = (overrides = {}) => ({ ...BOLA, ...overrides });

/** A message in a conversation (OpenAPI ConversationMessage): Bola's, by default. */
export const aConversationMessage = (overrides = {}) => ({
  id: '01JMESSAGE0000000000000001',
  body: 'Are you coming on Sunday?',
  author: { ...BOLA },
  mine: false,
  sent_at: '2026-12-07T08:00:00Z',
  edited_at: null,
  deleted: false,
  can: { change: false },
  ...overrides,
});

/** A message of the viewer's own, still theirs to change. */
export const aMessageOfMine = (overrides = {}) =>
  aConversationMessage({
    id: '01JMESSAGE0000000000000002',
    body: 'Yes, see you there',
    author: { id: '01JACCOUNT0000000000000000', name: 'Ada Obi', avatar_url: null },
    mine: true,
    sent_at: '2026-12-07T08:05:00Z',
    can: { change: true },
    ...overrides,
  });

/** A conversation as opened (GET /conversations/{id}): Ada and Bola, one message from Bola, read by both. */
export const aConversation = (overrides = {}) => ({
  id: CONVERSATION_ID,
  name: 'Bola Ade',
  title: null,
  is_group: false,
  muted: false,
  archived: false,
  participants: [
    { id: '01JACCOUNT0000000000000000', name: 'Ada Obi', avatar_url: null, me: true, last_read_at: '2026-12-07T08:00:00Z' },
    { ...BOLA, me: false, last_read_at: '2026-12-07T08:00:00Z' },
  ],
  can: { leave: false, send: true },
  messages: [aConversationMessage()],
  ...overrides,
});

/** GET /conversations/{id}'s whole response: the conversation and the cursor to older messages. */
export const aConversationPage = (overrides = {}, nextCursor = null) => ({
  data: aConversation(overrides),
  meta: { path: '', per_page: 30, next_cursor: nextCursor, prev_cursor: null },
});

/** A conversation in the inbox (OpenAPI ConversationListItem). */
export const aConversationListItem = (overrides = {}) => ({
  id: CONVERSATION_ID,
  name: 'Bola Ade',
  title: null,
  is_group: false,
  participants: [{ ...BOLA }],
  last_message: { preview: 'Are you coming on Sunday?', author_name: 'Bola Ade', mine: false, deleted: false, sent_at: '2026-12-07T08:00:00Z' },
  unread_count: 0,
  muted: false,
  archived: false,
  ...overrides,
});

/** A row of the Birthdays lists (OpenAPI Birthday, phase Q, ADR 0059): someone's birthday and the email they get. */
export const aBirthday = (overrides = {}) => ({
  person: { id: '01JPERSON00000000000000000', name: 'Ada Okafor', membership: 'member' },
  date: '2026-12-20',
  assigned_to: null,
  email: 'general',
  why: null,
  personal: null,
  next_personal: null,
  ...overrides,
});

/** The personal email on a row of the Birthdays lists (OpenAPI Birthday's personal), waiting by default. */
export const aPersonalEmail = (overrides = {}) => ({
  state: 'waiting',
  subject: 'Happy birthday, {first_name}!',
  written_by: { id: '01JACCOUNT0000000000000000', name: 'Tunde Adebayo' },
  updated_at: '2026-12-15T09:00:00Z',
  sent_at: null,
  ...overrides,
});

/** A personal birthday email with its words (OpenAPI BirthdayMessage, phase Q), waiting by default. */
export const aBirthdayMessage = (overrides = {}) => ({
  ...aPersonalEmail(),
  body_html: '<p>We thank God for you, {first_name}.</p>',
  for_year: 2026,
  ...overrides,
});
