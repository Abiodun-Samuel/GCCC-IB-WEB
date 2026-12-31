// How church roles and unit positions are named on screen. What each account
// may open comes from /me's `access` (access.js), not from its role (ADR 0022).

/** How each role is named on screen; the stored `worker` shows as Member. */
export const ROLE_LABELS = Object.freeze({
  super_admin: 'Super admin',
  admin: 'Admin',
  worker: 'Member',
});

/** How each place in a unit is named on screen. */
export const POSITION_LABELS = Object.freeze({
  leader: 'Leader',
  assistant: 'Assistant leader',
  member: 'Member',
});
