import { afterEach, describe, expect, test, vi } from 'vitest';
import { goToSection, scrollBehavior, toSection } from './goToSection';

const reducedMotion = (reduce) =>
  vi.spyOn(window, 'matchMedia').mockImplementation((media) => ({
    matches: reduce && media === '(prefers-reduced-motion: reduce)',
    media,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));

const section = (id) => {
  const element = document.createElement('section');
  element.id = id;
  element.scrollIntoView = vi.fn();
  document.body.append(element);
  return element;
};

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('goToSection', () => {
  test('scrolls to the section smoothly and hands it the focus', () => {
    reducedMotion(false);
    const about = section('about');

    expect(goToSection('about')).toBe(true);

    expect(about.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    expect(about).toHaveAttribute('tabindex', '-1');
    expect(document.activeElement).toBe(about);
  });

  test('jumps instead of gliding when the system asks for reduced motion', () => {
    reducedMotion(true);
    const contact = section('contact');

    goToSection('contact');

    expect(contact.scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
    expect(scrollBehavior()).toBe('auto');
  });

  test('keeps a section’s own tab order', () => {
    reducedMotion(false);
    const about = section('about');
    about.tabIndex = 0;

    goToSection('about');

    expect(about).toHaveAttribute('tabindex', '0');
  });

  test('does nothing for a section that isn’t on the page', () => {
    expect(goToSection('events')).toBe(false);
  });
});

describe('toSection', () => {
  test('a pressed link glides to its section instead of jumping, and stays a plain link without one', () => {
    reducedMotion(false);
    const visit = section('visit');
    const press = { preventDefault: vi.fn() };

    toSection('visit')(press);
    expect(visit.scrollIntoView).toHaveBeenCalled();
    expect(press.preventDefault).toHaveBeenCalledTimes(1);

    toSection('events')(press);
    expect(press.preventDefault).toHaveBeenCalledTimes(1);
  });
});
