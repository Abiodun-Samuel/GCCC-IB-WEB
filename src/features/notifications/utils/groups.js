import { CircleUserRound, Inbox, MessagesSquare, NotebookText, Users } from 'lucide-react';
import { readsForms } from '@/app/session';

/** The kinds of notification, as the API groups them (phase Q), in the order the page lists them. */
const GROUPS = Object.freeze([
  { value: 'people', label: 'People', icon: Users, allow: (me) => me.access.glory_team },
  { value: 'messages', label: 'Messages', icon: MessagesSquare, allow: () => true },
  { value: 'forms', label: 'Website forms', icon: Inbox, allow: readsForms },
  { value: 'summaries', label: 'Summaries and reminders', icon: NotebookText, allow: (me) => me.access.glory_team },
  { value: 'account', label: 'Your account', icon: CircleUserRound, allow: () => true },
]);

/** Every kind at once, in the filter. */
export const ANY_GROUP = 'all';

/** Whether an address's `group` is a kind there is. */
export const isGroup = (value) => GROUPS.some((group) => group.value === value);

/**
 * The kinds this account can get, for the filter: someone outside the Glory
 * Team gets messages and news of their own account.
 * @param {object} me the /me payload
 */
export const groupOptions = (me) => [
  { value: ANY_GROUP, label: 'Every kind' },
  ...GROUPS.filter((group) => group.allow(me)).map(({ value, label }) => ({ value, label })),
];

/** A notification's icon, by its kind. */
export const groupIcon = (value) => (GROUPS.find((group) => group.value === value) ?? GROUPS.at(-1)).icon;
