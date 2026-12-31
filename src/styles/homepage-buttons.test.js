import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

// The restored homepage keeps the old site's look, but its buttons are the
// app's own (owner, 2026-12-11: "ensure all buttons in the app are consistent -
// single dynamic reusable component"): Button / buttonClasses / Link's button
// variant, HeaderControl for icon controls, and PhotoButton for pictures you press.
const SRC = path.join(process.cwd(), 'src');
const DIRS = ['features/homepage', 'app/layouts/landing'];

const files = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return files(full);
    return /\.jsx?$/.test(entry.name) && !/\.test\./.test(entry.name) ? [full] : [];
  });

const sources = () =>
  DIRS.flatMap((dir) => files(path.join(SRC, dir))).map((file) => ({
    relative: path.relative(SRC, file).split(path.sep).join('/'),
    text: readFileSync(file, 'utf8'),
  }));

/** Each `<a …>`, `<Motion.a …>` or `<Link …>` opening tag, read to its closing `>` outside braces. */
function linkTags(text) {
  const tags = [];
  for (const match of text.matchAll(/<(a|Motion\.a|Link)\s/g)) {
    let depth = 0;
    let end = match.index + match[0].length;
    for (; end < text.length; end += 1) {
      const char = text[end];
      if (char === '{') depth += 1;
      else if (char === '}') depth -= 1;
      else if (char === '>' && depth === 0 && text[end - 1] !== '=') break;
    }
    tags.push({ tag: text.slice(match.index, end + 1), line: text.slice(0, match.index).split('\n').length });
  }
  return tags;
}

/** A link dressed as a button: a background or border at rest, and rounded corners, without the app's classes. */
export function looksLikeOwnButton(tag) {
  if (/buttonClasses\(|variant="button"|data-card/.test(tag)) return false;
  const restingClasses = (tag.match(/className=(?:"([^"]*)"|\{`([^`]*)`\}|'([^']*)')/) ?? []).slice(1).join(' ');
  const resting = restingClasses.split(/\s+/).filter((name) => name && !name.includes(':'));
  const dressed =
    resting.some((name) => /^(bg-|border$|border-)/.test(name)) || /style=\{\{[^}]*(background|border)/.test(tag);
  const rounded = resting.some((name) => name.startsWith('rounded'));
  return dressed && rounded;
}

describe('the homepage’s buttons are the app’s', () => {
  test('no button of its own making', () => {
    const found = [];
    for (const { relative, text } of sources()) {
      text.split('\n').forEach((line, index) => {
        const own =
          /<(Motion\.)?button\b/.test(line)
            ? 'a <button> of its own (pictures use PhotoButton)'
            : /PRIMARY_BUTTON|SECONDARY_BUTTON|ThemeToggleButton|bg-\[#0998d5\] hover:bg-\[#08/.test(line)
              ? 'its own button styles'
              : null;
        if (own) found.push(`${relative}:${index + 1} ${own}`);
      });
    }
    expect(found).toEqual([]);
  });

  test('no link dressed as a button of its own making', () => {
    const found = [];
    for (const { relative, text } of sources()) {
      for (const { tag, line } of linkTags(text)) {
        if (looksLikeOwnButton(tag)) found.push(`${relative}:${line}`);
      }
    }
    expect(found).toEqual([]);
  });

  test('the check knows a dressed link from a plain one', () => {
    expect(looksLikeOwnButton('<a href="#" className="p-2.5 rounded-xl bg-white/10">')).toBe(true);
    expect(looksLikeOwnButton('<a href="#" style={{ background: x }} className="rounded-xl p-2">')).toBe(true);
    expect(looksLikeOwnButton('<a href="#" className="rounded-xl p-2.5 hover:bg-white/10">')).toBe(false);
    expect(looksLikeOwnButton("<a href=\"#\" className={buttonClasses('primary', 'lg')}>")).toBe(false);
    expect(looksLikeOwnButton('<a href="#" data-card="" className="rounded-2xl border bg-white">')).toBe(false);
  });
});
