import {
  AtSign,
  Bell,
  BellRing,
  BookOpen,
  Cake,
  CalendarClock,
  CalendarDays,
  ChartNoAxesColumn,
  ClipboardCheck,
  Church,
  FileSpreadsheet,
  CircleUser,
  FileUp,
  Globe,
  HeartHandshake,
  Images,
  Inbox,
  KeyRound,
  MonitorPlay,
  Newspaper,
  LayoutDashboard,
  Mail,
  Mailbox,
  MessagesSquare,
  PhoneCall,
  QrCode,
  Link2,
  ScrollText,
  ServerCog,
  Tags,
  UserPlus,
  UserRoundCheck,
  UserRoundPlus,
  Users,
  UsersRound,
} from 'lucide-react';
import {
  addsPeople,
  isSuperAdmin,
  managesUnits,
  readsForms,
  runsChurch,
  seesAllPeople,
  recordsAttendance,
  seesAttendanceStats,
  worksWithPeople,
} from '@/app/session';

/**
 * @typedef {object} NavItem
 * @property {string} to
 * @property {string} label
 * @property {import('react').ComponentType<{ className?: string }>} icon
 * @property {boolean} [end] Current only on exactly this path, not on the pages under it.
 * @property {string} [group] the menu group it sits under (phase O); none for Home, Inbox and Notifications
 * @property {boolean} [foot] at the menu's foot, under the groups (phase O)
 * @property {{ text: string, label: string }} [badge] a count beside it ("3"), and the words read for it ("3 unread")
 */

const everyone = () => true;

const PEOPLE = 'People';
const SERVICES = 'Services';
const COMMUNICATION = 'Communication';
const WEBSITE = 'Website';
const INSIGHTS = 'Insights';
const SETTINGS = 'Settings';

// The menu in its groups (phase O, owner: "group, organize the sidebar menu in a logical fluid manner").
// Each page's `allow` reads what /me says the account may do (ADR 0022), as its route guard does.
const STAFF_ITEMS = [
  // The dashboard's other pages sit under Home's path, so Home is current on its own page only.
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard, allow: everyone, end: true },
  // Messages between accounts (phase M): everyone signed in.
  { to: '/dashboard/inbox', label: 'Inbox', icon: MessagesSquare, allow: everyone },
  // Everything the bell holds (phase Q): everyone signed in. Who gets what is under Settings.
  { to: '/dashboard/notifications', label: 'Notifications', icon: Bell, allow: everyone },

  // First timers and Members (phase O): one list each.
  { to: '/dashboard/first-timers', label: 'First timers', icon: HeartHandshake, allow: worksWithPeople, group: PEOPLE },
  { to: '/dashboard/members', label: 'Members', icon: Users, allow: worksWithPeople, group: PEOPLE },
  // The month's birthdays and the email each gets (phase Q): whoever may email people.
  { to: '/dashboard/birthdays', label: 'Birthdays', icon: Cake, allow: worksWithPeople, group: PEOPLE },
  // The church's booked calls and visits (round 3A): those who see everyone.
  { to: '/dashboard/calls-and-visits', label: 'Calls and visits', icon: PhoneCall, allow: seesAllPeople, group: PEOPLE },
  { to: '/dashboard/units', label: 'Units', icon: UsersRound, allow: managesUnits, group: PEOPLE },
  { to: '/dashboard/join-requests', label: 'Join requests', icon: UserPlus, allow: runsChurch, group: PEOPLE },

  // Attendance (phase O): its page for those who record it; its statistics for those who only see them.
  { to: '/dashboard/attendance', label: 'Attendance', icon: ClipboardCheck, allow: recordsAttendance, group: SERVICES },
  {
    to: '/dashboard/attendance/statistics',
    label: 'Attendance',
    icon: ClipboardCheck,
    allow: (me) => !recordsAttendance(me) && seesAttendanceStats(me),
    group: SERVICES,
  },
  { to: '/dashboard/services', label: 'Services', icon: CalendarClock, allow: runsChurch, group: SERVICES },
  // Events (phase J): everyone.
  { to: '/dashboard/events', label: 'Events', icon: CalendarDays, allow: everyone, group: SERVICES },

  { to: '/dashboard/messages', label: 'Messages', icon: Mail, allow: worksWithPeople, group: COMMUNICATION },
  // Newsletters to whoever signed up for them (ADR 0067): admins and super admins.
  { to: '/dashboard/newsletter', label: 'Newsletter', icon: Newspaper, allow: runsChurch, group: COMMUNICATION },
  // What people send from the website's forms (phase I): admins, and whoever is chosen to hear of a kind (phase Q).
  { to: '/dashboard/form-responses', label: 'Form responses', icon: Inbox, allow: readsForms, group: COMMUNICATION },

  // The website's photos (ADR 0063), its sermons from YouTube (phase K) and the verse of the day (phase M): admins and super admins.
  { to: '/dashboard/website-photos', label: 'Website photos', icon: Images, allow: runsChurch, group: WEBSITE },
  { to: '/dashboard/sermons', label: 'Sermons', icon: MonitorPlay, allow: runsChurch, group: WEBSITE },
  { to: '/dashboard/verses', label: 'Bible verses', icon: BookOpen, allow: runsChurch, group: WEBSITE },

  // The charts and the reports (phase G): those who see all people.
  { to: '/dashboard/analytics', label: 'Analytics', icon: ChartNoAxesColumn, allow: seesAllPeople, group: INSIGHTS },
  { to: '/dashboard/reports', label: 'Reports', icon: FileSpreadsheet, allow: seesAllPeople, group: INSIGHTS },
  // Who did what and when (phase P): super admins only.
  { to: '/dashboard/activity-log', label: 'Activity log', icon: ScrollText, allow: isSuperAdmin, group: INSIGHTS },

  { to: '/dashboard/settings/church', label: 'Church details', icon: Church, allow: runsChurch, group: SETTINGS },
  { to: '/dashboard/settings/first-timer-form', label: 'First-timer form', icon: QrCode, allow: runsChurch, group: SETTINGS },
  // The church's words for the journey's stages and the stop reasons (phase M).
  { to: '/dashboard/settings/follow-up-statuses', label: 'Follow-up statuses', icon: Tags, allow: runsChurch, group: SETTINGS },
  { to: '/dashboard/settings/notifications', label: 'Notification settings', icon: BellRing, allow: runsChurch, group: SETTINGS },
  // Batches, opens and clicks, and a test email (phase S, ADR 0055).
  { to: '/dashboard/settings/email', label: 'Email settings', icon: AtSign, allow: runsChurch, group: SETTINGS },
  // The newsletter's mailbox (ADR 0067), beside the other settings too (ADR 0069).
  { to: '/dashboard/settings/newsletter', label: 'Newsletter settings', icon: Mailbox, allow: runsChurch, group: SETTINGS },
  // The scheduled tasks, the queue and its failures (ADR 0057): super admins only.
  { to: '/dashboard/settings/background-work', label: 'Background work', icon: ServerCog, allow: isSuperAdmin, group: SETTINGS },

  { to: '/dashboard/profile', label: 'My profile', icon: CircleUser, allow: everyone, foot: true },
  // The church's website, the homepage (phase O, owner: "include link to landing page in the dashboard").
  { to: '/', label: 'Visit the website', icon: Globe, allow: everyone, end: true, foot: true },
];

