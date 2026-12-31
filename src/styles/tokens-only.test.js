import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

// Every colour in the app comes from the theme tokens (dashboard redesign
// spec 6), so light and dark mode reach every screen. This test fails, with
// file:line, on anything that would bypass them.

const SRC = path.join(process.cwd(), 'src');

// The restored old homepage keeps the old site's raw colours, dark: variants
// and sizes (owner, 2026-12-11: "return the old design exactly"); everything
// else stays token-only.
const EXEMPT = ['features/homepage/', 'app/layouts/landing/'];

const RULES = [
  {
    name: 'a Tailwind palette colour (use a theme token)',
    pattern: /\b(?:bg|text|border|ring|from|to|via|fill|stroke|outline|divide|placeholder|shadow)-(?:slate|gray|zinc|neutral|stone|red|green|amber|sky|blue)-\d{2,3}\b/,
  },
  {
    name: 'a retired brand token (brand, brand-strong, navy-deep, sky, sky-soft, red)',
    pattern: /\b(?:bg|text|border|ring|outline)-(?:brand-strong|brand|navy-deep|sky-soft|sky|red)\b(?![-\w])/,
  },
  {
    name: 'navy text (use text-ink)',
    pattern: /\btext-navy\b/,
    allow: ['components/ui/Button/Button.jsx'], // the feature button: navy on primary-400 in both themes
  },
  {
    name: 'plain white or black (use a theme token)',
    pattern: /\b(?:bg|text|border)-(?:white|black)\b/,
    allow: ['components/ui/Avatar/Avatar.jsx', 'components/ui/BrandMark/BrandMark.jsx'], // initials on blue; logos drawn for white
  },
  {
    name: 'a dark: variant (themes go through tokens, components.md)',
    pattern: /(?<![\w-])dark:[a-z[]/,
  },
  {
    // UI polish round 2: sizes come from the type scale (text-title … text-micro);
    // only touch-screen fields keep 16px (iOS zooms on anything smaller).
    name: 'a raw text size, an arbitrary colour or an off-palette colour (use the theme tokens)',
    pattern:
      /(?<!pointer-coarse:)(?<![\w-])text-(?:base|lg|xl|[2-9]xl)\b|(?<![\w-])text-\[[\d.]+(?:rem|px|em)\]|\[#[0-9a-fA-F]{3,8}\]|\b(?:bg|text|border|ring|from|to|via|fill|stroke|outline|divide|shadow)-(?:emerald|yellow|orange|lime|teal|cyan|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/,
  },
  {
    name: 'an old lucide icon name (use CircleAlert, CircleCheck, LoaderCircle or Building)',
    pattern: /\b(?:AlertCircle|CheckCircle2|Loader2|Building2)\b/,
  },
  {
    name: 'a see-through accent-soft (it is already a tint; in dark mode a fraction of it vanishes)',
    pattern: /accent-soft\/\d/,
  },
  {
    // UI polish round 2, item 20 (components.md): a loading state mirrors the
    // loaded layout, never a generic stack of lines.
    name: 'a generic skeleton in feature code (use TableSkeleton, FormSkeleton, InfoCardSkeleton or a sized block)',
    pattern: /<Skeleton\b(?![^>]*className)[^>]*>|Skeleton lines=/,
    only: 'features/',
  },
];

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'test' ? [] : sourceFiles(full);
    return /\.(jsx?|mjs)$/.test(entry.name) && !/\.test\.(jsx?|mjs)$/.test(entry.name) ? [full] : [];
  });
}

describe('colours come only from the theme tokens', () => {
  test.each(RULES.map((rule) => [rule.name, rule]))('no %s', (_, rule) => {
    const found = [];
    for (const file of sourceFiles(SRC)) {
      const relative = path.relative(SRC, file).split(path.sep).join('/');
      if (EXEMPT.some((dir) => relative.startsWith(dir))) continue;
      if (rule.allow?.includes(relative)) continue;
      if (rule.only && !relative.startsWith(rule.only)) continue;
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, index) => {
          const match = line.match(rule.pattern);
          if (match) found.push(`${relative}:${index + 1} ${match[0]}`);
        });
    }
    expect(found).toEqual([]);
  });
});
