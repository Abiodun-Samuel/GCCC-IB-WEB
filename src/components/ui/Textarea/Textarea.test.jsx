import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';
import { Textarea } from './Textarea';

describe('Textarea', () => {
  test('takes typing, several lines tall, with the fields\' look', async () => {
    render(<Textarea aria-label="Prayer request" />);

    const box = screen.getByRole('textbox', { name: 'Prayer request' });
    await userEvent.type(box, 'Line one{enter}Line two');

    expect(box).toHaveValue('Line one\nLine two');
    expect(box).toHaveAttribute('rows', '3');
  });

  test('marks itself invalid', () => {
    render(<Textarea aria-label="Note" invalid />);

    expect(screen.getByRole('textbox', { name: 'Note' })).toHaveAttribute('aria-invalid', 'true');
  });
});
