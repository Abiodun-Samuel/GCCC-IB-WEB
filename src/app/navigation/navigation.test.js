import { describe, expect, test } from 'vitest';
import { aFollowUpLeader, aMe, anUsher, aSignedInPerson } from '@/test/fixtures';
import { navGroups, staffNav, staffQuickAdd } from './navigation';

const labels = (items) => items.map((item) => item.label);
const MEDIA = '01JUNITMEDIA00000000000000';
const aMediaLeader = () =>
  anUsher({
    account: { units: [{ id: MEDIA, name: 'Media', kind: null, position: 'leader' }] },
    access: { records_attendance: false, sees_attendance_stats: false, led_unit_ids: [MEDIA] },
  });

describe('staffNav (ADR 0022: by what the account may do, not its role)', () => {
  test('an admin gets every page, in the menu’s groups (phase O)', () => {
    expect(labels(staffNav(aMe('admin')))).toEqual([
      'Home',
      'Inbox',
      'Notifications',
      'First timers',
      'Members',
      'Birthdays',
      'Calls and visits',
      'Units',
      'Join requests',
      'Attendance',
      'Services',
      'Events',
      'Messages',
      'Newsletter',
      'Form responses',
      'Website photos',
      'Sermons',
      'Bible verses',
      'Analytics',
      'Reports',
      'Church details',
      'First-timer form',
      'Follow-up statuses',
      'Notification settings',
      'Email settings',
      'Newsletter settings',
      'My profile',
      'Visit the website',
    ]);
  });

  test('admins and super admins get Email settings, under Settings; a Follow-up leader doesn’t (phase S)', () => {
    const settings = (me) => labels(navGroups(staffNav(me)).find((group) => group.label === 'Settings')?.items ?? []);

    expect(settings(aMe('super_admin'))).toContain('Email settings');
    expect(staffNav(aMe('admin')).find((item) => item.label === 'Email settings').to).toBe('/dashboard/settings/email');
    expect(labels(staffNav(aFollowUpLeader()))).not.toContain('Email settings');
  });

  test('Newsletter settings is under Settings too, for those who run the church (owner, 2026-12-31)', () => {
    expect(staffNav(aMe('admin')).find((item) => item.label === 'Newsletter settings').to).toBe('/dashboard/settings/newsletter');
    expect(labels(staffNav(aFollowUpLeader()))).not.toContain('Newsletter settings');
  });

  test('only a super admin gets Background work, last under Settings (ADR 0057)', () => {
    const settings = (me) => labels(navGroups(staffNav(me)).find((group) => group.label === 'Settings')?.items ?? []);

    expect(settings(aMe('super_admin')).slice(-2)).toEqual(['Newsletter settings', 'Background work']);
    expect(staffNav(aMe('super_admin')).find((item) => item.label === 'Background work').to).toBe(
      '/dashboard/settings/background-work',
    );
    expect(settings(aMe('admin'))).not.toContain('Background work');
    expect(labels(staffNav(aFollowUpLeader()))).not.toContain('Background work');
  });

  test('only a super admin gets the Activity log, under Insights (phase P)', () => {
    const insights = (me) => labels(navGroups(staffNav(me)).find((group) => group.label === 'Insights').items);

    expect(insights(aMe('super_admin'))).toEqual(['Analytics', 'Reports', 'Activity log']);
    expect(insights(aMe('admin'))).toEqual(['Analytics', 'Reports']);
    expect(staffNav(aMe('super_admin')).find((item) => item.label === 'Activity log').to).toBe('/dashboard/activity-log');
  });

  test('a Follow-up leader gets First timers, Members, Calls and visits, Units, Messages and the insights, but not the admin’s pages', () => {
    expect(labels(staffNav(aFollowUpLeader()))).toEqual([
      'Home',
      'Inbox',
      'Notifications',
      'First timers',
      'Members',
      'Birthdays',
      'Calls and visits',
      'Units',
      'Attendance',
      'Events',
      'Messages',
      'Analytics',
      'Reports',
      'My profile',
      'Visit the website',
    ]);
  });

  test('a Follow-up member gets First timers, Members, Events and Messages; attendance is the Ushering unit’s (phase O)', () => {
    expect(labels(staffNav(aMe('worker')))).toEqual([
      'Home',
      'Inbox',
      'Notifications',
      'First timers',
      'Members',
      'Birthdays',
      'Events',
      'Messages',
      'My profile',
      'Visit the website',
    ]);
  });

  test('a Media leader gets Units but not First timers or Members', () => {
    expect(labels(staffNav(aMediaLeader()))).toEqual([
      'Home',
      'Inbox',
      'Notifications',
      'Units',
      'Events',
      'My profile',
      'Visit the website',
    ]);
  });

  test('an usher gets Attendance and Events (phase O)', () => {
    expect(labels(staffNav(anUsher()))).toEqual(['Home', 'Inbox', 'Notifications', 'Attendance', 'Events', 'My profile', 'Visit the website']);
    expect(staffNav(anUsher()).find((item) => item.label === 'Attendance').to).toBe('/dashboard/attendance');
  });

  test('a Follow-up leader’s Attendance is its statistics: they see them but record none (phase O)', () => {
    expect(staffNav(aFollowUpLeader()).find((item) => item.label === 'Attendance').to).toBe('/dashboard/attendance/statistics');
  });

  test('a first timer and a plain member see only Home, Inbox, Events, My profile and the website, and have nothing to add (phase B, M)', () => {
    for (const membership of ['first_timer', 'member']) {
      expect(labels(staffNav(aSignedInPerson(membership)))).toEqual(['Home', 'Inbox', 'Notifications', 'Events', 'My profile', 'Visit the website']);
      expect(staffQuickAdd(aSignedInPerson(membership))).toEqual([]);
    }
  });

  test('someone chosen for one of the website’s forms has Form responses in their menu (phase Q)', () => {
    const reader = aMe('worker', { access: { form_kinds: ['prayer'] } });
    expect(staffNav(reader).find((item) => item.label === 'Form responses')).toMatchObject({ to: '/dashboard/form-responses', group: 'Communication' });
    expect(labels(staffNav(aMe('worker')))).not.toContain('Form responses');
  });

  test('each item links to its page (phase O addresses)', () => {
    expect(staffNav(aMe('admin')).map((item) => item.to)).toEqual([
      '/dashboard',
      '/dashboard/inbox',
      '/dashboard/notifications',
      '/dashboard/first-timers',
      '/dashboard/members',
      '/dashboard/birthdays',
      '/dashboard/calls-and-visits',
      '/dashboard/units',
      '/dashboard/join-requests',
      '/dashboard/attendance',
      '/dashboard/services',
      '/dashboard/events',
      '/dashboard/messages',
      '/dashboard/newsletter',
      '/dashboard/form-responses',
      '/dashboard/website-photos',
      '/dashboard/sermons',
      '/dashboard/verses',
      '/dashboard/analytics',
      '/dashboard/reports',
      '/dashboard/settings/church',
      '/dashboard/settings/first-timer-form',
      '/dashboard/settings/follow-up-statuses',
      '/dashboard/settings/notifications',
      '/dashboard/settings/email',
      '/dashboard/settings/newsletter',
      '/dashboard/profile',
      '/',
    ]);
  });

  test('Home is current only on its own page, not on the dashboard’s pages under it (phase A)', () => {
    expect(staffNav(aMe('worker'))[0]).toEqual(expect.objectContaining({ to: '/dashboard', end: true }));
  });

  test('items carry only what the menu needs', () => {
    expect(staffNav(aMe('admin')).every((item) => !('allow' in item) && !('bottomBar' in item))).toBe(true);
  });
});

