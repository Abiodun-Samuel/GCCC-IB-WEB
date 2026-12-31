import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, test } from 'vitest';
import { PageBody, PageHero } from './PageHero';

const show = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);

/** The part of the hero or page body that sets how wide its words are. */
const inner = (element) => element.closest('[data-page-body]');

describe('PageHero', () => {
  test('the page’s heading, a line under it, and what else the page puts there', () => {
    show(
      <PageHero title="Sermons" intro="Messages from our services.">
        <a href="/elsewhere">Elsewhere</a>
      </PageHero>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Sermons' })).toBeInTheDocument();
    expect(screen.getByText('Messages from our services.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Elsewhere' })).toBeInTheDocument();
  });

  test('a short title is large; a long one, such as a sermon’s, takes a smaller size and wraps', () => {
    const { unmount } = show(<PageHero title="Contact us" />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('text-display');
    unmount();

    show(<PageHero title="The God who raises the dead and calls things that are not as though they were" />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('text-headline', 'wrap-break-word');
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveClass('text-display');
  });

  test('leads back to the list the page is one of', () => {
    show(<PageHero title="Grace upon grace" back={{ to: '/sermons', label: 'Sermons' }} />);

    expect(screen.getByRole('link', { name: 'Back to Sermons' })).toHaveAttribute('href', '/sermons');
  });

  test('while its title loads, a block stands in for it, and what’s known shows', () => {
    show(<PageHero loading back={{ to: '/sermons', label: 'Sermons' }} />);

    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(document.querySelector('[data-hero-title-skeleton]')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Back to Sermons' })).toBeInTheDocument();
  });

  test('the church’s mark, two red lines over two blue, is decoration', () => {
    show(<PageHero title="Sermons" />);

    const waves = document.querySelector('[data-logo-waves]');
    expect(waves).toHaveAttribute('aria-hidden', 'true');
    const lines = [...waves.querySelectorAll('path')].map((line) => line.getAttribute('class'));
    expect(lines).toHaveLength(4);
    expect(lines.map((line) => (line.includes('stroke-mark-red') ? 'red' : 'blue'))).toEqual(['red', 'red', 'blue', 'blue']);
  });

  test('the mark keeps to the background: behind the words, faded towards them, still once it’s in', () => {
    show(<PageHero title="Sermons" />);

    const waves = document.querySelector('[data-logo-waves]');
    expect(waves.getAttribute('class')).toMatch(/-z-10/);
    expect(waves.getAttribute('class')).toMatch(/mask-l-/);
    for (const line of waves.querySelectorAll('path')) {
      expect(line.getAttribute('class')).toContain('motion-reduce:animate-none');
      expect(line.getAttribute('class')).not.toMatch(/infinite/);
    }
  });

  test('its words line up with the page’s own, both as wide as the website’s header and footer', () => {
    show(
      <>
        <PageHero title="A page" />
        <PageBody>
          <p>Its words</p>
        </PageBody>
      </>,
    );

    for (const words of [screen.getByRole('heading', { level: 1 }), screen.getByText('Its words')]) {
      expect(inner(words)).toHaveClass('container', 'mx-auto', 'px-4', 'sm:px-6');
      expect(inner(words).className).not.toMatch(/max-w-/);
    }
  });
});

describe('PageBody', () => {
  test('holds the page’s content, and takes its own classes', () => {
    show(
      <PageBody className="pb-0">
        <p>Words</p>
      </PageBody>,
    );

    const body = inner(screen.getByText('Words'));
    expect(within(body).getByText('Words')).toBeInTheDocument();
    expect(body).toHaveClass('pb-0');
    expect(body).not.toHaveClass('pb-20');
  });
});
