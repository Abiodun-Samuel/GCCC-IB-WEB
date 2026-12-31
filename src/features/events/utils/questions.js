import { z } from 'zod';

const YES_NO = Object.freeze([
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
]);

/** The options a yes-or-no or a choice question offers, as radio or select options. */
export const optionsOf = (question) =>
  question.type === 'yes_no' ? YES_NO : question.options.map((option) => ({ value: option, label: option }));

/** Each question's field, as checked before a registration is sent (the server checks again). */
export function answersSchema(questions) {
  return z.object(
    Object.fromEntries(
      questions.map((question) => {
        const limit = question.type === 'long_text' ? 2000 : 200;
        const words = z.string().trim().max(limit, `Keep it under ${limit.toLocaleString('en-GB')} characters.`);
        const field = question.required
          ? question.type === 'text' || question.type === 'long_text'
            ? words.min(1, 'Answer this question.')
            : z.string().min(1, 'Choose one.')
          : words.optional();
        return [question.key, field];
      }),
    ),
  );
}

/** The form's starting answers: empty for every question. */
export const blankAnswers = (questions) => Object.fromEntries(questions.map((question) => [question.key, '']));

/** The answers as the API takes them: yes or no as true or false, blanks left out. */
export function answersBody(questions, values) {
  const body = {};
  for (const question of questions) {
    const value = values[question.key];
    if (value === undefined || value === '') continue;
    body[question.key] = question.type === 'yes_no' ? value === 'yes' : String(value).trim();
  }
  return body;
}
