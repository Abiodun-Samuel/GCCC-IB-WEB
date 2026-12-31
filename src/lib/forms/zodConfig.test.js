import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { z } from 'zod';
import './zodConfig';

// The website's CSP has no 'unsafe-eval' (ADR 0057). Zod would try `new Function`
// to see whether it may compile its fast parser; the CSP blocks and reports that
// try even though Zod catches it, so Zod is told not to try.
test('Zod never tries to compile code', () => {
  expect(z.config().jitless).toBe(true);
});

test('the app says so before any of its code makes a form rule', () => {
  const firstImport = readFileSync('src/main.jsx', 'utf8').split(/\r?\n/).find((line) => line.startsWith('import '));

  expect(firstImport).toBe("import './lib/forms/zodConfig';");
});
