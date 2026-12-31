import { APP_NAME } from './appName.js';

/** The picture shown when a link to the site is shared: 1200 by 630, the size WhatsApp and Facebook show in full. */
const PICTURE = { path: '/images/share.jpg', type: 'image/jpeg', width: '1200', height: '630' };
const PICTURE_ALT = `People of ${APP_NAME} smiling together in church`;

const meta = (attrs) => ({ tag: 'meta', attrs, injectTo: 'head' });

/** The picture's full address on the site, or a stopped build: a wrong one would only show once a link is shared. */
function pictureAddress(siteUrl) {
  const site = URL.canParse(siteUrl) ? new URL(siteUrl) : null;
  if (!site || !['https:', 'http:'].includes(site.protocol)) {
    throw new Error(`VITE_SITE_URL must be the site's full address, such as https://followup.gcccibadan.com (it is "${siteUrl}").`);
  }
  return new URL(PICTURE.path, site).href;
}

/**
 * The head tags for a shared link's picture. The words are in index.html; the
 * picture needs the site's full address, so without one it's left out.
 * @param {string | undefined} siteUrl
 * @returns {{ tag: string, attrs: Record<string, string>, injectTo: 'head' }[]}
 */
export function shareTags(siteUrl) {
  if (!siteUrl?.trim()) return [meta({ name: 'twitter:card', content: 'summary' })];
  return [
    meta({ property: 'og:image', content: pictureAddress(siteUrl.trim()) }),
    meta({ property: 'og:image:type', content: PICTURE.type }),
    meta({ property: 'og:image:width', content: PICTURE.width }),
    meta({ property: 'og:image:height', content: PICTURE.height }),
    meta({ property: 'og:image:alt', content: PICTURE_ALT }),
    meta({ name: 'twitter:card', content: 'summary_large_image' }),
  ];
}

/** Vite plugin (see vite.config.js): adds the shared link's picture to index.html, from VITE_SITE_URL. */
export function sharePreview() {
  let siteUrl;
  return {
    name: 'gccc:share-preview',
    configResolved(config) {
      siteUrl = config.env.VITE_SITE_URL;
    },
    transformIndexHtml() {
      return shareTags(siteUrl);
    },
  };
}
