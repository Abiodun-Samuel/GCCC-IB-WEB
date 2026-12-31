import { render, screen } from '@testing-library/react';
import { CalendarClock } from 'lucide-react';
import { describe, expect, test } from 'vitest';
import { Panel } from './Panel';

describe('Panel', () => {
  test('is a region named by its title, with a description, an aside and a footer', () => {
    render(
      <Panel icon={CalendarClock} title="Waiting for approval" description="People who asked to join." aside={<a href="/r">All requests</a>} footer={<p>Footer</p>}>
        <p>Body</p>
      </Panel>,
    );
    const region = screen.getByRole('region', { name: 'Waiting for approval' });
    expect(screen.getByRole('heading', { level: 2, name: 'Waiting for approval' })).toBeInTheDocument();
    expect(region).toHaveTextContent('People who asked to join.');
    expect(region).toHaveTextContent('Body');
    expect(region).toHaveTextContent('Footer');
    expect(screen.getByRole('link', { name: 'All requests' })).toBeInTheDocument();
  });

  test('light is a bordered card; feature is the dark panel with the blue glow', () => {
    const { rerender } = render(<Panel icon={CalendarClock} title="T" description="d">x</Panel>);
    expect(screen.getByRole('region', { name: 'T' })).toHaveClass('border-line', 'bg-surface');

    rerender(<Panel icon={CalendarClock} title="T" description="d" tone="feature">x</Panel>);
    const feature = screen.getByRole('region', { name: 'T' });
    expect(feature).toHaveClass('bg-feature', 'text-on-feature');
    expect(feature.querySelector('[data-glow]')).not.toBeNull();
  });

  test('its icon is the brand circle, hidden on phones (one round title icon, design A)', () => {
    render(<Panel icon={CalendarClock} title="T">x</Panel>);
    const icon = screen.getByRole('region', { name: 'T' }).querySelector('svg').parentElement;
    expect(icon).toHaveClass('rounded-full', 'bg-primary-100', 'hidden', 'sm:inline-flex');
  });

  test('takes a className onto its region', () => {
    render(<Panel icon={CalendarClock} title="T" className="xl:col-span-2">x</Panel>);
    expect(screen.getByRole('region', { name: 'T' })).toHaveClass('xl:col-span-2', 'rounded-control');
  });

  test('a description keeps 16rem beside the aside, which wraps below it on a phone rather than squeezing the words', () => {
    const { rerender } = render(
      <Panel icon={CalendarClock} title="Journey" description="Where Ada is on the way to becoming a member." aside={<span>Stage 1 of 7</span>}>
        x
      </Panel>,
    );
    const words = screen.getByRole('heading', { level: 2, name: 'Journey' }).parentElement;
    expect(words.parentElement).toHaveClass('flex-wrap');
    expect(words).toHaveClass('grow', 'basis-64');

    // A title alone stays beside its button: a short word never squeezes.
    rerender(
      <Panel icon={CalendarClock} title="Visits" aside={<button type="button">Record a visit</button>}>
        x
      </Panel>,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Visits' }).parentElement).not.toHaveClass('basis-64');
  });
});
