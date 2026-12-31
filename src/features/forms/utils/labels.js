import { CircleCheck, CircleDot, Inbox, Mail } from 'lucide-react';
import { FORM_KINDS } from './formKinds';

/** Everything the website sends: the forms page's three, and the contact form's messages (ADR 0066). */
const KINDS = Object.freeze([...FORM_KINDS, { id: 'contact', label: 'Message', icon: Mail }]);
const kindFor = (id) => KINDS.find((kind) => kind.id === id);

/** "Prayer request", "Question", "Testimony", "Message". */
export const kindLabel = (id) => kindFor(id)?.label ?? id;

/** Its picture, on its own page. */
export const kindIcon = (id) => kindFor(id)?.icon ?? Inbox;

/** The list's tabs: each kind, in their order on the page. */
const KIND_TABS = Object.freeze([
  { id: 'prayer', label: 'Prayer requests' },
  { id: 'question', label: 'Questions' },
  { id: 'testimony', label: 'Testimonies' },
  { id: 'contact', label: 'Messages' },
]);

/**
 * The tabs of the kinds someone reads (phase Q): every form first, unless
 * there's only one kind to show.
 * @param {string[]} kinds
 * @returns {{ id: string, label: string }[]}
 */
export function formTabs(kinds) {
  const tabs = KIND_TABS.filter((tab) => kinds.includes(tab.id));
  return tabs.length > 1 ? [{ id: 'all', label: 'All' }, ...tabs] : tabs;
}

/** The kinds someone reads, as a sentence starts with them: "Prayer requests and testimonies". */
export function kindsInWords(kinds) {
  const words = new Intl.ListFormat('en-GB').format(KIND_TABS.filter((tab) => kinds.includes(tab.id)).map((tab) => tab.label.toLowerCase()));
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** A form's state: open until whoever reads it marks it done. */
export const FORM_STATUS = Object.freeze({
  open: { label: 'Open', tone: 'brand', icon: CircleDot },
  done: { label: 'Done', tone: 'success', icon: CircleCheck },
});

export const STATUS_FILTER = Object.freeze([
  { value: 'open', label: 'Open' },
  { value: 'done', label: 'Done' },
  { value: 'all', label: 'All' },
]);

export const SHARE_FILTER = Object.freeze([
  { value: 'any', label: 'Any' },
  { value: 'yes', label: 'Would share it' },
  { value: 'no', label: 'Would rather not' },
]);

/** "1 form", "3 forms". */
export const formsCount = (count) => (count === 1 ? '1 form' : `${count} forms`);
