import { firstNameOf } from '@/lib/format/format';

/**
 * A person as the message composer takes them (2C item 1): enough to show
 * them as a recipient and fill a preview, how they sign in included (phase
 * B). `has_email` comes from the list; a person's page has the address itself.
 * @param {{ id: string, name: string, first_name?: string | null, has_email?: boolean, email?: string | null, has_account?: boolean }} person
 * @returns {{ id: string, name: string, first_name: string, has_email: boolean, has_account: boolean }}
 */
export const toRecipient = (person) => ({
  id: person.id,
  name: person.name,
  first_name: firstNameOf(person),
  has_email: person.has_email ?? Boolean(person.email),
  has_account: Boolean(person.has_account),
});

/** Whether the viewer may email someone in the list (as the API's `can.email` says). */
export const mayEmail = (person) => person.can?.email === true;

/** Waiting for their welcome, "Not welcomed yet" (2E, ADR 0023): after a failed email too. */
export const welcomeWaiting = (person) => person.welcome_status === 'pending' || person.welcome_status === 'email_failed';

/** The welcome for how they came in (phase B, spec 17.1), as the API's TemplateKind::welcomeFor. */
const WELCOME_TEMPLATE_FOR = Object.freeze({
  form: 'first_timer_welcome',
  evangelism: 'evangelism_welcome',
  outreach: 'outreach_welcome',
  personal: 'personal_welcome',
});

/**
 * Someone ticked on First timers or Members: a recipient, and what the
 * viewer may do with them: email them, or send them their welcome (ADR 0061).
 */
export const toSelected = (person) => ({
  ...toRecipient(person),
  can_email: mayEmail(person),
  can_welcome: person.can?.welcome_email === true,
});

/** Opens the composer for a message with a purpose (phase B), starting from the template of kind `template` when given. */
const composeFor = (navigate, people, purpose, template) => {
  const query = new URLSearchParams({ purpose, ...(template ? { template } : {}) });
  navigate(`/dashboard/messages/new?${query}`, { state: { recipients: people.map(toRecipient) } });
};

/**
 * Opens the composer to send these people their welcome by email (phase B),
 * starting from their welcome when they all came in the same way.
 */
export const composeWelcome = (navigate, people) => {
  const templates = new Set(people.map((person) => WELCOME_TEMPLATE_FOR[person.source]));
  const [template] = templates;
  composeFor(navigate, people, 'welcome', templates.size === 1 ? template : undefined);
};

/** Opens the composer for a birthday message (phase B, spec 17.3), starting from the birthday greeting. */
export const composeBirthday = (navigate, people) => composeFor(navigate, people, 'birthday', 'birthday_greeting');

/** Opens the composer for these people. */
export const composeTo = (navigate, people) =>
  navigate('/dashboard/messages/new', { state: { recipients: people.map(toRecipient) } });
