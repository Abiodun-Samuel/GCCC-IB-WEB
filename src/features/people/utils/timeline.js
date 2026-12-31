import { ACTIVITY_KIND_LABELS, OUTCOME_WORDS } from './activities';
import { formatDay, formatShortDateTime, formatShortDay } from '@/lib/format/format';
import { bookingKindWord, namesOf } from './bookings';
import { DEFAULT_STATUSES, statusWords } from './statuses';

/** How each person field reads in "Tunde updated phone and area." */
const FIELD_WORDS = Object.freeze({
  first_name: 'first name',
  last_name: 'last name',
  phone: 'phone',
  whatsapp: 'WhatsApp',
  email: 'email',
  gender: 'gender',
  birthday: 'birthday',
  address: 'street address',
  area: 'area',
  city: 'city',
  state: 'state',
  landmark: 'nearest landmark',
  reached_on: 'date reached',
  member_since: 'member since date',
  reached_place: 'where reached',
});

const LIST = new Intl.ListFormat('en-GB', { style: 'long', type: 'conjunction' });

/** @param {{ name?: string | null } | null | undefined} account */
const nameOf = (account) => account?.name || 'Someone';

/** How someone who added them said they came in, as the sentence shows it (phase A). */
const CHOSEN_SOURCES = ['evangelism', 'outreach', 'personal'];

/**
 * An "added" entry: through the first-timer form, by upload, by hand
 * ("Added by Tunde (evangelism).", or "Added by Tunde as a member.", phase B),
 * or brought over from the old website (phase Q item 5).
 */
function describeCreated(who, actor, details) {
  const assignee = details.assigned_to ? nameOf(details.assigned_to) : null;
  if (details.entered === 'old_site') {
    return assignee ? `Brought over from the old website and assigned to ${assignee}.` : 'Brought over from the old website.';
  }
  if (details.source === 'form') {
    return assignee
      ? `Came in through the first-timer form and was assigned to ${assignee}.`
      : 'Came in through the first-timer form; nobody could take them yet.';
  }
  let how = CHOSEN_SOURCES.includes(details.source) ? ` (${details.source})` : '';
  if (details.membership === 'member') how = ' as a member';
  if (details.entered === 'upload') {
    return assignee ? `Uploaded by ${who}${how} and assigned to ${assignee}.` : `Uploaded by ${who}${how}.`;
  }
  return assignee && details.assigned_to.id !== actor?.id
    ? `Added by ${who}${how} and assigned to ${assignee}.`
    : `Added by ${who}${how}.`;
}

/** "Welcome email sent.", or "Welcomed by WhatsApp by Wale Bello." (2E, ADR 0023). */
function describeWelcome(channel, who) {
  const by = who ? ` by ${who}` : '';
  if (channel === 'whatsapp') return `Welcomed by WhatsApp${by}.`;
  return `Welcome email sent${by}.`;
}

/**
 * "Kemi Ade booked a call for Thu 10 Dec, 11:30 with Wale Bello." The "with"
 * is left out when the booker is the only one doing it (as the API writes it).
 */
function describeBooked(who, actor, details, timeZone) {
  const users = details.users ?? [];
  const alone = users.length === 0 || (users.length === 1 && users[0].id === actor?.id);
  const whom = alone ? '' : ` with ${namesOf(users)}`;
  return `${who} booked a ${bookingKindWord(details.kind)} for ${formatShortDateTime(details.due_at, timeZone)}${whom}.`;
}

/** A new church's words, for an entry read without the church's own. */
const NEW_CHURCH_WORDS = statusWords(DEFAULT_STATUSES);

/**
 * One timeline entry as a sentence, from its kind and details (the API
 * stores IDs and codes only; it sends the names alongside). Bookings' times
 * read in the church's time zone.
 * @param {{ kind: string, actor: { id?: string, name: string } | null, details: Record<string, any> }} entry
 * @param {string} [timeZone] the church's IANA time zone
 * @param {ReturnType<typeof statusWords>} [words] the church's words for its statuses (phase M)
 * @returns {string}
 */
