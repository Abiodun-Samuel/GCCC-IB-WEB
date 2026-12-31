/**
 * The social networks a church can link to, and the sites each link must be
 * on. Mirrors the API's App\Enums\SocialNetwork, which is the authority; this
 * copy gives quick feedback in forms.
 */
export const SOCIAL_NETWORKS = Object.freeze([
  {
    field: 'facebook_url',
    label: 'Facebook',
    hosts: ['facebook.com', 'www.facebook.com', 'web.facebook.com', 'm.facebook.com', 'fb.com'],
  },
  { field: 'instagram_url', label: 'Instagram', hosts: ['instagram.com', 'www.instagram.com'] },
  { field: 'youtube_url', label: 'YouTube', hosts: ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'] },
  { field: 'x_url', label: 'X', hosts: ['x.com', 'www.x.com', 'twitter.com', 'www.twitter.com'] },
  { field: 'tiktok_url', label: 'TikTok', hosts: ['tiktok.com', 'www.tiktok.com'] },
  { field: 'telegram_url', label: 'Telegram', hosts: ['t.me', 'telegram.me', 'www.telegram.me'] },
]);

/**
 * The URL, if `value` is a full http(s) web address.
 * @param {string} value
 * @returns {URL | null}
 */
const webUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
};

/**
 * Whether `value` is a full web address starting with http:// or https://.
 * @param {string} value
 */
export const isWebAddress = (value) => webUrl(value) !== null;

/**
 * Whether `value` is a full web address on one of the network's own sites.
 * @param {string} value
 * @param {{ hosts: readonly string[] }} network
 */
export const isOnNetwork = (value, network) => {
  const url = webUrl(value);
  return url !== null && network.hosts.includes(url.hostname.toLowerCase());
};
