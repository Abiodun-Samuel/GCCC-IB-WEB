import { render } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { SocialIcon } from './SocialIcon';

describe('SocialIcon', () => {
  test.each(['facebook', 'instagram', 'youtube', 'x', 'tiktok', 'telegram', 'website'])('draws the %s mark as decoration', (network) => {
    const { container } = render(<SocialIcon network={network} className="size-5" />);
    const svg = container.querySelector('svg');

    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveClass('size-5');
  });

  test('draws nothing for a network it doesn’t know', () => {
    const { container } = render(<SocialIcon network="myspace" />);
    expect(container.firstChild).toBeNull();
  });
});
