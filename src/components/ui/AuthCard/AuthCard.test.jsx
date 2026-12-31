import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { AuthCard } from './AuthCard';

describe('AuthCard', () => {
  test('is a card with the page heading, a line under it, the content and a footer', () => {
    const { container } = render(
      <AuthCard title="Welcome back" description="Sign in to continue." footer={<a href="/help">Need help?</a>}>
        <form aria-label="Sign in" />
      </AuthCard>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Welcome back' })).toHaveClass('text-title', 'font-bold');
    expect(screen.getByText('Sign in to continue.')).toHaveClass('text-ui', 'text-ink-muted');
    expect(screen.getByRole('form', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Need help?' }).parentElement).toHaveClass('text-center');
    expect(container.firstChild).toHaveClass('rounded-control', 'border', 'border-line', 'bg-surface');
    expect(document.title).toBe('Welcome back | GCCC Ibadan');
  });

  test('a wide card says so, for the public layout to widen around it (the first-timer form)', () => {
    const { container, rerender } = render(<AuthCard title="Form">x</AuthCard>);
    expect(container.firstChild).not.toHaveAttribute('data-width');

    rerender(<AuthCard title="Form" width="wide">x</AuthCard>);
    expect(container.firstChild).toHaveAttribute('data-width', 'wide');
  });

  test('the description and footer are optional', () => {
    render(<AuthCard title="Request sent">Done.</AuthCard>);
    expect(screen.getByRole('heading', { level: 1, name: 'Request sent' })).toBeInTheDocument();
    expect(screen.getByText('Done.')).toBeInTheDocument();
  });
});