const toNavItem = ({ allow: _allow, ...item }) => item;

/**
 * The pages a staff account can open, in menu order.
 * @param {object} me the /me payload
 * @returns {NavItem[]}
 */
export const staffNav = (me) => STAFF_ITEMS.filter((item) => item.allow(me)).map(toNavItem);

/**
 * The menu in its groups (phase O), in order: Home, Inbox and Notifications (no label),
 * each named group with something in it, then the foot (no label).
 * @param {NavItem[]} nav
 * @returns {{ label: string | null, foot: boolean, items: NavItem[] }[]}
 */
export function navGroups(nav) {
  const groups = [];
  for (const item of nav) {
    const label = item.foot ? null : (item.group ?? null);
    const foot = item.foot === true;
    const last = groups.at(-1);
    if (last && last.label === label && last.foot === foot) last.items.push(item);
    else groups.push({ label, foot, items: [item] });
  }
  return groups;
}

/**
 * @typedef {object} QuickAddItem
 * @property {string} id
 * @property {string} label
 * @property {import('react').ComponentType<{ className?: string }>} icon
 * @property {string} [to] where it goes; `?new=1` opens that page's add dialog
 * @property {'copy-join-link'} [action] done in place instead of going anywhere
 */

const COPY_JOIN_LINK = {
  id: 'copy-join-link',
  label: 'Copy join link',
  icon: Link2,
  action: 'copy-join-link',
};
const ADD_FIRST_TIMER = {
  id: 'add-first-timer',
  label: 'Add a first timer',
  icon: UserRoundCheck,
  to: '/dashboard/first-timers/new',
};
const UPLOAD_PEOPLE = {
  id: 'upload-people',
  label: 'Upload first timers',
  icon: FileUp,
  to: '/dashboard/first-timers/upload',
};
const ADD_PEOPLE = [ADD_FIRST_TIMER, UPLOAD_PEOPLE];
const ADD_MEMBER = {
  id: 'add-member',
  label: 'Add a member',
  icon: UserRoundPlus,
  to: '/dashboard/members/new',
};
/** Members' invitation to sign in (phase O): `?new=1` opens it. */
const INVITE_MEMBER = {
  id: 'invite-member',
  label: 'Invite to sign in',
  icon: KeyRound,
  to: '/dashboard/members?new=1',
};

/**
 * The header's + New menu for a staff account (spec 7.3): people for those
 * who add them (phase B); members and the join link for those who run the church. Empty for others.
 * @param {object} me the /me payload
 * @returns {QuickAddItem[]}
 */
export const staffQuickAdd = (me) => [
  ...(addsPeople(me) ? ADD_PEOPLE : []),
  ...(runsChurch(me) ? [ADD_MEMBER, INVITE_MEMBER, COPY_JOIN_LINK] : []),
];
