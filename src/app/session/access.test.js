import { describe, expect, test } from 'vitest';
import { aFollowUpLeader, aMe, anUsher } from '@/test/fixtures';
import {
  isSuperAdmin,
  managesAccount,
  managesUnits,
  readsForms,
  recordsAttendance,
  runsChurch,
  seesAllPeople,
  seesAttendanceStats,
  seesAccounts,
  worksWithPeople,
} from './access';

const aMediaLeader = () => anUsher({ access: { led_unit_ids: ['01JUNITMEDIA00000000000000'] } });

describe('what an account may do, read from /me (ADR 0022)', () => {
  test.each([
    [
      'an admin',
      aMe('admin'),
      { runsChurch: true, seesAllPeople: true, worksWithPeople: true, seesAccounts: true, managesUnits: true },
    ],
    [
      'a Follow-up leader',
      aFollowUpLeader(),
      { runsChurch: false, seesAllPeople: true, worksWithPeople: true, seesAccounts: true, managesUnits: true },
    ],
    [
      'a Follow-up member',
      aMe('worker'),
      {
        runsChurch: false,
        seesAllPeople: false,
        worksWithPeople: true,
        seesAccounts: false,
        managesUnits: false,
      },
    ],
    [
      'a Media leader',
      aMediaLeader(),
      {
        runsChurch: false,
        seesAllPeople: false,
        worksWithPeople: false,
        seesAccounts: false,
        managesUnits: true,
      },
    ],
    [
      'an usher',
      anUsher(),
      {
        runsChurch: false,
        seesAllPeople: false,
        worksWithPeople: false,
        seesAccounts: false,
        managesUnits: false,
      },
    ],
  ])('%s', (_, me, expected) => {
    expect({
      runsChurch: runsChurch(me),
      seesAllPeople: seesAllPeople(me),
      worksWithPeople: worksWithPeople(me),
      seesAccounts: seesAccounts(me),
      managesUnits: managesUnits(me),
    }).toEqual(expected);
  });

  test('an account without access gets nothing, rather than an error', () => {
    const me = { account: { role: 'worker' } };
    expect([
      seesAllPeople(me),
      worksWithPeople(me),
      seesAccounts(me),
      managesUnits(me),
      runsChurch(me),
    ]).toEqual([false, false, false, false, false]);
  });
});

describe('attendance (phase O)', () => {
  test.each([
    ['an admin', aMe('admin'), [true, true]],
    ['an usher', anUsher(), [true, true]],
    ['a Follow-up leader', aFollowUpLeader(), [false, true]],
    ['a Follow-up member', aMe('worker'), [false, false]],
    ['an account without access', { account: { role: 'worker' } }, [false, false]],
  ])('%s: records it, sees its statistics', (_, me, expected) => {
    expect([recordsAttendance(me), seesAttendanceStats(me)]).toEqual(expected);
  });
});

describe('the website’s forms (phase Q)', () => {
  test.each([
    ['an admin', aMe('admin'), true],
    ['someone chosen for prayer requests', aMe('worker', { access: { form_kinds: ['prayer'] } }), true],
    ['a member chosen for none', aMe('worker'), false],
    ['an account without access', { account: { role: 'worker' } }, false],
  ])('%s', (_, me, expected) => {
    expect(readsForms(me)).toBe(expected);
  });
});

describe('who runs the church (phase A)', () => {
  test('a super admin and an admin run the church; a member does not', () => {
    expect(runsChurch(aMe('super_admin'))).toBe(true);
    expect(runsChurch(aMe('admin'))).toBe(true);
    expect(runsChurch(aMe('worker'))).toBe(false);
    expect(isSuperAdmin(aMe('super_admin'))).toBe(true);
    expect(isSuperAdmin(aMe('admin'))).toBe(false);
  });
});

describe('whose account they look after (final review)', () => {
  test('a super admin looks after every account; an admin, members only; a member, none', () => {
    const member = { role: 'worker' };
    const admin = { role: 'admin' };
    const superAdmin = { role: 'super_admin' };

    expect([member, admin, superAdmin].map((account) => managesAccount(aMe('super_admin'), account))).toEqual([true, true, true]);
    expect([member, admin, superAdmin].map((account) => managesAccount(aMe('admin'), account))).toEqual([true, false, false]);
    expect([member, admin, superAdmin].map((account) => managesAccount(aMe('worker'), account))).toEqual([false, false, false]);
  });
});
