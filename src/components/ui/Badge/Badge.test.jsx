import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Card } from '../Card/Card';
import { Container } from '../Container/Container';
import { EmptyState } from '../EmptyState/EmptyState';
import { Badge } from './Badge';

describe('Badge and the simple layout pieces', () => {
  test('a badge always shows its words, in its tone', () => {
    render(<Badge tone="danger">Deactivated</Badge>);
    expect(screen.getByText('Deactivated')).toHaveClass('bg-danger-soft', 'text-danger-ink', 'rounded-full');
  });

  test.each([
    ['neutral', 'bg-surface-muted'],
    ['brand', 'bg-info-soft'],
    ['success', 'bg-success-soft'],
    ['warning', 'bg-warning-soft'],
  ])('the %s tone uses the theme tokens', (tone, background) => {
    render(<Badge tone={tone}>Label</Badge>);
    expect(screen.getByText('Label')).toHaveClass(background);
  });

  test('shows an icon beside the words when given one', () => {
    const Icon = (props) => <svg data-testid="badge-icon" {...props} />;
    render(<Badge tone="success" icon={Icon}>Active</Badge>);
    expect(screen.getByTestId('badge-icon')).toHaveClass('size-3');
    expect(screen.getByTestId('badge-icon')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  test.each([
    ['xs', 'h-5'],
    ['sm', 'h-6'],
    ['md', 'h-7'],
  ])('the %s size', (size, height) => {
    render(<Badge size={size}>Label</Badge>);
    expect(screen.getByText('Label')).toHaveClass(height);
  });

  test('an empty state says what to do', () => {
    render(<EmptyState title="No units yet" description="Add the first one." action={<a href="/new">Add a unit</a>} />);
    expect(screen.getByRole('heading', { name: 'No units yet' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add a unit' })).toBeInTheDocument();
  });

  test('card, container and skeleton render their content', () => {
    render(
      <Container>
        <Card>
          <Card.Header>Title</Card.Header>
          <Card.Body>Body</Card.Body>
        </Card>
      </Container>,
    );
    expect(screen.getByText('Title')).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
  });

  test('a card is a flat bordered surface', () => {
    render(<Card>Card</Card>);
    expect(screen.getByText('Card')).toHaveClass('rounded-control', 'border-line', 'bg-surface');
  });
});
