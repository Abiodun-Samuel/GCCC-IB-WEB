import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import AnimatedBackground, { BRAND } from './AnimatedBackground';

describe('the homepage’s animated background', () => {
  test('draws its faint grid in the page, not from a data: address the live site’s image rules refuse', () => {
    const { container } = render(<AnimatedBackground />);

    const pattern = container.querySelector('svg pattern');
    expect(pattern).toHaveAttribute('width', '80');
    expect(pattern).toHaveAttribute('height', '80');
    expect(pattern.querySelector('path')).toHaveAttribute('stroke', BRAND);
    expect(container.querySelector('svg rect')).toHaveAttribute('fill', `url('#${pattern.id}')`);
    expect(container.innerHTML).not.toContain('data:image');
  });

  test('every star, glow and dot that moves stops for someone who asks for less motion', () => {
    const { container } = render(<AnimatedBackground />);
    const moving = [...container.querySelectorAll('[style]')].filter((node) => node.style.animation || node.style.animationName);
    const theme = readFileSync(path.join(process.cwd(), 'src/styles/theme.css'), 'utf8');
    // The selectors of every reduced-motion rule that stops animations.
    const stopped = [...theme.matchAll(/prefers-reduced-motion: reduce\)\s*\{\s*([^{]+)\{\s*animation: none !important/g)].map((rule) => rule[1]).join(' ');

    expect(moving.length).toBeGreaterThan(0);
    for (const node of moving) {
      const look = ['bg-anim-star', 'bg-anim-blob', 'bg-anim-particle'].find((name) => node.classList.contains(name));
      expect(look, node.outerHTML.slice(0, 80)).toBeDefined();
      expect(stopped).toContain(`.${look}`);
    }
  });
});
