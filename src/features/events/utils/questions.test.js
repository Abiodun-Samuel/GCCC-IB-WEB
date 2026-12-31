import { describe, expect, test } from 'vitest';
import { answersBody, answersSchema } from './questions';

const QUESTIONS = [
  { key: 'guests', label: 'How many with you?', type: 'text', options: [], required: false },
  { key: 'service', label: 'Which service?', type: 'choice', options: ['First', 'Second'], required: true },
  { key: 'first_time', label: 'First time?', type: 'yes_no', options: [], required: true },
];

describe('answers', () => {
  test('required questions need an answer; optional ones may be blank', () => {
    const result = answersSchema(QUESTIONS).safeParse({ guests: '', service: '', first_time: 'yes' });
    expect(result.success).toBe(false);
    expect(result.error.issues.map((issue) => issue.path.join('.'))).toEqual(['service']);
  });

  test('go to the API as it takes them', () => {
    expect(answersBody(QUESTIONS, { guests: ' 2 ', service: 'Second', first_time: 'no' })).toEqual({
      guests: '2',
      service: 'Second',
      first_time: false,
    });
    expect(answersBody(QUESTIONS, { guests: '', service: 'First', first_time: 'yes' })).toEqual({ service: 'First', first_time: true });
  });
});
