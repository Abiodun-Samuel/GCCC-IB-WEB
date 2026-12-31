import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, test } from 'vitest';
import { RecipientChips } from './RecipientChips';

const PEOPLE = [
  { id: '1', name: 'Ada Obi' },
  { id: '2', name: 'ben@example.com', detail: 'Ben Eze', problem: 'Asked for no more emails' },
  { id: '3', name: 'Chi Udo', has_email: false },
];

function Chosen() {
  const [people, setPeople] = useState(PEOPLE);
  return <RecipientChips label="Chosen" recipients={people} onRemove={(id) => setPeople(people.filter((person) => person.id !== id))} />;
}

test('names each person, whose an address is, and why they won’t get it', () => {
  render(<Chosen />);

  const list = screen.getByRole('list', { name: 'Chosen' });
  expect(within(list).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Ada Obi', 'ben@example.comBen EzeAsked for no more emails', 'Chi UdoNo email address']);
  expect(screen.getByText('3 people')).toBeInTheDocument();
});

test('taking someone off moves the keyboard to the next remove button, or the one before', async () => {
  const user = userEvent.setup();
  render(<Chosen />);

  await user.click(screen.getByRole('button', { name: 'Remove ben@example.com' }));
  expect(screen.getByRole('button', { name: 'Remove Chi Udo' })).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(screen.getByRole('button', { name: 'Remove Ada Obi' })).toHaveFocus();
});
