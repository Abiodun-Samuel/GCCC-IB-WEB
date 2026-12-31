import { render, screen } from '@testing-library/react';
import { Mail } from 'lucide-react';
import { describe, expect, test } from 'vitest';
import { InfoRow } from './InfoRow';

describe('InfoRow', () => {
  test('is a term and its value in a details list, the icon hidden', () => {
    const { container } = render(
      <dl>
        <InfoRow icon={Mail} term="Email">
          ada@example.com
        </InfoRow>
      </dl>,
    );

    expect(screen.getByRole('term')).toHaveTextContent('Email');
    expect(screen.getByRole('definition')).toHaveTextContent('ada@example.com');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  test('is valid list markup: a div holding just the term and the value, so screen readers pair them', () => {
    const { container } = render(
      <dl>
        <InfoRow icon={Mail} term="Email">
          ada@example.com
        </InfoRow>
      </dl>,
    );

    const group = container.querySelector('dl').firstElementChild;
    expect(group.tagName).toBe('DIV');
    expect([...group.children].map((child) => child.tagName)).toEqual(['DT', 'DD']);
  });

  test('the chip look puts the icon on a small tinted square, still inside the term', () => {
    const { container } = render(
      <dl>
        <InfoRow icon={Mail} term="Email" variant="chip">
          ada@example.com
        </InfoRow>
      </dl>,
    );

    const group = container.querySelector('dl').firstElementChild;
    expect([...group.children].map((child) => child.tagName)).toEqual(['DT', 'DD']);
    const chip = screen.getByRole('term').querySelector('span[aria-hidden="true"]');
    expect(chip).toHaveClass('size-8', 'rounded-inner', 'bg-accent-soft', 'text-accent');
    expect(chip.querySelector('svg')).not.toBeNull();
    expect(screen.getByRole('term')).toHaveTextContent('Email');
  });

  test('the feature look is for the dark banner', () => {
    render(
      <dl>
        <InfoRow icon={Mail} term="Email" variant="feature">
          ada@example.com
        </InfoRow>
      </dl>,
    );

    expect(screen.getByRole('term').querySelector('span[aria-hidden="true"]')).toHaveClass('bg-on-feature/10', 'text-primary-300');
    expect(screen.getByRole('term')).toHaveClass('text-on-feature-muted');
    expect(screen.getByRole('definition')).toHaveClass('text-on-feature', 'wrap-break-word');
  });
});
