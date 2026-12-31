import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, test, vi } from 'vitest';
import { assetsHtaccess, htaccess, LIBRARY_STYLES, siteHeaders, siteHeadersFile } from '@/lib/security/siteHeaders';

// The website's headers on Hostinger (ADR 0057): the CSP allows only the
// sources security.md and ADRs 0007, 0016, 0039 and 0042 approved.

const API = 'https://follow-api.gcccibadan.com';

const STYLE_HASHES = [
  "'sha256-38RhXrc7EdReTKsOm23ZPOCUgniTUUcjky8QOOrQx6o='",
  "'sha256-gYiS/BvZvRcK27JIXTuwhZ3hs2+VJ1X+2gUlE+farlg='",
  "'sha256-9xjtvxMT1ApHlgn9ohbh2FNfvK5Tqtzy94BjfXBeMSY='",
  "'sha256-yfc2FhpkFR0EAy3T+zDsaAFGXSP9B3ELNvaJKDzNhkk='",
  "'sha256-GRFgt45UbKYCV14/Fqy6H9EB3zlAwSnH4xbsYt03Q6M='",
  "'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU='",
].join(' ');

/** The CSP hash of a style block's exact text. */
const hashOf = (text) => `sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}`;

describe('siteHeaders', () => {
  test('allows only the approved sources', () => {
    const headers = siteHeaders(API);

    expect(headers['Content-Security-Policy']).toBe(
      `default-src 'self'; script-src 'self'; style-src 'self' ${STYLE_HASHES}; ` +
        "img-src 'self' https://res.cloudinary.com https://i.ytimg.com https://follow-api.gcccibadan.com; " +
        "font-src 'self'; connect-src 'self' https://follow-api.gcccibadan.com; " +
        'frame-src https://www.youtube-nocookie.com https://www.google.com https://maps.google.com; ' +
        "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
    );
    expect(headers['Content-Security-Policy']).not.toMatch(/unsafe-inline|unsafe-eval|\*|data:|blob:/);
    expect(headers).toEqual({
      'Content-Security-Policy': headers['Content-Security-Policy'],
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    });
  });

  test('lets in, by hash, only the style blocks the libraries write themselves', () => {
    expect(Object.keys(LIBRARY_STYLES)).toEqual([
      'react-aria: pressable controls',
      'react-aria: the page held still behind a dialog on iPhones',
      'globe.gl: the footer globe’s tooltip',
      'globe.gl: the footer globe’s navigation hint',
      'globe.gl: the footer globe’s clickable points',
      'globe.gl: each of those, empty for a moment before its text goes in',
    ]);
    expect(Object.values(LIBRARY_STYLES).map((hash) => `'${hash}'`).join(' ')).toBe(STYLE_HASHES);
  });

  test('lets in an empty style block, which does nothing, as globe.gl adds each block before its text', () => {
    expect(LIBRARY_STYLES['globe.gl: each of those, empty for a moment before its text goes in']).toBe(hashOf(''));
  });

  test('has the hash of the style react-aria writes behind a dialog on iPhones (no browser test reaches it)', () => {
    const source = readFileSync('node_modules/react-aria/dist/private/overlays/usePreventScroll.mjs', 'utf8');
    const written = source.match(/style\.textContent = `([\s\S]*?)`\.trim\(\)/)[1].trim();

    expect(LIBRARY_STYLES['react-aria: the page held still behind a dialog on iPhones']).toBe(hashOf(written));
  });
});

describe('htaccess', () => {
  const lines = htaccess(API).split('\n');

  test('sets every header on every page, and HTTPS for a year', () => {
    for (const [name, value] of Object.entries(siteHeaders(API))) {
      expect(lines).toContain(`Header set ${name} "${value}"`);
    }
    expect(lines).toContain('Header set Strict-Transport-Security "max-age=31536000"');
  });

  test('sends every page to index.html and keeps real files', () => {
    // As in Laravel's own public/.htaccess, which the API's site uses on the same server.
    expect(lines.slice(1, 4)).toEqual(['<IfModule mod_negotiation.c>', '  Options -MultiViews -Indexes', '</IfModule>']);
    const rewrite = lines.slice(lines.indexOf('RewriteEngine On'));
    expect(rewrite.slice(0, 4)).toEqual([
      'RewriteEngine On',
      'RewriteCond %{REQUEST_FILENAME} !-f',
      'RewriteCond %{REQUEST_FILENAME} !-d',
      'RewriteRule ^ index.html [L]',
    ]);
  });

  test('caches hashed files for a year and never index.html', () => {
    expect(htaccess(API)).toContain('<Files "index.html">\n  Header set Cache-Control "no-cache"\n</Files>');
    expect(assetsHtaccess()).toContain('Header set Cache-Control "public, max-age=31536000, immutable"');
    // Only LiteSpeed's documented directives: no <If> expressions, no "Header edit".
    expect(`${htaccess(API)}${assetsHtaccess()}`).not.toMatch(/<If\b|Header (always )?edit/);
  });
});

describe('siteHeadersFile', () => {
  const plugin = (env) => {
    const built = siteHeadersFile();
    built.configResolved({ env });
    return built;
  };

  test('writes both .htaccess files into the build, from the API’s address', () => {
    const emitFile = vi.fn();

    plugin({ VITE_API_URL: `${API}/api/v1` }).generateBundle.call({ emitFile });

    expect(emitFile).toHaveBeenCalledWith({ type: 'asset', fileName: '.htaccess', source: htaccess(API) });
    expect(emitFile).toHaveBeenCalledWith({ type: 'asset', fileName: 'assets/.htaccess', source: assetsHtaccess() });
  });

  test.each([undefined, '', 'follow-api.gcccibadan.com', 'ftp://follow-api.gcccibadan.com'])(
    'refuses a build without the API’s address (%j)',
    (address) => {
      expect(() => plugin({ VITE_API_URL: address }).generateBundle.call({ emitFile: vi.fn() })).toThrow(/VITE_API_URL/);
    },
  );

  test('answers every preview page with the same headers', () => {
    let middleware;
    plugin({ VITE_API_URL: 'http://localhost:8001/api/v1' }).configurePreviewServer({
      middlewares: { use: (handler) => (middleware = handler) },
    });
    const setHeader = vi.fn();
    const next = vi.fn();

    middleware({}, { setHeader }, next);

    for (const [name, value] of Object.entries(siteHeaders('http://localhost:8001'))) {
      expect(setHeader).toHaveBeenCalledWith(name, value);
    }
    expect(next).toHaveBeenCalled();
  });
});
