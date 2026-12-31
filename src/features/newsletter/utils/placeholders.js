import { WITHOUT_SIGN_IN, previewValues } from '@/features/messages';

/** What a newsletter fills in for each person: the church sends it, so there's no sender's name to put in. */
export const NEWSLETTER_PLACEHOLDERS = Object.freeze(WITHOUT_SIGN_IN.filter(({ value }) => value !== '{sender_first_name}'));

/**
 * A preview's words, as its writer would get it. A template's
 * {sender_first_name} reads as the church, as it does when it's sent, and
 * {sign_in_details} as for someone who can sign in, as they can.
 * @param {{ church: object, account: object }} me the /me payload
 */
export const newsletterPreview = ({ church, account }) =>
  previewValues({
    church,
    sender: { name: church.name, first_name: church.name },
    recipient: { name: account.name, first_name: account.first_name, has_account: true },
  });
