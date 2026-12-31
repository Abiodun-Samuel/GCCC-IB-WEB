import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { ENDPOINTS } from './endpoints';

/** "METHOD /path" for every operation in docs/api/openapi.yaml (paths at 2 spaces, methods at 4). */
const documented = () => {
  const spec = readFileSync(path.resolve(process.cwd(), '../docs/api/openapi.yaml'), 'utf8');
  const operations = new Set();
  let current = null;
  for (const line of spec.split(/\r?\n/)) {
    const pathMatch = line.match(/^ {2}(\/[^:]*):\s*$/);
    if (pathMatch) {
      current = pathMatch[1];
      continue;
    }
    if (/^\S/.test(line)) current = null;
    const methodMatch = line.match(/^ {4}(get|post|put|patch|delete):/);
    if (current && methodMatch) operations.add(`${methodMatch[1].toUpperCase()} ${current}`);
  }
  return operations;
};

describe('the endpoint list', () => {
  test('every endpoint the app calls is in the OpenAPI spec', () => {
    const operations = documented();
    expect(operations.size).toBeGreaterThan(30);

    const missing = Object.entries(ENDPOINTS)
      .map(([name, { method, path: route }]) => [name, `${method} ${route}`])
      .filter(([, operation]) => !operations.has(operation));

    expect(missing).toEqual([]);
  });
});
