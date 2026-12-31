/** The homepage's newsletter section, for signing up. */
export const SIGN_UP_PATH = '/#newsletter';

/** The dashboard's Newsletter page, and the pages under it. */
export const NEWSLETTER_PATH = '/dashboard/newsletter';
export const NEW_NEWSLETTER_PATH = `${NEWSLETTER_PATH}/new`;
export const ADD_SUBSCRIBERS_PATH = `${NEWSLETTER_PATH}/subscribers/new`;
export const newsletterPath = (id) => `${NEWSLETTER_PATH}/${id}`;
/** One of its tabs. @param {'subscribers' | 'settings'} tab */
export const newsletterTab = (tab) => `${NEWSLETTER_PATH}?tab=${tab}`;

/** The way back from the pages under it. */
export const NEWSLETTER_BACK = Object.freeze({ to: NEWSLETTER_PATH, label: 'Newsletter' });
