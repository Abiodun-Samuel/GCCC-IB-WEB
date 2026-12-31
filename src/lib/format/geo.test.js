import { describe, expect, test } from 'vitest';
import { timeZoneOptions } from './geo';

describe('timeZoneOptions', () => {
  test('lists the browser’s time zones, readable', () => {
    const options = timeZoneOptions();

    expect(options).toContainEqual({ value: 'Africa/Lagos', label: 'Africa/Lagos' });
    expect(options).toContainEqual({ value: 'America/New_York', label: 'America/New York' });
  });
});
