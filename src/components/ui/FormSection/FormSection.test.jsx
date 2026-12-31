import { render, screen } from '@testing-library/react';
import { MapPin } from 'lucide-react';
import { describe, expect, test } from 'vitest';
import { FormSection } from './FormSection';

describe('FormSection', () => {
  test('groups its fields under a named fieldset, with an optional line under the title', () => {
    render(
      <FormSection title="Address" description="Where to find them." icon={MapPin}>
        <label>
          Street address
          <input />
        </label>
      </FormSection>,
    );

    const group = screen.getByRole('group', { name: 'Address' });
    expect(group).toContainElement(screen.getByLabelText('Street address'));
    expect(screen.getByText('Where to find them.')).toBeInTheDocument();
  });

  test('its icon is the brand circle by its title (one round title icon, design A)', () => {
    const { container } = render(<FormSection title="Address" icon={MapPin}>x</FormSection>);
    expect(container.querySelector('svg').parentElement).toHaveClass('rounded-full', 'bg-primary-100');
  });

  test('lays its fields out in one, two or three columns', () => {
    const { container, rerender } = render(<FormSection title="One" columns={1}>x</FormSection>);
    expect(container.querySelector('[data-fields]')).not.toHaveClass('sm:grid-cols-2');

    rerender(<FormSection title="Two">x</FormSection>);
    expect(container.querySelector('[data-fields]')).toHaveClass('sm:grid-cols-2');

    rerender(<FormSection title="Three" columns={3}>x</FormSection>);
    expect(container.querySelector('[data-fields]')).toHaveClass('sm:grid-cols-2', 'xl:grid-cols-3');
  });
});
