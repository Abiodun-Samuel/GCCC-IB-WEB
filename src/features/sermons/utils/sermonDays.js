/**
 * The sermons' day groups (phase S, owner 2026-12-19: "grouping the sermons
 * into sunday, tuesdays and others"), in the order the API gives them: from
 * the day each sermon went out in the church's time zone, unless an admin
 * chose another.
 */
export const SERMON_DAYS = Object.freeze([
  Object.freeze({ value: 'sunday', label: 'Sunday services' }),
  Object.freeze({ value: 'tuesday', label: 'Tuesday services' }),
  Object.freeze({ value: 'other', label: 'Other days' }),
]);

/**
 * A day group's name, or '' for a value that isn't one.
 * @param {string | undefined} value
 */
export const dayLabel = (value) => SERMON_DAYS.find((day) => day.value === value)?.label ?? '';
