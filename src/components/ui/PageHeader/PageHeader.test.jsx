import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, test } from 'vitest';
import { UsersRound } from 'lucide-react';
import { PageHeader } from './PageHeader';

describe('PageHeader', () => {
  test('has the page heading and sets the tab title', () => {
    render(<PageHeader title="Accounts" description="Everyone in your church." />);
    expect(screen.getByRole('heading', { level: 1, name: 'Accounts' })).toBeInTheDocument();
    expect(screen.getByText('Everyone in your church.')).toBeInTheDocument();
    expect(document.title).toBe('Accounts | GCCC Ibadan');
  });

  test('offers a way back to the list it was opened from (2C item 14)', () => {
    render(
      <MemoryRouter>
        <PageHeader title="Ada Okafor" back={{ to: '/dashboard/first-timers?source=form', label: 'First timers' }} />
      </MemoryRouter>,
    );

    const back = screen.getByRole('link', { name: 'Back to First timers' });
    expect(back).toHaveAttribute('href', '/dashboard/first-timers?source=form');
    expect(back).toHaveTextContent('First timers');
  });

  test('has no back link unless given one', () => {
    render(<PageHeader title="Teams" />);
    expect(screen.queryByRole('link')).toBeNull();
  });

  test('a page opened after the first one moves focus to its heading', () => {
    const { unmount } = render(<PageHeader title="First" />);
    unmount();
    render(<PageHeader title="Second" />);
    expect(screen.getByRole('heading', { name: 'Second' })).toHaveFocus();
  });

  test('shows an icon medallion (on phones too), the title and the description; actions sit beside them, or wrap below (2D item 7)', () => {
    const { container } = render(
      <PageHeader title="Teams" description="Groups of workers." icon={UsersRound} actions={<button type="button">Add a team</button>} />,
    );
    const medallion = container.querySelector('[aria-hidden="true"]');
    expect(medallion).toHaveClass('size-11');
    expect(medallion).not.toHaveClass('hidden');
    expect(screen.getByRole('heading', { level: 1, name: 'Teams' })).toHaveClass('text-title');
    expect(screen.getByText('Groups of workers.')).toHaveClass('text-ui', 'text-ink-muted');
    // The title keeps 16rem; actions that don't fit beside it wrap onto the next line rather than squeeze it.
    const actions = screen.getByRole('button', { name: 'Add a team' }).parentElement;
    expect(actions.parentElement).toHaveClass('flex-wrap');
    expect(actions.parentElement.firstChild).toHaveClass('min-w-64', 'flex-1');
    expect(actions).not.toHaveClass('shrink-0');
  });

  test('shows an icon medallion only when given one, with a rule under the header', () => {
    const { container, rerender } = render(<PageHeader title="Teams" />);
    expect(container.querySelector('svg')).toBeNull();
    expect(container.firstChild).toHaveClass('border-b', 'border-line');

    rerender(<PageHeader title="Teams" icon={UsersRound} />);
    expect(container.querySelector('[aria-hidden="true"] svg')).not.toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: 'Teams' })).toHaveClass('text-ink', 'font-bold');
  });
});
