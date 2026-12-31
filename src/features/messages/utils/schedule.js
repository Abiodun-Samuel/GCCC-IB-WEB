import { formatClock } from '@/lib/format/format';

const pad = (value) => String(value).padStart(2, '0');

/** The times a message can be scheduled for: every quarter hour, as `{ value: 'HH:MM', label }`. */
export const TIME_OPTIONS = Object.freeze(
  Array.from({ length: 96 }, (_, index) => {
    const hour = Math.floor(index / 4);
    const minute = (index % 4) * 15;
    const value = `${pad(hour)}:${pad(minute)}`;
    return { value, label: formatClock(value) };
  }),
);

/**
 * When to send, as the API takes it: the church's local date and time.
 * @param {string} date 'YYYY-MM-DD'
 * @param {string} time 'HH:MM'
 */
export const sendAt = (date, time) => `${date} ${time}`;
