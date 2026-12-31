import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, test } from 'vitest';
import { RadioGroup } from './RadioGroup';

const GENDERS = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
];

function Controlled() {
  const [value, setValue] = useState('female');
  return <RadioGroup label="Gender" options={GENDERS} value={value} onChange={setValue} />;
}

describe('RadioGroup', () => {
  test('is a labelled group, and arrow keys move the choice', async () => {
    render(<Controlled />);
    expect(screen.getByRole('radiogroup', { name: 'Gender' })).toBeInTheDocument();
    const female = screen.getByRole('radio', { name: 'Female' });
    expect(female).toBeChecked();

    await userEvent.click(female);
    await userEvent.keyboard('{ArrowDown}');

    expect(screen.getByRole('radio', { name: 'Male' })).toBeChecked();
  });

  test('draws a small circle: 16px with a 1.5px ring and an 8px dot (2C item 11)', () => {
    render(<Controlled />);
    const circle = screen
      .getByRole('radio', { name: 'Female' })
      .closest('label')
      .querySelector('[aria-hidden="true"]');

    expect(circle).toHaveClass('size-4', 'ring-[1.5px]');
    // A label that wraps mustn't squash it.
    expect(circle).toHaveClass('shrink-0');
    expect(circle.firstChild).toHaveClass('size-2');
  });

  test('shows an error', () => {
    render(
      <RadioGroup label="Gender" options={GENDERS} value={null} onChange={() => {}} error="Choose one." />,
    );
    expect(screen.getByText('Choose one.')).toBeInTheDocument();
  });

  test('an error has the same icon as other field errors', () => {
    render(
      <RadioGroup label="Gender" options={GENDERS} value={null} onChange={() => {}} error="Choose one." />,
    );
    expect(screen.getByText('Choose one.').querySelector('svg')).not.toBeNull();
  });

  test('options are bordered tiles that turn to the accent when chosen', () => {
    render(<Controlled />);
    const tile = screen.getByRole('radio', { name: 'Female' }).closest('label');
    expect(tile).toHaveClass(
      'border-line',
      'hover:border-line-strong',
      'data-[selected]:border-accent',
      'data-[selected]:bg-accent-soft',
    );
  });

  test('a row of options wraps onto the next line on a narrow screen rather than scrolling sideways', () => {
    render(<Controlled />);
    const row = screen.getByRole('radio', { name: 'Female' }).closest('label').parentElement;
    expect(row).toHaveClass('flex-wrap');
  });
});
