import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { describe, expect, test } from 'vitest';
import { CheckboxGroup } from './CheckboxGroup';

const DAYS = [
  { value: 'sun', label: 'Sunday', description: 'The main service' },
  { value: 'wed', label: 'Wednesday' },
];

function Controlled({ start = ['sun'], ...props }) {
  const [value, setValue] = useState(start);
  return (
    <>
      <CheckboxGroup label="Days" options={DAYS} value={value} onChange={setValue} {...props} />
      <output>{value.join(' ')}</output>
    </>
  );
}

describe('CheckboxGroup', () => {
  test('is a labelled group of boxes, whose value is the list of those ticked', async () => {
    const user = userEvent.setup();
    render(<Controlled />);
    expect(screen.getByRole('group', { name: 'Days' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Sunday' })).toBeChecked();

    await user.click(screen.getByRole('checkbox', { name: 'Wednesday' }));
    expect(screen.getByRole('status')).toHaveTextContent('sun wed');
    await user.tab({ shift: true });
    await user.keyboard(' ');
    expect(screen.getByRole('status')).toHaveTextContent('wed');
    expect(screen.getByRole('checkbox', { name: 'Sunday' })).not.toBeChecked();
  });

  test('a choice’s second line describes it, and isn’t part of its name', () => {
    render(<Controlled />);
    expect(screen.getByRole('checkbox', { name: 'Sunday' })).toHaveAccessibleDescription('The main service');
  });

  test('an error is linked to the boxes, and a form can focus the first', () => {
    const ref = createRef();
    render(<Controlled ref={ref} start={[]} error="Choose a day." />);
    expect(screen.getByRole('checkbox', { name: 'Wednesday' })).toHaveAccessibleDescription('Choose a day.');
    expect(screen.getByRole('checkbox', { name: 'Wednesday' })).toBeInvalid();
    ref.current.focus();
    expect(screen.getByRole('checkbox', { name: 'Sunday' })).toHaveFocus();
  });
});
