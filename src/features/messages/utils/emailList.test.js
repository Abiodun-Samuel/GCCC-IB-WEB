import { describe, expect, test } from 'vitest';
import { EMPTY_LIST, LIST_MAX, emailListReducer, foundWords, listCount, problemWords } from './emailList';

const entry = (email, more = {}) => ({ email, first_name: null, person: null, skip_reason: null, ...more });
const data = (emails, more = {}) => ({ emails, problems: [], problem_count: 0, repeated: 0, ...more });
const add = (list, emails, from = 'text', more) => emailListReducer(list, { type: 'added', from, data: data(emails, more) });

describe('a list of emails', () => {
  test('keeps each address once across additions, and says how many came again', () => {
    const first = add(EMPTY_LIST, [entry('ada@example.com'), entry('ben@example.com')], 'text', { repeated: 1 });
    const second = add(first, [entry('ben@example.com'), entry('chi@example.com')], 'file');

    expect(second.entries.map((each) => each.email)).toEqual(['ada@example.com', 'ben@example.com', 'chi@example.com']);
    expect(first.found).toMatchObject({ added: 2, repeated: 1 });
    expect(second.found).toMatchObject({ from: 'file', added: 1, repeated: 1 });
  });

  test('never goes over 500: what would is refused whole, and the list stays', () => {
    const full = add(EMPTY_LIST, Array.from({ length: LIST_MAX }, (_, index) => entry(`p${index}@example.com`)));
    const over = add(full, [entry('ada@example.com')], 'file');

    expect(over.entries).toHaveLength(500);
    expect(over.error).toEqual({ file: 'Up to 500 addresses at a time. With these the list would have 501.' });
    // One already on it is no more than before.
    expect(add(full, [entry('p0@example.com')]).error).toEqual({});
  });

  test('takes one off, and clears', () => {
    const list = add(EMPTY_LIST, [entry('ada@example.com'), entry('ben@example.com')]);

    expect(emailListReducer(list, { type: 'removed', email: 'ada@example.com' }).entries.map((each) => each.email)).toEqual(['ben@example.com']);
    expect(emailListReducer(list, { type: 'cleared' })).toEqual(EMPTY_LIST);
  });

  test('counts who will get it, and why others won’t', () => {
    const entries = [entry('a@example.com'), entry('b@example.com', { skip_reason: 'emails_stopped' }), entry('c@example.com', { skip_reason: 'emails_stopped' }), entry('d@example.com', { skip_reason: 'bad_address' })];

    expect(listCount(entries)).toEqual({ total: 4, will_get: 1, left_out: { emails_stopped: 2, bad_address: 1 } });
    expect(listCount([])).toEqual({ total: 0, will_get: 0, left_out: {} });
  });

  test('says in words what was added and what wasn’t an address', () => {
    expect(foundWords({ added: 1, repeated: 0 })).toBe('1 address added.');
    expect(foundWords({ added: 1200, repeated: 1 })).toBe('1,200 addresses added. 1 was on the list already.');
    expect(foundWords({ added: 0, repeated: 2 })).toBe('Nothing new to add. 2 were on the list already.');
    expect(problemWords({ from: 'text', problems: [{ row: 1, value: 'ada.example.com' }], problemCount: 1 })).toBe('ada.example.com');
    expect(problemWords({ from: 'file', problems: [{ row: 3, value: 'Funmi' }], problemCount: 5 })).toBe('Funmi (row 3) and 4 more');
  });
});
