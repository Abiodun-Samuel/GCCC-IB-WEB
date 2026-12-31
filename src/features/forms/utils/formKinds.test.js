import { describe, expect, test } from 'vitest';
import { FORM_LINKS, formPath, kindOf } from './formKinds';

describe('the forms', () => {
  test('each opens at its tab of the forms page', () => {
    expect(formPath('prayer')).toBe('/forms?tab=prayer');
    expect(FORM_LINKS.map(({ label, to }) => [label, to])).toEqual([
      ['Ask a question', '/forms?tab=question'],
      ['Send a prayer request', '/forms?tab=prayer'],
      ['Share a testimony', '/forms?tab=testimony'],
    ]);
  });

  test('an unknown or missing tab is the question form', () => {
    expect(kindOf('testimony').id).toBe('testimony');
    expect(kindOf('complaint').id).toBe('question');
    expect(kindOf(null).id).toBe('question');
  });
});
