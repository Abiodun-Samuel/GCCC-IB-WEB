import { render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { describe, expect, test } from 'vitest';
import { NameFields } from './NameFields';

function Form({ autoComplete, errors = {} }) {
  const { register } = useForm({ defaultValues: { first_name: '', last_name: '' } });
  return <NameFields register={register} errors={errors} autoComplete={autoComplete} />;
}

describe('NameFields', () => {
  test('asks for a first and a last name, side by side from 640px', () => {
    const { container } = render(<Form autoComplete />);
    expect(screen.getByLabelText('First name')).toHaveAttribute('autocomplete', 'given-name');
    expect(screen.getByLabelText('Last name')).toHaveAttribute('autocomplete', 'family-name');
    expect(container.firstChild).toHaveClass('grid', 'sm:grid-cols-2');
  });

  test('for someone else’s name, the browser doesn’t fill in yours', () => {
    render(<Form autoComplete={false} />);
    expect(screen.getByLabelText('First name')).toHaveAttribute('autocomplete', 'off');
    expect(screen.getByLabelText('Last name')).toHaveAttribute('autocomplete', 'off');
  });

  test('shows each field’s error under it', () => {
    render(<Form errors={{ first_name: { message: 'Enter their first name.' }, last_name: { message: 'Enter their last name.' } }} />);
    expect(screen.getByLabelText('First name')).toHaveAccessibleDescription('Enter their first name.');
    expect(screen.getByLabelText('Last name')).toHaveAccessibleDescription('Enter their last name.');
  });
});
