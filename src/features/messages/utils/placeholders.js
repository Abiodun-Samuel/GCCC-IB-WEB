import { firstNameOf } from '@/lib/format/format';
import { SOCIAL_NETWORKS } from '@/lib/format/social';

// The placeholders a message may use, filled in for each person when it's
// sent. The server does the real filling (MessagePlaceholders, AppTemplate);
// these fill a preview the same way: every use, unknown braces left alone,
// values escaped in HTML and not in the plain-text subject, which never
// holds the links or the sign-in details.

/** The Insert menu's choices, and the template page's help (phase B; a first timer's welcome leaves out the sign-in details, see placeholdersFor). */
export const PLACEHOLDERS = Object.freeze([
  { value: '{first_name}', label: 'Their first name' },
  { value: '{church_name}', label: 'The church’s name' },
  { value: '{sender_first_name}', label: 'Your first name' },
  { value: '{social_links}', label: 'The church’s website and social links, one per line', bodyOnly: true },
  { value: '{sign_in_details}', label: 'How they sign in, when they can', bodyOnly: true },
]);

/** The ones a subject can use: the links and the sign-in details go in the message only. */
export const SUBJECT_PLACEHOLDERS = Object.freeze(PLACEHOLDERS.filter((placeholder) => !placeholder.bodyOnly));

/** The welcomes a first timer gets, which never carry sign-in details (owner, 2026-12-13: "remove login info from first timer welcome email"). */
const FIRST_TIMER_WELCOMES = new Set(['first_timer_welcome', 'evangelism_welcome', 'outreach_welcome', 'personal_welcome']);
/** The same without the sign-in details: for people who may have no sign-in, such as visitors registered for an event (phase P). */
export const WITHOUT_SIGN_IN = Object.freeze(PLACEHOLDERS.filter((placeholder) => placeholder.value !== '{sign_in_details}'));

/**
 * The placeholders a template of this kind offers: a first timer's welcome
 * leaves out how they sign in (the server never fills it in there, phase O);
 * the member welcome and the church's own templates offer all five.
 * @param {string | null | undefined} kind the template's kind, null for the church's own
 */
export const placeholdersFor = (kind) => (FIRST_TIMER_WELCOMES.has(kind) ? WITHOUT_SIGN_IN : PLACEHOLDERS);

/**
 * What a subject's field says under it, for the words on offer.
 * @param {readonly { value: string, bodyOnly?: boolean }[]} placeholders
 */
export const subjectHint = (placeholders) =>
  `You can use ${placeholders
    .filter((placeholder) => !placeholder.bodyOnly)
    .map((placeholder) => placeholder.value)
    .join(', ')}.`;

export const SUBJECT_HINT = subjectHint(PLACEHOLDERS);

/** Whether a template is one of the app's own (it has a kind): never deleted, reset to its default. */
export const isAppTemplate = (template) => Boolean(template?.kind);

/**
 * How the app uses one of its own templates, as the templates list badges
 * it: emailed by itself while its automation says so (the form's welcome,
 * the member welcome, the birthday greeting; round C2), otherwise sent by
 * hand. Null for the church's own templates.
 * @param {{ kind: string | null, sent_by_itself?: boolean }} template
 */
export const templateUse = (template) => {
  if (!template.kind) return null;
  return template.sent_by_itself ? 'Sent by itself' : 'You send it';
};

