import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { Checkbox } from './Checkbox';

describe('Checkbox', () => {
  test('toggles with Space and reports true or false', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(
      <Checkbox isSelected={false} onChange={onChange}>
        They agreed to be contacted
      </Checkbox>,
    );

    await user.tab();
    expect(screen.getByRole('checkbox', { name: 'They agreed to be contacted' })).toHaveFocus();
    await user.keyboard(' ');
    expect(onChange).toHaveBeenLastCalledWith(true);

    rerender(
      <Checkbox isSelected onChange={onChange}>
        They agreed to be contacted
      </Checkbox>,
    );
    expect(screen.getByRole('checkbox')).toBeChecked();
    await user.keyboard(' ');
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  test('shows its error and links it to the box', () => {
    render(
      <Checkbox isSelected={false} onChange={() => {}} error="Confirm they agreed to be contacted.">
        They agreed to be contacted
      </Checkbox>,
    );

    const box = screen.getByRole('checkbox', { name: 'They agreed to be contacted' });
    expect(box).toHaveAccessibleDescription('Confirm they agreed to be contacted.');
    expect(box).toBeInvalid();
  });
});
