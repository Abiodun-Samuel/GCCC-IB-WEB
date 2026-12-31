import { CircleCheck, CircleDot, Clock3, History, PencilLine } from 'lucide-react';

/** Where an event is in time, as a badge. */
export const TIMING = Object.freeze({
  upcoming: { label: 'Upcoming', tone: 'brand', icon: Clock3 },
  ongoing: { label: 'On now', tone: 'success', icon: CircleDot },
  past: { label: 'Past', tone: 'neutral', icon: History },
});

export const DRAFT = Object.freeze({ label: 'Draft', tone: 'warning', icon: PencilLine });
export const REGISTERED = Object.freeze({ label: 'Registered', tone: 'success', icon: CircleCheck });

/** The Events page's filter: what's on and coming up first. */
export const WHEN_FILTER = Object.freeze([
  { value: 'current', label: 'On now and coming up' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'ongoing', label: 'On now' },
  { value: 'past', label: 'Past' },
  { value: 'all', label: 'All' },
]);

/** Admins' filter: published events, drafts, or both. */
export const STATUS_FILTER = Object.freeze([
  { value: 'all', label: 'Published and drafts' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Drafts' },
]);

/** Who may register, as the editor offers it. */
export const REGISTRATION_MODES = Object.freeze([
  { value: 'off', label: 'No registration' },
  { value: 'anyone', label: 'Anyone' },
  { value: 'members', label: 'Members only' },
]);

/** What a question takes, as the editor offers it. */
export const QUESTION_TYPES = Object.freeze([
  { value: 'text', label: 'A short answer' },
  { value: 'long_text', label: 'A longer answer' },
  { value: 'yes_no', label: 'Yes or no' },
  { value: 'choice', label: 'One of some choices' },
]);
