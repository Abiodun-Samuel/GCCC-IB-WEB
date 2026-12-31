import { CircleCheck, CirclePause, Clock, Mail } from 'lucide-react';

// Account values shown on screen, defined once (the API sends the keys).

/** The gender choices the API accepts, as radio options. */
export const GENDERS = Object.freeze([
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
]);

/** How each account status shows: always words, with a badge tone. */
export const ACCOUNT_STATUS = Object.freeze({
  pending: { label: 'Waiting for approval', tone: 'warning', icon: Clock },
  invited: { label: 'Invited', tone: 'brand', icon: Mail },
  active: { label: 'Active', tone: 'success', icon: CircleCheck },
  deactivated: { label: 'Deactivated', tone: 'neutral', icon: CirclePause },
});
