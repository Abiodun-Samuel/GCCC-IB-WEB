import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

// Keeps web/src grouped by job (UI polish round 2, spec section 6): loose files
// go into a folder that says what they are for.
const src = path.join(process.cwd(), 'src');
const filesIn = (dir) => readdirSync(dir).filter((name) => statSync(path.join(dir, name)).isFile());

function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(js|jsx)$/.test(name) ? [full] : [];
  });
}

describe('web/src structure', () => {
  test('app/ keeps only App.jsx and App.test.jsx at its root; everything else is in a folder', () => {
    expect(filesIn(path.join(src, 'app')).sort()).toEqual(['App.jsx', 'App.test.jsx']);
  });

  test('lib/ keeps only cn.js and cn.test.js at its root', () => {
    expect(filesIn(path.join(src, 'lib')).sort()).toEqual(['cn.js', 'cn.test.js']);
  });

  test('each feature root holds only folders and index.js', () => {
    const features = path.join(src, 'features');
    for (const feature of readdirSync(features)) {
      const loose = filesIn(path.join(features, feature)).filter((name) => name !== 'index.js');
      expect(loose, feature).toEqual([]);
    }
  });

  test('no import reaches the old paths', () => {
    const old = [/@\/app\/accounts'/, /@\/app\/roles'/, /@\/lib\/queries'/, /@\/lib\/preferences'/, /@\/lib\/phone'/];
    const offenders = sourceFiles(src)
      .filter((file) => !file.endsWith('structure.test.js'))
      .filter((file) => old.some((pattern) => pattern.test(readFileSync(file, 'utf8'))))
      .map((file) => path.relative(src, file));
    expect(offenders).toEqual([]);
  });
});
