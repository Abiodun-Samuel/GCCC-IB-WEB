import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

// The website's CSP (style-src, ADR 0057) lets in the app's own stylesheets and
// a few library style blocks by hash, never a <style> written by the app: its
// rules would quietly not apply. The app's CSS goes in theme.css or a .css file
// a component imports. This fails, with file:line, on one.
const SRC = path.join(process.cwd(), 'src');

const sources = (dir = SRC) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sources(full);
    if (!/\.(jsx?|mjs)$/.test(entry.name) || /\.test\./.test(entry.name)) return [];
    return [{ relative: path.relative(SRC, full).replaceAll('\\', '/'), text: readFileSync(full, 'utf8') }];
  });

describe('the app writes no style element of its own', () => {
  test('no <style> in a component, and none made by hand', () => {
    const found = [];
    for (const { relative, text } of sources()) {
      text.split('\n').forEach((line, index) => {
        if (/<style[\s>]|createElement\(\s*['"`]style['"`]/.test(line)) found.push(`${relative}:${index + 1} ${line.trim().slice(0, 90)}`);
      });
    }
    expect(found).toEqual([]);
  });
});
