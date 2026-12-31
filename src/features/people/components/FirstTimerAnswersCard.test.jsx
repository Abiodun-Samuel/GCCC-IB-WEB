import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { FirstTimerAnswersCard } from './FirstTimerAnswersCard';

const NONE = {
  occupation: null,
  student: null,
  born_again: null,
  heard_about: null,
  invited_by: null,
  visit_date: null,
  service_feedback: null,
  prayer_request: null,
  membership_interest: null,
  whatsapp_group: null,
};

describe('FirstTimerAnswersCard', () => {
  test('lists only the answers given, in words', () => {
    render(
      <FirstTimerAnswersCard
        answers={{
          ...NONE,
          student: false,
          born_again: 'not_sure',
          visit_date: '2026-12-06',
          prayer_request: 'My exams',
        }}
      />,
    );

    const card = screen.getByRole('region', { name: 'First-timer answers' });
    // The birthday is on the person now (2F item 5), shown in their summary.
    expect(card).not.toHaveTextContent('Date of birth');
    expect(card).toHaveTextContent('Are you a student?No');
    expect(card).toHaveTextContent('Are you born again?Not sure');
    expect(card).toHaveTextContent('Date of visit6 Dec 2026');
    expect(card).toHaveTextContent('Prayer requestMy exams');
    expect(card).not.toHaveTextContent('Occupation');
  });

  test('lists the church’s own questions after the built-in ones (2D item 4)', () => {
    render(
      <FirstTimerAnswersCard
        answers={{
          ...NONE,
          prayer_request: 'My exams',
          custom: [
            { label: 'Which service did you attend?', answer: 'First' },
            { label: 'Do you play an instrument?', answer: 'No' },
          ],
        }}
      />,
    );

    const terms = screen.getAllByRole('term').map((term) => term.textContent);
    expect(terms).toEqual(['Prayer request', 'Which service did you attend?', 'Do you play an instrument?']);
    expect(screen.getByRole('region', { name: 'First-timer answers' })).toHaveTextContent(
      'Which service did you attend?First',
    );
  });

  test('says when nothing was answered', () => {
    render(<FirstTimerAnswersCard answers={{ ...NONE, custom: [] }} />);

    expect(screen.getByText('They didn’t answer any of the other questions.')).toBeInTheDocument();
  });
});