export function describeEntry({ kind, actor, details }, timeZone = 'UTC', words = NEW_CHURCH_WORDS) {
  const who = nameOf(actor);

  switch (kind) {
    case 'created':
      return describeCreated(who, actor, details);
    case 'assigned':
      if (details.reason === 'account_deactivated') {
        return `Handed from ${nameOf(details.from)} to ${nameOf(details.to)} when ${nameOf(details.from)}’s account was deactivated.`;
      }
      return details.from
        ? `Reassigned from ${nameOf(details.from)} to ${nameOf(details.to)} by ${who}.`
        : `Assigned to ${nameOf(details.to)} by ${who}.`;
    case 'visited_again':
      return `Visited again on ${formatDay(details.visited_on)}.`;
    case 'details_updated': {
      const fields = LIST.format((details.fields ?? []).map((field) => FIELD_WORDS[field] ?? field));
      return details.old_site ? `Filled in from the old website: ${fields}.` : `${who} updated ${fields}.`;
    }
    case 'stopped': {
      // Phase C: "Tunde Ade marked them “Currently travelling”, back around 10 Jan 2027."
      const back = details.back_around_on ? `, back around ${formatDay(details.back_around_on)}` : '';
      const marked = details.old_site
        ? `Marked “${words.stop(details.status)}” on the old website`
        : `${who} marked them “${words.stop(details.status)}”`;
      return `${marked}${back}.`;
    }
    case 'visited': {
      // Phase D: "Came to Sunday service on 6 Dec 2026: now a Second timer."
      const place = `Came to ${details.service ?? 'a service'} on ${formatDay(details.held_on)}`;
      if (details.first) return `${place}: their first visit.`;
      return details.journey_status ? `${place}: now a ${words.journey(details.journey_status)}.` : `${place}.`;
    }
    case 'integrated':
      return details.at_fifth_visit ? 'Became a member at their fifth visit.' : `${who} made them a member.`;
    case 'follow_up_ended':
      return 'Their follow-up ended, 8 weeks after they became a member.';
    case 'feedback':
      // Brought over from the old website (phase Q item 5), by someone with an account here or not.
      if (details.old_site) return actor ? `Feedback from ${who}, on the old website.` : 'From the old website.';
      return `Feedback from ${who}.`;
    case 'email_sent':
      return details.automatic ? 'Email sent automatically.' : `Email sent by ${who}.`;
    case 'emails_stopped':
      return 'Asked for no more emails.';
    case 'emails_resumed':
      return 'Asked to get the church’s emails again.';
    case 'welcome_sent':
      return describeWelcome(details.channel, actor ? who : null);
    case 'welcome_failed':
      return 'The welcome email couldn’t be sent.';
    case 'birthday_greeting_sent':
      if (details.automatic) return 'Birthday email sent automatically.';
      return `Birthday message sent${details.channel === 'whatsapp' ? ' by WhatsApp' : ''} by ${who}.`;
    case 'message_sent':
      // Round C2: a message sent by hand from the member's phone.
      return `WhatsApp message sent by ${who}.`;
    case 'contact': {
      // Round 3A: "Call by Wale Bello: reached.", "Met at church by Wale Bello."
      // Phase C: "…: reached, and invited them back."
      const how = `${ACTIVITY_KIND_LABELS[details.kind] ?? 'Contact'} by ${who}`;
      const said =
        details.kind === 'met_at_church' || !OUTCOME_WORDS[details.outcome]
          ? how
          : `${how}: ${OUTCOME_WORDS[details.outcome]}`;
      return details.invited_back === true ? `${said}, and invited them back.` : `${said}.`;
    }
    case 'booked':
      return describeBooked(who, actor, details, timeZone);
    case 'booking_moved':
      return `${who} moved the ${bookingKindWord(details.kind)} to ${formatShortDateTime(details.due_at, timeZone)}.`;
    case 'booking_cancelled':
      return `${who} cancelled the ${bookingKindWord(details.kind)} booked for ${formatShortDay(details.due_at, timeZone)}.`;
    // A leader's reminder to whoever follows them up (owner, 2026-12-21); the note is theirs.
    case 'reminder_sent':
      return `${who} reminded ${nameOf(details.to)} to follow them up.`;
    // Phase R: the church's photo of them, taken with their agreement.
    case 'photo_added':
      return `${who} added a photo. They agreed to it.`;
    case 'photo_changed':
      return `${who} changed the photo. They agreed to it.`;
    case 'photo_removed':
      return `${who} removed the photo.`;
    case 'resumed':
      // Becoming a member ends "Just visiting" (phase C minors).
      if (details.by_integration) {
        return `Their follow-up resumed when they became a member (they were ${details.status ? words.stop(details.status) : 'stopped'}).`;
      }
      return details.consent_again
        ? `${who} resumed their follow-up, and they agreed to be contacted again.`
        : `${who} resumed their follow-up.`;
    default:
      return `${who} updated this person.`;
  }
}
