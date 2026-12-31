import { describe, expect, test } from 'vitest';
import { couldNotLoad, nextPage } from './queries';

describe('couldNotLoad', () => {
  test('is true when the first load failed', () => {
    expect(couldNotLoad({ isError: true, data: undefined })).toBe(true);
  });

  test('is false when a refresh failed but the earlier data is still on screen', () => {
    expect(couldNotLoad({ isError: true, data: { name: 'Ada' } })).toBe(false);
  });

  test('is false when nothing failed', () => {
    expect(couldNotLoad({ isError: false, data: undefined })).toBe(false);
  });
});

describe('nextPage', () => {
  test('is the page after this one, until the last', () => {
    expect(nextPage({ meta: { current_page: 1, last_page: 3 } })).toBe(2);
    expect(nextPage({ meta: { current_page: 3, last_page: 3 } })).toBeUndefined();
  });
});
