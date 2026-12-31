// What the signed-in staff account may do (ADR 0022). The API works it out
// and sends it in /me's `access`; these only read it, so the menus, guards
// and pages agree with the API. They're for the screen only: the API checks too.

/** The top role: gives and takes the admin and super admin roles (phase A). @param {object} me the /me payload */
export const isSuperAdmin = (me) => me?.account?.role === 'super_admin';

/** Runs the church: an admin or a super admin (phase A). @param {object} me the /me payload */
export const runsChurch = (me) => isSuperAdmin(me) || me?.account?.role === 'admin';

/**
 * Looks after this account (edits it, changes its status, re-sends its
 * invitation): a super admin any account, an admin members only (phase A).
 * @param {object} me the /me payload
 * @param {{ role: string }} account
 */
export const managesAccount = (me, account) => runsChurch(me) && (isSuperAdmin(me) || account?.role === 'worker');

/** Every person in the church: admins, and the Follow-up unit's leaders and assistant leaders. */
export const seesAllPeople = (me) => me?.access?.sees_all_people === true;

/** Every first timer: admins and anyone in the Follow-up unit (phase Q). */
export const seesFirstTimers = (me) => me?.access?.sees_first_timers === true;

/** People at all: admins, anyone in the Follow-up unit, and anyone given someone to follow up (phase B). */
export const worksWithPeople = (me) => me?.access?.works_with_people === true;

/** Adds and uploads people: admins and the Follow-up unit (phase B). */
export const addsPeople = (me) => me?.access?.adds_people === true;

/** Records each service's attendance: admins and the unit that records it, the Ushering unit to begin with (phase O). */
export const recordsAttendance = (me) => me?.access?.records_attendance === true;

/** Attendance statistics: those who record attendance, and those who see all people (phase O). */
export const seesAttendanceStats = (me) => me?.access?.sees_attendance_stats === true;

/** Who can sign in, and how (a member's account, phase O): admins and those who see every person. */
export const seesAccounts = (me) => me?.access?.sees_accounts === true;

/** The website's forms: admins every kind, and whoever is chosen to hear of a kind, that kind (phase Q). */
export const readsForms = (me) => (me?.access?.form_kinds?.length ?? 0) > 0;

/** The Units pages: those who run the church, and anyone who leads or assists a unit. */
export const managesUnits = (me) => runsChurch(me) || (me?.access?.led_unit_ids?.length ?? 0) > 0;
