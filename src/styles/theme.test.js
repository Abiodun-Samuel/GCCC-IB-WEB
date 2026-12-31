import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { contrastRatio } from '@/lib/theme/contrast';

const web = process.cwd();
const theme = readFileSync(path.join(web, 'src/styles/theme.css'), 'utf8');
const html = readFileSync(path.join(web, 'index.html'), 'utf8');
const manifest = JSON.parse(readFileSync(path.join(web, 'public/site.webmanifest'), 'utf8'));

/** `--name: value;` pairs inside the first block that opens with `selector {`. */
const variablesIn = (selector) => {
  const start = theme.indexOf(`\n${selector} {`);
  if (start === -1) return {};
  const body = theme.slice(start, theme.indexOf('\n}', start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]));
};

/** The fixed `--color-*: #xxxxxx` tokens inside `@theme`. */
const fixed = Object.fromEntries(
  [...(theme.match(/@theme\s*{([^}]*)}/)?.[1] ?? '').matchAll(/--color-([\w-]+):\s*(#[0-9a-f]{6})/gi)].map(
    ([, name, hex]) => [name, hex.toLowerCase()],
  ),
);

const light = variablesIn(':root');
const dark = variablesIn('.dark');
const exposed = theme.match(/@theme inline\s*{([^}]*)}/)?.[1] ?? '';

