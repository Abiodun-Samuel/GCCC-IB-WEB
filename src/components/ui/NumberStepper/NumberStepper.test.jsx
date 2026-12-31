import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { NumberStepper } from './NumberStepper';

/** A stepper that keeps its own value, as a form does. */
function Controlled({ onChange = () => {}, initial = 0, ...props }) {
  const [value, setValue] = useState(initial);
  return (
    <NumberStepper
      label="Men"
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
      {...props}
    />
  );
}

describe('NumberStepper', () => {
  test('shows its label and value, with a button either side named for the field', () => {
    render(<Controlled initial={12} />);

    expect(screen.getByRole('textbox', { name: 'Men' })).toHaveValue('12');
    expect(screen.getByRole('button', { name: 'Decrease Men' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Increase Men' })).toBeInTheDocument();
  });

  test('the buttons step by one, never below the least', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Controlled initial={1} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: 'Increase Men' }));
    expect(onChange).toHaveBeenLastCalledWith(2);
    await user.click(screen.getByRole('button', { name: 'Decrease Men' }));
    await user.click(screen.getByRole('button', { name: 'Decrease Men' }));
    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(screen.getByRole('button', { name: 'Decrease Men' })).toBeDisabled();
  });

  test('takes a typed number, and the arrow keys step it', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Controlled onChange={onChange} />);

    const field = screen.getByRole('textbox', { name: 'Men' });
    await user.clear(field);
    await user.type(field, '120');
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith(120);
    await user.click(field);
    await user.keyboard('{ArrowUp}');
    expect(onChange).toHaveBeenLastCalledWith(121);
  });

  test('scrolling the page over the field leaves its number alone', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Controlled initial={120} onChange={onChange} />);

    const field = screen.getByRole('textbox', { name: 'Men' });
    await user.click(field);
    fireEvent.wheel(field, { deltaY: 100 });
    expect(onChange).not.toHaveBeenCalled();
    expect(field).toHaveValue('120');
  });

  test('an emptied optional field reports null', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Controlled initial={5} optional label="Online" onChange={onChange} />);

    expect(screen.getByText('(optional)')).toBeInTheDocument();
    await user.clear(screen.getByRole('textbox', { name: /Online/ }));
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  test('shows its hint, and an error tied to the field', () => {
    render(<NumberStepper label="First timers" value={9} onChange={() => {}} hint="Among those counted" error="Too many." />);

    const field = screen.getByRole('textbox', { name: 'First timers' });
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription(/Among those counted/);
    expect(screen.getByText('Too many.')).toBeInTheDocument();
  });
});
