import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Alert } from './Alert';

describe('Alert', () => {
  test('an error is announced as an alert, with words not just colour', () => {
    render(<Alert variant="error" title="Couldn't save">The email is taken.</Alert>);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent("Couldn't save");
    expect(alert).toHaveTextContent('The email is taken.');
  });

  test('other variants are polite status messages', () => {
    render(<Alert variant="success">Saved.</Alert>);
    expect(screen.getByRole('status')).toHaveTextContent('Saved.');
  });
});

describe('Alert look and action', () => {
  test('is a bordered soft box in its tone', () => {
    render(<Alert variant="warning">Careful.</Alert>);
    expect(screen.getByRole('status')).toHaveClass('rounded-control', 'border', 'border-warning-line', 'bg-warning-soft');
  });

  test.each([
    ['success', 'success'],
    ['warning', 'warning'],
    ['error', 'danger'],
    ['info', 'info'],
  ])('%s is a soft box: tinted background and border, coloured text, small type', (variant, tone) => {
    render(<Alert variant={variant} title="Saved">Your changes are in.</Alert>);
    const box = screen.getByRole(variant === 'error' ? 'alert' : 'status');
    expect(box).toHaveClass('rounded-control', 'border', `border-${tone}-line`, `bg-${tone}-soft`, `text-${tone}-ink`, 'px-3.5', 'py-2.5');
    expect(screen.getByText('Saved')).toHaveClass('text-ui', 'font-medium');
    expect(screen.getByText('Your changes are in.')).toHaveClass('text-caption');
    expect(box.querySelector('svg')).toHaveClass('size-4', `text-${tone}-solid`);
  });

  test('can carry an action, such as Try again', () => {
    render(
      <Alert variant="error" title="We couldn't load your numbers." action={<button type="button">Try again</button>}>
        Check your connection.
      </Alert>,
    );
    expect(screen.getByRole('alert')).toContainElement(screen.getByRole('button', { name: 'Try again' }));
  });
});
