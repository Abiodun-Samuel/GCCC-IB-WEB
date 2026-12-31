import { render, screen } from '@testing-library/react';
import { CircleCheck, HandHeart, TriangleAlert } from 'lucide-react';
import { describe, expect, test } from 'vitest';
import { StatusStrip } from './StatusStrip';

describe('StatusStrip', () => {
  test('with a label it is a region named by it, with the tone’s edge', () => {
    render(
      <StatusStrip label="Welcome" tone="warning" icon={HandHeart} title="Not welcomed yet">
        Send it from your phone.
      </StatusStrip>,
    );
    const strip = screen.getByRole('region', { name: 'Welcome' });
    expect(strip).toHaveClass('border-l-4', 'border-l-warning-solid');
    expect(strip).toHaveTextContent('Not welcomed yet');
    expect(strip).toHaveTextContent('Send it from your phone.');
  });

  test('without a label it is a status message; danger is an alert', () => {
    const { rerender } = render(<StatusStrip tone="success" icon={CircleCheck}>The scheduler last ran a minute ago.</StatusStrip>);
    expect(screen.getByRole('status')).toHaveTextContent('The scheduler last ran a minute ago.');
    expect(screen.queryByRole('region')).toBeNull();

    rerender(<StatusStrip tone="danger" icon={TriangleAlert} title="The last fetch stopped" />);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('border-l-danger-solid');
    expect(alert).toHaveTextContent('The last fetch stopped');
  });

  test('a title, words and an action wrap rather than squeeze', () => {
    render(
      <StatusStrip label="Welcome" tone="warning" icon={HandHeart} title="Not welcomed yet" action={<button type="button">WhatsApp</button>}>
        Then say you sent it.
      </StatusStrip>,
    );
    const words = screen.getByText('Not welcomed yet').parentElement;
    expect(words).toHaveClass('grow', 'basis-64', 'min-w-0');
    expect(words.parentElement).toHaveClass('flex-wrap');
    expect(words.parentElement).toContainElement(screen.getByRole('button', { name: 'WhatsApp' }));
  });

  test('its icon wears the tone; neutral has a grey edge', () => {
    const icon = (container) => container.querySelector('svg').parentElement;
    const { container, rerender } = render(<StatusStrip tone="success" icon={CircleCheck}>Done</StatusStrip>);
    expect(icon(container)).toHaveClass('bg-success-soft');

    rerender(<StatusStrip tone="info" icon={CircleCheck}>On its way</StatusStrip>);
    expect(icon(container)).toHaveClass('bg-info-soft');
    expect(screen.getByRole('status')).toHaveClass('border-l-info-solid');

    rerender(<StatusStrip icon={CircleCheck}>Quiet</StatusStrip>);
    expect(screen.getByRole('status')).toHaveClass('border-l-line-strong');
  });
});
