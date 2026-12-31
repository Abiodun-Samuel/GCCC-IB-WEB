// The website's security headers (security.md; ADR 0057). On Hostinger the
// built site is plain files, so the build writes them into .htaccess; `vite
// preview` sends the same ones, so every E2E journey runs under the real CSP.
// The sources are exactly those already approved: Cloudinary's pictures (ADR
// 0007), the API's own (ADR 0016), the footer's map (ADR 0039) and YouTube's
// pictures and privacy player (ADR 0042), plus the hashes of the few style
// blocks its libraries write themselves. Never widen it to make something work.

/**
 * Style blocks the app's libraries write into the page themselves, each let in
 * by the hash of its exact text, never by 'unsafe-inline'. A hash changes only
 * when its library's CSS does; e2e/site-headers.spec.js then fails, naming the
 * page, until the hash here is updated. The app's own CSS is all in its files.
 */
export const LIBRARY_STYLES = {
  'react-aria: pressable controls': 'sha256-38RhXrc7EdReTKsOm23ZPOCUgniTUUcjky8QOOrQx6o=',
  'react-aria: the page held still behind a dialog on iPhones': 'sha256-gYiS/BvZvRcK27JIXTuwhZ3hs2+VJ1X+2gUlE+farlg=',
  'globe.gl: the footer globe’s tooltip': 'sha256-9xjtvxMT1ApHlgn9ohbh2FNfvK5Tqtzy94BjfXBeMSY=',
  'globe.gl: the footer globe’s navigation hint': 'sha256-yfc2FhpkFR0EAy3T+zDsaAFGXSP9B3ELNvaJKDzNhkk=',
  'globe.gl: the footer globe’s clickable points': 'sha256-GRFgt45UbKYCV14/Fqy6H9EB3zlAwSnH4xbsYt03Q6M=',
  // globe.gl's helpers add each block to the page before putting its text in,
  // and the browser checks it at both moments. An empty block does nothing.
  'globe.gl: each of those, empty for a moment before its text goes in':
    'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=',
};

const STYLE_SOURCES = ["'self'", ...Object.values(LIBRARY_STYLES).map((hash) => `'${hash}'`)].join(' ');

const SOURCES = (apiOrigin) => [
  "default-src 'self'",
  "script-src 'self'",
  `style-src ${STYLE_SOURCES}`,
  `img-src 'self' https://res.cloudinary.com https://i.ytimg.com ${apiOrigin}`,
  "font-src 'self'",
  `connect-src 'self' ${apiOrigin}`,
  'frame-src https://www.youtube-nocookie.com https://www.google.com https://maps.google.com',
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
];

/**
 * The headers on every page of the website.
 * @param {string} apiOrigin the API's origin, such as https://follow-api.gcccibadan.com
 * @returns {Record<string, string>}
 */
export const siteHeaders = (apiOrigin) => ({
  'Content-Security-Policy': SOURCES(apiOrigin).join('; '),
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
});

const HEADER = 'Header set';
const YEAR = 31536000;

/**
 * The site's .htaccess: the headers, HTTPS for a year, index.html never
 * cached, and every address that isn't a file answered by index.html (the
 * app's own pages). Only what LiteSpeed reads in .htaccess: `Header set`, no
 * `<If>` and no `Header edit` (docs.litespeedtech.com/lsws/configuration).
 * @param {string} apiOrigin
 */
export function htaccess(apiOrigin) {
  return [
    '# Written by the build (web/src/lib/security/siteHeaders.js, ADR 0057). Change it there, not here.',
    // Laravel's own public/.htaccess does it this way, and the API's site runs it on the same server.
    '<IfModule mod_negotiation.c>',
    '  Options -MultiViews -Indexes',
    '</IfModule>',
    '',
    ...Object.entries(siteHeaders(apiOrigin)).map(([name, value]) => `${HEADER} ${name} "${value}"`),
    `${HEADER} Strict-Transport-Security "max-age=${YEAR}"`,
    '',
    '<Files "index.html">',
    `  ${HEADER} Cache-Control "no-cache"`,
    '</Files>',
    '',
    'RewriteEngine On',
    'RewriteCond %{REQUEST_FILENAME} !-f',
    'RewriteCond %{REQUEST_FILENAME} !-d',
    'RewriteRule ^ index.html [L]',
    '',
  ].join('\n');
}

/**
 * assets/.htaccess: every file the build names by its contents is kept a
 * year. By folder, as some of the site's own pictures have names that look
 * hashed (earth-topology.png).
 */
export const assetsHtaccess = () =>
  [
    '# Written by the build (web/src/lib/security/siteHeaders.js, ADR 0057). Change it there, not here.',
    `${HEADER} Cache-Control "public, max-age=${YEAR}, immutable"`,
    '',
  ].join('\n');

/** The API's origin from VITE_API_URL, or a stopped build: a wrong one would break every page. */
function apiOriginOf(apiUrl) {
  const api = URL.canParse(apiUrl ?? '') ? new URL(apiUrl) : null;
  if (!api || !['https:', 'http:'].includes(api.protocol)) {
    throw new Error(`VITE_API_URL must be the API's full address, such as https://follow-api.gcccibadan.com/api/v1 (it is "${apiUrl}").`);
  }
  return api.origin;
}

/** Vite plugin (see vite.config.js): writes both .htaccess files at build, and sends the headers from `vite preview`. */
export function siteHeadersFile() {
  let apiUrl;
  return {
    name: 'gccc:site-headers',
    configResolved(config) {
      apiUrl = config.env.VITE_API_URL;
    },
    generateBundle() {
      const origin = apiOriginOf(apiUrl);
      this.emitFile({ type: 'asset', fileName: '.htaccess', source: htaccess(origin) });
      this.emitFile({ type: 'asset', fileName: 'assets/.htaccess', source: assetsHtaccess() });
    },
    configurePreviewServer(server) {
      const headers = Object.entries(siteHeaders(apiOriginOf(apiUrl)));
      server.middlewares.use((request, response, next) => {
        for (const [name, value] of headers) response.setHeader(name, value);
        next();
      });
    },
  };
}