describe('navGroups (phase O: the menu in groups)', () => {
  const shape = (me) => navGroups(staffNav(me)).map((group) => [group.label, labels(group.items)]);

  test('an admin’s menu: Home, Inbox and Notifications, six named groups, then their profile and the website at the foot', () => {
    expect(shape(aMe('admin'))).toEqual([
      [null, ['Home', 'Inbox', 'Notifications']],
      ['People', ['First timers', 'Members', 'Birthdays', 'Calls and visits', 'Units', 'Join requests']],
      ['Services', ['Attendance', 'Services', 'Events']],
      ['Communication', ['Messages', 'Newsletter', 'Form responses']],
      ['Website', ['Website photos', 'Sermons', 'Bible verses']],
      ['Insights', ['Analytics', 'Reports']],
      ['Settings', ['Church details', 'First-timer form', 'Follow-up statuses', 'Notification settings', 'Email settings', 'Newsletter settings']],
      [null, ['My profile', 'Visit the website']],
    ]);
    expect(navGroups(staffNav(aMe('admin'))).map((group) => group.foot)).toEqual([
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      true,
    ]);
  });

  test('a group with nothing the account may open isn’t shown', () => {
    expect(shape(aMe('worker'))).toEqual([
      [null, ['Home', 'Inbox', 'Notifications']],
      ['People', ['First timers', 'Members', 'Birthdays']],
      ['Services', ['Events']],
      ['Communication', ['Messages']],
      [null, ['My profile', 'Visit the website']],
    ]);
  });
});

describe('the + New menu', () => {
  test('an admin adds first timers and members, invites members to sign in and copies the join link', () => {
    expect(labels(staffQuickAdd(aMe('admin')))).toEqual([
      'Add a first timer',
      'Upload first timers',
      'Add a member',
      'Invite to sign in',
      'Copy join link',
    ]);
    expect(staffQuickAdd(aMe('admin')).map((item) => item.to)).toEqual([
      '/dashboard/first-timers/new',
      '/dashboard/first-timers/upload',
      '/dashboard/members/new',
      '/dashboard/members?new=1',
      undefined,
    ]);
  });

  test('anyone in Follow-up adds people; join requests are the admin’s', () => {
    expect(labels(staffQuickAdd(aFollowUpLeader()))).toEqual([
      'Add a first timer',
      'Upload first timers',
    ]);
    expect(labels(staffQuickAdd(aMe('worker')))).toEqual([
      'Add a first timer',
      'Upload first timers',
    ]);
  });

  test('an usher has nothing to add', () => {
    expect(staffQuickAdd(anUsher())).toEqual([]);
    // Someone outside Follow-up who follows a person up adds nobody (phase B).
    expect(staffQuickAdd(anUsher({ access: { works_with_people: true } }))).toEqual([]);
  });

  test('a super admin adds what an admin adds (phase A: one app)', () => {
    expect(labels(staffQuickAdd(aMe('super_admin')))).toEqual(labels(staffQuickAdd(aMe('admin'))));
  });
});

describe('the super admin (phase A)', () => {
  test('gets every page an admin gets, in the same app, and the Activity log (phase P) and Background work (ADR 0057)', () => {
    const pages = labels(staffNav(aMe('super_admin')));

    expect(pages.filter((label) => !['Activity log', 'Background work'].includes(label))).toEqual(labels(staffNav(aMe('admin'))));
    expect(pages).toContain('Activity log');
    expect(pages).toContain('Background work');
  });
});

describe('phase A: FOL is gone', () => {
  test('no menu has an FOL item', () => {
    for (const me of [aMe('admin'), aFollowUpLeader(), aMe('worker')]) {
      expect(labels(staffNav(me))).not.toContain('FOL');
    }
  });
});