/** `#rrggbb` or `rgb(r g b / a)` as `{ rgb: [r, g, b], alpha }`. */
const parse = (value) => {
  const hex = value.match(/^#([0-9a-f]{6})$/i);
  if (hex) return { rgb: [0, 2, 4].map((i) => Number.parseInt(hex[1].slice(i, i + 2), 16)), alpha: 1 };
  const rgb = value.match(/^rgb\((\d+) (\d+) (\d+)(?: \/ ([\d.]+))?\)$/);
  if (!rgb) throw new Error(`Unreadable colour: ${value}`);
  return { rgb: rgb.slice(1, 4).map(Number), alpha: rgb[4] === undefined ? 1 : Number(rgb[4]) };
};

/** A colour laid over an opaque background, as #rrggbb. */
const over = (value, background) => {
  const top = parse(value);
  const base = parse(background);
  const mixed = top.rgb.map((channel, i) => Math.round(channel * top.alpha + base.rgb[i] * (1 - top.alpha)));
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
};

const SEMANTIC = [
  'canvas', 'surface', 'surface-muted', 'surface-raised', 'line', 'line-strong',
  'ink', 'ink-muted', 'ink-subtle', 'accent', 'accent-soft', 'action', 'action-hover', 'on-action',
  'feature', 'on-feature', 'on-feature-muted', 'overlay', 'focus', 'skeleton', 'on-solid',
  ...['success', 'warning', 'danger', 'info'].flatMap((tone) => ['solid', 'soft', 'ink', 'line'].map((part) => `${tone}-${part}`)),
];

describe('the primary scale (our blue)', () => {
  test('has the spec’s values', () => {
    expect(fixed).toMatchObject({
      'primary-50': '#eef8fd',
      'primary-100': '#d9effa',
      'primary-200': '#c0e4f6',
      'primary-300': '#8fcce8',
      'primary-400': '#4fb5e4',
      'primary-500': '#119bd6',
      'primary-600': '#0b89c1',
      'primary-700': '#0778aa',
      'primary-800': '#06618a',
      'primary-900': '#054a6a',
      navy: '#02344d',
    });
  });

  test('white initials on the avatar’s darkest-start blue pass AA', () => {
    expect(contrastRatio('#ffffff', fixed['primary-700'])).toBeGreaterThanOrEqual(4.5);
  });
});

describe.each([
  ['light', light],
  ['dark', dark],
])('the %s theme', (_, t) => {
  test('defines every semantic token, and @theme inline exposes each one', () => {
    for (const name of SEMANTIC) {
      expect(t[name], name).toBeDefined();
      expect(exposed, name).toContain(`--color-${name}: var(--${name});`);
    }
  });

  const pairs = () => [
    ['ink', 'canvas'],
    ['ink', 'surface'],
    ['ink', 'surface-muted'],
    ['ink', 'surface-raised'],
    ['ink-muted', 'canvas'],
    ['ink-muted', 'surface'],
    ['ink-muted', 'surface-muted'],
    ['ink-subtle', 'surface'],
    ['accent', 'surface'],
    ['accent', 'canvas'],
    ['on-action', 'action'],
    ['on-action', 'action-hover'],
    ['on-feature', 'feature'],
    ['on-feature-muted', 'feature'],
    ...['success', 'warning', 'danger', 'info'].map((tone) => ['on-solid', `${tone}-solid`]),
  ];

  test('meets WCAG AA (4.5:1) for every text and background pair the UI uses', () => {
    for (const [text, background] of pairs()) {
      const back = over(t[background], t.canvas);
      expect(contrastRatio(over(t[text], back), back), `${text} on ${background}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('accent text stays readable on the active row, over the canvas and over a card', () => {
    for (const base of ['canvas', 'surface']) {
      const row = over(t['accent-soft'], over(t[base], t.canvas));
      expect(contrastRatio(t.accent, row), base).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('the focus ring stands out (3:1, WCAG 1.4.11) on every background it is drawn over', () => {
    for (const background of ['canvas', 'surface', 'surface-muted', 'surface-raised', 'feature']) {
      const back = over(t[background], t.canvas);
      expect(contrastRatio(t.focus, back), background).toBeGreaterThanOrEqual(3);
    }
  });

  test('alert text stays readable on its soft background over the page, too', () => {
    for (const tone of ['success', 'warning', 'danger', 'info']) {
      const soft = over(t[`${tone}-soft`], t.canvas);
      expect(contrastRatio(t[`${tone}-ink`], soft), tone).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('status text stays readable on its soft background over a card', () => {
    for (const tone of ['success', 'warning', 'danger', 'info']) {
      const soft = over(t[`${tone}-soft`], over(t.surface, t.canvas));
      expect(contrastRatio(t[`${tone}-ink`], soft), tone).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('the website’s own pages', () => {
  test('the hero’s words and links are readable on its navy, which is the same in both themes', () => {
    for (const t of [light, dark]) {
      expect(contrastRatio(over(t['on-feature'], fixed.navy), fixed.navy)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(over(t['on-feature-muted'], fixed.navy), fixed.navy)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.focus, fixed.navy)).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('dark mode', () => {
  test('is charcoal, not navy: the canvas and surfaces are near-neutral greys', () => {
    for (const name of ['canvas', 'surface', 'surface-muted', 'surface-raised', 'feature']) {
      const [red, , blue] = parse(dark[name]).rgb;
      expect(blue - red, name).toBeLessThanOrEqual(12);
    }
  });

  test('switches on a `.dark` class (no dark: variants needed in components)', () => {
    expect(theme).toMatch(/\n\.dark \{/);
  });
});

describe('the pre-paint theme script', () => {
  test('index.html runs /theme-init.js as a plain blocking script before any link and before the app', () => {
    const tag = html.match(/<script src="\/theme-init\.js"><\/script>/);
    expect(tag).not.toBeNull();
    const at = html.indexOf(tag[0]);
    expect(at).toBeLessThan(html.indexOf('<link'));
    expect(at).toBeLessThan(html.indexOf('/src/main.jsx'));
    expect(at).toBeGreaterThan(html.indexOf('name="theme-color"'));
  });

  test('the browser colour starts at the light canvas', () => {
    expect(html).toContain('<meta name="theme-color" content="#e5e7eb" />');
    expect(manifest.theme_color).toBe('#e5e7eb');
  });
});

describe('shape and type (UI polish round 2)', () => {
  test('controls are 8px round, inner items 6px', () => {
    expect(theme).toMatch(/--radius-control:\s*0\.5rem;/);
    expect(theme).toMatch(/--radius-inner:\s*0\.375rem;/);
  });

  test('the type scale has its seven steps', () => {
    const steps = {
      title: ['clamp(1.125rem, 1.05rem + 0.3vw, 1.25rem)', '1.35'],
      section: ['0.9375rem', '1.375rem'],
      // Words on buttons and in fields: a step over the body's 13px (owner, 2026-12-12).
      control: ['0.875rem', '1.25rem'],
      ui: ['0.8125rem', '1.25rem'],
      caption: ['0.75rem', '1rem'],
      micro: ['0.65625rem', '0.875rem'],
      stat: ['1.5rem', '1.875rem'],
    };
    for (const [name, [size, lineHeight]] of Object.entries(steps)) {
      expect(theme, name).toContain(`--text-${name}: ${size};`);
      expect(theme, name).toContain(`--text-${name}--line-height: ${lineHeight};`);
    }
  });

  test('text without a size of its own is the body size (13px), not the browser’s 16px', () => {
    expect(theme).toMatch(/body \{[^}]*@apply bg-canvas font-sans text-ui text-ink antialiased;/);
  });

  test('anything scrolled to, as a focused field, stops clear of the sticky header (WCAG 2.4.11)', () => {
    // The header is h-16 on phones and h-20 from 640px, under the notch's safe area.
    expect(theme).toMatch(/html {[^}]*scroll-padding-top: calc\(--spacing\(16\) \+ env\(safe-area-inset-top\)\);/);
    expect(theme).toMatch(/@media \(width >= 40rem\) {\s*html {\s*scroll-padding-top: calc\(--spacing\(20\) \+ env\(safe-area-inset-top\)\);/);
  });

  test('on touch screens every form control is 16px, hidden helpers too, so iOS never zooms', () => {
    const css = theme.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toMatch(/@media \(pointer: coarse\) \{\s*input,\s*select,\s*textarea\s*\{\s*font-size:\s*1rem;\s*\}\s*\}/);
  });

  test('everything clickable shows the pointer cursor; disabled things say not allowed', () => {
    const css = theme.replace(/\/\*[\s\S]*?\*\//g, '');
    const pointer = css.match(/([^{}]+)\{\s*cursor:\s*pointer;\s*\}/)?.[1] ?? '';
    const selectors = pointer.split(',').map((selector) => selector.trim());
    expect(selectors).toEqual(
      expect.arrayContaining([
        'button:not(:disabled)',
        'a[href]',
        'label[for]',
        'summary',
        'select',
        ...['button', 'menuitem', 'menuitemradio', 'option', 'tab', 'switch', 'radio', 'checkbox'].map(
          (role) => `[role='${role}']:not([aria-disabled='true'])`,
        ),
      ]),
    );
    expect(css).toMatch(/:disabled,\s*\[aria-disabled='true'\]\s*\{\s*cursor:\s*not-allowed;\s*\}/);
  });
});

describe('the theme’s font', () => {
  test('is Poppins', () => {
    expect(theme).toMatch(/--font-sans:\s*'Poppins'/);
  });

  test('loads Poppins 300 to 700 from the app’s own files, which exist', () => {
    const faces = [...theme.matchAll(/@font-face\s*{([^}]*)}/g)].map(([, body]) => body);
    const sources = faces.map((body) => body.match(/url\('([^']+)'\)/)?.[1]);

    expect(faces).toHaveLength(5);
    expect(faces.every((body) => body.includes("font-family: 'Poppins'"))).toBe(true);
    expect(faces.every((body) => body.includes('font-display: swap'))).toBe(true);
    expect(sources).toEqual([300, 400, 500, 600, 700].map((weight) => `/fonts/poppins-latin-${weight}.woff2`));
    for (const source of sources) expect(existsSync(path.join(web, 'public', source))).toBe(true);
  });

  test('preloads only the regular weight', () => {
    const preloads = [...html.matchAll(/<link rel="preload" href="([^"]+)" as="font"/g)].map(([, href]) => href);

    expect(preloads).toEqual(['/fonts/poppins-latin-400.woff2']);
  });
});

describe('the logo files', () => {
  test('are the GCCC mark, with GRM’s gone (phase A)', () => {
    const files = readdirSync(path.join(web, 'public/images/logo'));

    expect(files).toEqual(expect.arrayContaining(['gccc.png', 'gccc.webp']));
    expect(files.filter((file) => file.startsWith('grm-') || file.startsWith('logo-'))).toEqual([]);
  });
});

describe('the app’s name (phase A)', () => {
  test('is GCCC Ibadan in the tab, the description and the installed app', () => {
    expect(html).toContain('<title>GCCC Ibadan</title>');
    expect(html).not.toContain('GCCC Follow Up');
    expect(manifest.name).toBe('GCCC Ibadan');
    expect(manifest.short_name).toBe('GCCC Ibadan');
  });
});
