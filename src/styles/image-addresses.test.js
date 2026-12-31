import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

// The live site's image rules (img-src in .claude/rules/security.md) allow pictures
// from the app itself and a few named sites only: a picture from a `data:` or
// `blob:` address, CSS backgrounds included, would quietly not show. This
// fails, with file:line, on one. Chosen pictures are drawn on a canvas instead
// (ADR 0053, ADR 0054).
const SRC = path.join(process.cwd(), 'src');
// A download link: the image rules don't cover saving a file.
const OBJECT_URLS_ALLOWED = ['lib/files/saveFile.js'];

const sources = (dir = SRC) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sources(full);
    if (!/\.(jsx?|css)$/.test(entry.name) || /\.test\./.test(entry.name)) return [];
    return [{ relative: path.relative(SRC, full).replaceAll('\\', '/'), text: readFileSync(full, 'utf8') }];
  });

/** Each line of the sources matching `pattern`, as file:line, except in `allowed` files. */
function linesMatching(pattern, allowed = []) {
  const found = [];
  for (const { relative, text } of sources()) {
    if (allowed.includes(relative)) continue;
    text.split('\n').forEach((line, index) => {
      if (pattern.test(line)) found.push(`${relative}:${index + 1} ${line.trim().slice(0, 90)}`);
    });
  }
  return found;
}

describe('pictures come from addresses the live site allows', () => {
  test('no picture is written into the code as a data: address', () => {
    expect(linesMatching(/data:image\//)).toEqual([]);
  });

  test('no picture is shown from a blob: address made on the device', () => {
    expect(linesMatching(/createObjectURL\(/, OBJECT_URLS_ALLOWED)).toEqual([]);
  });
});
