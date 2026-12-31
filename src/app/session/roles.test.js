import { describe, expect, test } from 'vitest';
import { ROLE_LABELS } from './roles';

describe('ROLE_LABELS', () => {
  test('names each role the app has, the super admin first (phase A)', () => {
    expect(ROLE_LABELS).toEqual({ super_admin: 'Super admin', admin: 'Admin', worker: 'Member' });
  });
});
