import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

// One height for every control, from components/ui/controlSize.js (owner: a
// button the height of the field beside it, the header's theme switch the
// height of its buttons, 2026-12-11; bigger again, 2026-12-12). This fails,
// with file:line, on a control sized by hand, at today's sizes or at one it
// has had before (34, 36, 40 and 44px).
const SRC = path.join(process.cwd(), 'src');
const SIZES_FILE = 'components/ui/controlSize.js';

// Sizes that aren't controls: pictures, badges, a switch's track, skeleton widths.
const NOT_CONTROLS = [
  /\bw-11\/12\b/,
  /size-(?:9|11) text-(?:ui|caption)/, // Avatar
  /box: 'size-(?:9|11)'/, // IconBadge
  /h-6 w-11 shrink-0/, // the Switch's track
  /hidden size-9 shrink-0 items-center justify-center rounded-full/, // a Panel's icon
  /sm:min-h-9 sm:justify-center/, // a Panel's words, level with its icon
  /(?:size|h)-9 (?:w-16 )?animate-pulse rounded-control bg-skeleton/, // a StatTile's icon and number while loading
  /Skeleton className="size-9 shrink-0(?: rounded-full)?"/, // an avatar while loading
  /<Avatar [^>]*pointer-coarse:size-9/, // the account menu's avatar, filling its control
];

const OLD = /(?:pointer-coarse:|sm:)?(?:min-h|min-w|size|h|w)-(?:11|9)(?![\w./-])/;

// Today's sizes belong in controlSize.js too: written by hand, they drift apart the next time
// the sizes change (the reason the owner's "same height" broke before).
const HAND_TYPED =
  /pointer-coarse:(?:min-h|h|size|min-w|w)-10(?:\.5)?(?![\w.])|(?<![\w-])(?:min-h|h|size|min-w|w)-(?:9|8)\.5\b|(?<![\w-])(?:min-h|h)-7\.5\b|rowHeight: 44\b/;
// The homepage keeps the old site's own design (tokens-only exempt).
const HAND_TYPED_ALLOWED = [/^features\/homepage\//, /^app\/layouts\/homepage\/(BackToTop|HomeHeader|HomeLogo)/];

const sources = (dir = SRC) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sources(full);
    if (!/\.(jsx?|js)$/.test(entry.name) || /\.test\./.test(entry.name)) return [];
    return [{ relative: path.relative(SRC, full).replaceAll('\\', '/'), text: readFileSync(full, 'utf8') }];
  });

describe('control sizes come from controlSize.js', () => {
  test('no control is sized by hand at today\u2019s sizes either: they come from controlSize.js', () => {
    const found = [];
    for (const { relative, text } of sources()) {
      if (relative === SIZES_FILE || HAND_TYPED_ALLOWED.some((allowed) => allowed.test(relative))) continue;
      text.split('\n').forEach((line, index) => {
        if (HAND_TYPED.test(line)) found.push(`${relative}:${index + 1} ${line.trim().slice(0, 90)}`);
      });
    }
    expect(found).toEqual([]);
  });

  test('no control is 36px or 44px by hand', () => {
    const found = [];
    for (const { relative, text } of sources()) {
      if (relative === SIZES_FILE) continue;
      text.split('\n').forEach((line, index) => {
        const touchOrControl = /pointer-coarse:|min-h-|size-9\b|h-9\b|sm:h-11|sm:size-11/.test(line);
        if (touchOrControl && OLD.test(line) && !NOT_CONTROLS.some((allowed) => allowed.test(line))) {
          found.push(`${relative}:${index + 1} ${line.trim().slice(0, 90)}`);
        }
      });
    }
    expect(found).toEqual([]);
  });
});
