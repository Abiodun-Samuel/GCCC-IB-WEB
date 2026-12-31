import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { CONTROL_HEIGHT } from '../controlSize';
import { SearchInput } from './SearchInput';

const setup = (props = {}) => {
  const onSearch = vi.fn();
  render(<SearchInput label="Search accounts" onSearch={onSearch} {...props} />);
  return { onSearch, user: userEvent.setup(), field: screen.getByLabelText('Search accounts') };
};

describe('SearchInput', () => {
  test('typing does nothing until Search is pressed', async () => {
    const { onSearch, user, field } = setup();
    await user.type(field, 'ada');
    expect(onSearch).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(onSearch).toHaveBeenCalledExactlyOnceWith('ada');
  });

  test('Enter searches too', async () => {
    const { onSearch, user, field } = setup();
    await user.type(field, 'ada{Enter}');
    expect(onSearch).toHaveBeenCalledExactlyOnceWith('ada');
  });

  test('only spaces counts as an empty search; the text is trimmed', async () => {
    const { onSearch, user, field } = setup();
    await user.type(field, '   {Enter}');
    expect(onSearch).toHaveBeenLastCalledWith('');
    await user.clear(field);
    await user.type(field, '  ada obi  {Enter}');
    expect(onSearch).toHaveBeenLastCalledWith('ada obi');
  });

  test('Clear empties the field and searches for everything; it shows only while there is text', async () => {
    const { onSearch, user, field } = setup({ defaultValue: 'ada' });
    await user.click(screen.getByRole('button', { name: 'Clear search' }));

    expect(field).toHaveValue('');
    expect(field).toHaveFocus();
    expect(onSearch).toHaveBeenCalledExactlyOnceWith('');
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
  });

  test('keeps room for Clear only while there is text, so the placeholder has the whole field', async () => {
    const { user, field } = setup({ placeholder: 'Name or phone number' });
    expect(field).not.toHaveClass('pr-10');
    expect(field).toHaveClass('text-ellipsis');

    await user.type(field, 'ada');
    expect(field).toHaveClass('pr-10', 'pointer-coarse:pr-11');
  });

  test('the field and the button are the same height', () => {
    setup();
    expect(screen.getByLabelText('Search accounts')).toHaveClass(CONTROL_HEIGHT.md);
    expect(screen.getByRole('button', { name: 'Search' })).toHaveClass(CONTROL_HEIGHT.md);
  });
});
