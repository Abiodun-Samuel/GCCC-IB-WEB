import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { CONTROL_CELL, CONTROL_SQUARE_SM } from '../controlSize';
import { DatePicker } from './DatePicker';

/** A picker that keeps its own value, as a form does. */
function Controlled({ onChange, initial = null }) {
  const [value, setValue] = useState(initial);
  return (
    <DatePicker
      label="Date reached"
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

/** The day, month and year segments, as shown (UK order). */
const segments = () => within(screen.getByRole('group', { name: 'Date reached' })).getAllByRole('spinbutton');

describe('DatePicker', () => {
  test('shows its label and the chosen date, day first', () => {
    render(<DatePicker label="Date reached" value="2026-12-02" onChange={() => {}} />);

    expect(segments().map((segment) => segment.textContent)).toEqual(['02', '12', '2026']);
  });

  test('reports a typed date as YYYY-MM-DD', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Controlled onChange={onChange} />);

    await user.click(segments()[0]);
    await user.keyboard('05112026');

    expect(onChange).toHaveBeenLastCalledWith('2026-11-05');
  });

  test('an optional date is cleared with its button, and says what it is for (round C2)', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<DatePicker label="Date reached" value="2026-12-02" onChange={onChange} optional hint="Leave it empty if unsure." />);

    expect(screen.getByRole('group', { name: 'Date reached (optional)' })).toHaveAccessibleDescription(
      // react-aria starts it with the chosen date.
      expect.stringContaining('Leave it empty if unsure.'),
    );
    await user.click(screen.getByRole('button', { name: 'Clear Date reached' }));
    expect(onChange).toHaveBeenLastCalledWith(null);

    rerender(<DatePicker label="Date reached" value={null} onChange={onChange} optional />);
    expect(screen.queryByRole('button', { name: 'Clear Date reached' })).not.toBeInTheDocument();
    rerender(<DatePicker label="Date reached" value="2026-12-02" onChange={onChange} />);
    expect(screen.queryByRole('button', { name: 'Clear Date reached' })).not.toBeInTheDocument();
  });

  test('shows its error and links it to the field', () => {
    render(
      <DatePicker
        label="Date reached"
        value="2026-12-05"
        maxValue="2026-12-02"
        onChange={() => {}}
        error="The date reached can't be in the future."
      />,
    );

    const group = screen.getByRole('group', { name: 'Date reached' });
    expect(screen.getByText('The date reached can\'t be in the future.')).toBeVisible();
    expect(group).toHaveAccessibleDescription(/can't be in the future/);
  });

  test('opens the calendar from its button and picks a day with the keyboard', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<DatePicker label="Date reached" value="2026-12-02" onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: /calendar/i }));
    const calendar = await screen.findByRole('dialog');
    expect(within(calendar).getByRole('grid')).toBeInTheDocument();

    await user.keyboard('{ArrowLeft}{Enter}');

    expect(onChange).toHaveBeenLastCalledWith('2026-12-01');
  });

  test('won\'t pick a day after maxValue in the calendar', async () => {
    const user = userEvent.setup();
    render(<DatePicker label="Date reached" value="2026-12-02" maxValue="2026-12-02" onChange={() => {}} />);

    await user.click(screen.getByRole('button', { name: /calendar/i }));
    const calendar = await screen.findByRole('dialog');

    expect(within(calendar).getByRole('button', { name: /(^|\s)3 December 2026/ })).toHaveAttribute('aria-disabled', 'true');
  });

  test('on touch its buttons overlap the field’s border, so the field stays a control’s height beside the others', () => {
    render(<DatePicker label="Date reached" value={null} onChange={() => {}} />);

    const calendar = within(screen.getByRole('group', { name: 'Date reached' })).getByRole('button');
    expect(calendar).toHaveClass(...CONTROL_SQUARE_SM.split(' '), 'pointer-coarse:-my-px');
  });

  test('its days are sized so a week fits the smallest phone', async () => {
    const user = userEvent.setup();
    render(<DatePicker label="Date reached" value="2026-12-03" onChange={() => {}} />);

    await user.click(screen.getByRole('button', { name: /calendar/i }));
    const day = within(await screen.findByRole('dialog')).getByRole('button', { name: /(^|\s)3 December 2026/ });
    expect(day).toHaveClass(...CONTROL_CELL.split(' '));
  });
});