const PATTERN = /\{(first_name|church_name|sender_first_name|social_links|sign_in_details)\}/g;
/** The values the app builds as HTML itself, escaping what's in them: put in as they are. */
const BUILT = new Set(['social_links', 'sign_in_details']);

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
const escapeHtml = (value) => value.replace(/[&<>"']/g, (character) => ESCAPES[character]);

/**
 * With no links, the clause that introduces them ("Connect with us on:")
 * goes with the placeholder, back to the end of the sentence before it, and
 * a paragraph left empty goes too: AppTemplate::withoutLinks on the server.
 */
const withoutLinks = (html) =>
  html
    .replace(/(<p>|<br\s*\/?>|[.!?,](?=\s))([^<.!?,]*:\s*)(?:<br\s*\/?>\s*)?\{social_links\}/gu, (_, start) =>
      start.startsWith('<br') ? '' : start,
    )
    .replaceAll('{social_links}', '')
    .replace(/(?:<br\s*\/?>\s*)+<\/p>/g, '</p>')
    .replace(/<p>\s*<\/p>/g, '');

/**
 * A subject with its placeholders filled; the links and the sign-in details are left out.
 * @param {string} text
 * @param {Record<string, string>} values
 */
export const fillText = (text, values) => text.replace(PATTERN, (_, name) => (BUILT.has(name) ? '' : (values[name] ?? '')));

/**
 * A message's HTML with its placeholders filled, each value escaped, the
 * links' line gone when there are none, and the sign-in paragraph gone for
 * someone who can't sign in.
 * @param {string} html
 * @param {Record<string, string>} values
 */
export const fillHtml = (html, values) => {
  let filled = values.social_links ? html : withoutLinks(html);
  if (!values.sign_in_details) filled = filled.replaceAll('<p>{sign_in_details}</p>', '');
  return filled.replace(PATTERN, (_, name) => (BUILT.has(name) ? (values[name] ?? '') : escapeHtml(values[name] ?? '')));
};

/**
 * The church's website and social links, "Instagram: <a href>…</a>", one
 * per line, in the server's order (ChurchLinks): the website, then each network.
 * @param {Record<string, string | null>} church
 */
export const socialLinksHtml = (church) =>
  [['Website', church.website], ...SOCIAL_NETWORKS.map((network) => [network.label, church[network.field]])]
    .filter(([, url]) => Boolean(url))
    .map(([label, url]) => `${escapeHtml(label)}: <a href="${escapeHtml(url)}">${escapeHtml(url)}</a>`)
    .join('<br>');

/** How someone signs in, as the welcome tells a new first timer (MessagePlaceholders::signInDetails, without their email). */
const signInSample = (origin) => {
  const url = escapeHtml(`${origin}/sign-in`);
  return `You can sign in at <a href="${url}">${url}</a> with your email, and your phone number as your password. You’ll choose your own password the first time.`;
};

/**
 * What the preview fills in for the first person, as the server will: their
 * first name, yours, the church's name and links, and, when they can sign
 * in, how. With nobody named (phase Q), their first name stays as typed.
 * @param {{ church: Record<string, string | null>, sender: { name: string, first_name?: string | null }, recipient?: { name: string, first_name?: string | null, has_account?: boolean } }} people
 */
export const previewValues = ({ church, sender, recipient }) => ({
  first_name: recipient ? firstNameOf(recipient) : '{first_name}',
  church_name: church.name,
  sender_first_name: firstNameOf(sender),
  social_links: socialLinksHtml(church),
  sign_in_details: recipient?.has_account ? signInSample(window.location.origin) : '',
});

/**
 * What the preview of an email to a group fills in (ADR 0055): as with
 * nobody named, except how to sign in reads as it does for someone still
 * on their phone number, since each person gets their own.
 * @param {{ church: Record<string, string | null>, sender: { name: string, first_name?: string | null } }} people
 */
export const groupPreviewValues = ({ church, sender }) => ({
  ...previewValues({ church, sender }),
  sign_in_details: signInSample(window.location.origin),
});

/**
 * Under a preview whose words say how to sign in: some of the people it
 * goes to may have no sign-in, and get it without that paragraph (ADR 0055).
 * Nothing for words that don't, or when everyone can sign in.
 * @param {string} html
 * @param {boolean} [everyoneCan]
 */
export const signInNote = (html, everyoneCan = false) =>
  !everyoneCan && html.includes('{sign_in_details}') ? 'People with no sign-in get it without the sign-in paragraph.' : null;

/**
 * Whether a message has any words: an empty editor still holds `<p></p>`.
 * DOMParser reads the HTML without running anything in it.
 * @param {string} html
 */
export const hasWords = (html) =>
  (new DOMParser().parseFromString(html, 'text/html').body.textContent ?? '').replace(/\s/g, '') !== '';

/**
 * Whether a message holds a picture (phase B), read the same safe way.
 * @param {string} html
 */
export const hasPicture = (html) => new DOMParser().parseFromString(html, 'text/html').querySelector('img[src]') !== null;
