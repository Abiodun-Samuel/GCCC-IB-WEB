import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { Switch } from './Switch';

describe('Switch', () => {
  test('is a switch that toggles', async () => {
    const onChange = vi.fn();
    render(<Switch label="Receives new first timers" isSelected={false} onChange={onChange} />);
    const control = screen.getByRole('switch', { name: 'Receives new first timers' });
    expect(control).not.toBeChecked();

    await userEvent.click(control);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  test('its track fills with the action colour when on', () => {
    render(<Switch label="Receives new first timers" isSelected onChange={() => {}} />);
    const track = screen.getByRole('switch', { name: 'Receives new first timers' }).closest('label').querySelector('[aria-hidden="true"]');
    expect(track).toHaveClass('bg-line-strong', 'group-data-[selected]:bg-action');
  });

  test('a description under it describes the switch, without lengthening its name', () => {
    render(<Switch label="Published" description="Everyone signed in sees it." isSelected onChange={() => {}} />);
    const control = screen.getByRole('switch', { name: 'Published' });
    expect(control).toHaveAccessibleDescription('Everyone signed in sees it.');
  });

});
