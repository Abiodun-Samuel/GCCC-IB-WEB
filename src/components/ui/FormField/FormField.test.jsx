import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { CONTROL_HEIGHT, TOUCH_HEIGHT } from '../controlSize';
import { Input } from '../Input/Input';
import { FormField } from './FormField';

describe('FormField with Input', () => {
  test('links the label, hint and input', () => {
    render(
      <FormField label="Email" hint="We'll send the invite here.">
        {(field) => <Input id={field.inputId} aria-describedby={field.describedBy} />}
      </FormField>,
    );
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAccessibleDescription("We'll send the invite here.");
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  test('shows the error, marks the input invalid and links them', () => {
    render(
      <FormField label="Email" error="Enter a valid email address." required>
        {(field) => <Input id={field.inputId} aria-describedby={field.describedBy} invalid={field.invalid} />}
      </FormField>,
    );
    const input = screen.getByLabelText(/Email/);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Enter a valid email address.');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email address.');
  });

  test('inputs take a control’s height, and 16px text on touch screens so iOS does not zoom', () => {
    render(<Input aria-label="Name" />);
    expect(screen.getByLabelText('Name')).toHaveClass(
      CONTROL_HEIGHT.md,
      'text-control',
      TOUCH_HEIGHT,
      'pointer-coarse:text-base',
    );
  });

  test('inputs take Nurvimo’s field look on the theme tokens', () => {
    render(<Input aria-label="Name" />);
    const input = screen.getByLabelText('Name');
    expect(input).toHaveClass(
      'rounded-control',
      'border',
      'border-line',
      'hover:border-line-strong',
      'bg-surface',
      'text-control',
      'text-ink',
      // Focus shows as the border turning the focus colour (3:1 against the field), no ring.
      'focus:border-focus',
    );
    expect(input.className).not.toMatch(/ring/);
  });

  test('an invalid input has a red border, and its error is in the danger text colour', () => {
    render(
      <FormField label="Email" error="Enter a valid email address.">
        {(field) => <Input id={field.inputId} aria-describedby={field.describedBy} invalid={field.invalid} />}
      </FormField>,
    );
    expect(screen.getByLabelText('Email')).toHaveClass('border-danger-solid');
    expect(screen.getByRole('alert')).toHaveClass('text-danger-ink', 'text-caption');
    expect(screen.getByText('Email')).toHaveClass('text-ink');
  });

  test('an invalid input still shows focus: the red border thickens when it has focus', () => {
    render(<Input aria-label="Email" invalid />);
    // The border stays red on focus, so a 1px red ring joins it (2px in all).
    expect(screen.getByLabelText('Email')).toHaveClass('focus:ring-1', 'focus:ring-danger-solid');
  });
});
