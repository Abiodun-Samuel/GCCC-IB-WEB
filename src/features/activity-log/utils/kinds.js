/** The log's kinds, in the order the filter lists them: the API's groups (AuditEventGroup) in words. */
export const KINDS = Object.freeze([
  { value: 'sign_in', label: 'Signing in and passwords' },
  { value: 'accounts', label: 'Accounts and units' },
  { value: 'people', label: 'People' },
  { value: 'downloads', label: 'Downloads' },
  { value: 'attendance', label: 'Services and attendance' },
  { value: 'events', label: 'Events and forms' },
  { value: 'settings', label: 'Settings' },
]);

/** The filter's choices: every kind, then each. */
export const KIND_FILTER = Object.freeze([{ value: 'all', label: 'All kinds' }, ...KINDS]);

/** A kind in words; one this version doesn't know, as sent. */
export const kindLabel = (value) => KINDS.find((kind) => kind.value === value)?.label ?? value;
