import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { APP_NAME } from '@/lib/brand/appName';
import { sharePreview, shareTags } from '@/lib/brand/shareTags';

/** The tags as `{ 'og:image': 'https://…', … }`. */
const read = (tags) => Object.fromEntries(tags.map(({ attrs }) => [attrs.property ?? attrs.name, attrs.content]));

describe('shareTags', () => {
  test.each(['https://gcccibadan.com', 'https://gcccibadan.com/'])('gives the picture its full address for %s', (site) => {
    expect(read(shareTags(site))).toEqual({
      'og:image': 'https://gcccibadan.com/images/share.jpg',
      'og:image:type': 'image/jpeg',
      'og:image:width': '1200',
      'og:image:height': '630',
      'og:image:alt': expect.stringMatching(/GCCC Ibadan/),
      'twitter:card': 'summary_large_image',
    });
  });

  test.each([undefined, '', '  '])('leaves the picture out when no site address is set (%j)', (site) => {
    expect(read(shareTags(site))).toEqual({ 'twitter:card': 'summary' });
  });

  test.each(['gcccibadan.com', 'ftp://gcccibadan.com', 'javascript:alert(1)'])('stops the build on something that is not a web address: %s', (site) => {
    expect(() => shareTags(site)).toThrow(/VITE_SITE_URL/);
  });
});

describe('sharePreview', () => {
  test('puts the tags in the page’s head, with the address from the environment', () => {
    const plugin = sharePreview();
    plugin.configResolved({ env: { VITE_SITE_URL: 'https://gcccibadan.com' } });

    const tags = plugin.transformIndexHtml();

    expect(tags).toEqual(shareTags('https://gcccibadan.com'));
    expect(tags.every(({ tag, injectTo }) => tag === 'meta' && injectTo === 'head')).toBe(true);
  });
});

describe('the page', () => {
  const html = readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
  const page = new DOMParser().parseFromString(html, 'text/html');
  const content = (selector) => page.querySelector(selector)?.getAttribute('content');

  test('says the same when shared as in its own title and description', () => {
    expect(page.title).toBe(APP_NAME);
    expect(content('meta[property="og:type"]')).toBe('website');
    expect(content('meta[property="og:site_name"]')).toBe(APP_NAME);
    expect(content('meta[property="og:title"]')).toBe(page.title);
    expect(content('meta[property="og:description"]')).toBe(content('meta[name="description"]'));
  });

  test('names no address of its own, because every page is served the same one', () => {
    expect(content('meta[property="og:url"]')).toBeUndefined();
  });

  test('has its picture', () => {
    expect(existsSync(path.join(process.cwd(), 'public/images/share.jpg'))).toBe(true);
  });
});
