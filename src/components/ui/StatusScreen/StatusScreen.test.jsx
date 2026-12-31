import { render, screen } from '@testing-library/react';
import { TriangleAlert } from 'lucide-react';
import { describe, expect, test } from 'vitest';
import { Button } from '../Button/Button';
import { StatusScreen } from './StatusScreen';

describe('StatusScreen', () => {
  test('centres one card on the screen, across and down, at every width', () => {
    render(<StatusScreen icon={TriangleAlert} title="We couldn’t load your account" />);

    expect(screen.getByRole('main')).toHaveClass('grid', 'min-h-dvh', 'place-items-center');
    expect(screen.getByTestId('status-card')).toHaveClass('text-center', 'rounded-control', 'border', 'bg-surface');
  });

  test('shows GCCC Ibadan’s logo, the icon, the heading, the message, a note and the actions', () => {
    render(
      <StatusScreen
        icon={TriangleAlert}
        title="We couldn’t load your account"
        description="Something went wrong on our side."
        note="Reference: REQ-1"
      >
        <Button>Try again</Button>
      </StatusScreen>,
    );

    expect(screen.getByRole('img', { name: 'GCCC Ibadan logo' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'We couldn’t load your account' })).toBeInTheDocument();
    expect(screen.getByText('Something went wrong on our side.')).toBeInTheDocument();
    expect(screen.getByText('Reference: REQ-1')).toHaveClass('text-caption');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.getByTestId('status-card').querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  test('names the browser tab after the heading', () => {
    render(<StatusScreen icon={TriangleAlert} title="Page not found" />);

    expect(document.title).toContain('Page not found');
  });
});
