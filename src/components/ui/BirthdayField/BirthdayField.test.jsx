import { render, screen, within } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { describe, expect, test } from 'vitest';
import { BirthdayField } from './BirthdayField';

function Form({ withYear = false }) {
  const { control } = useForm({ defaultValues: { birth_day: '7', birth_month: '3', birth_year: '' } });
  return <BirthdayField control={control} label="Date of birth" withYear={withYear} optional />;
}

describe('BirthdayField', () => {
  test('is a named group with a day and a month', () => {
    render(<Form />);

    const group = screen.getByRole('group', { name: 'Date of birth (optional)' });
    expect(within(group).getByRole('button', { name: /Day/ })).toHaveTextContent('7');
    expect(within(group).getByRole('button', { name: /Month/ })).toHaveTextContent('March');
    expect(within(group).queryByRole('button', { name: /Year/ })).not.toBeInTheDocument();
  });

  test('can also ask for the year, which may stay empty', () => {
    render(<Form withYear />);

    expect(screen.getByRole('button', { name: /Year/ })).toBeInTheDocument();
  });
});
