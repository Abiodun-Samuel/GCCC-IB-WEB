import { act, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { homeChurch } from '@/features/homepage';
import { renderWithApp } from '@/test/render';
import { LandingFooter } from './LandingFooter';

// A globe that fails outright (a WebGL or three.js error past its own guard).
vi.mock('./globe/LiveGlobe', () => ({
  default: () => {
    throw new Error('WebGL went away');
  },
}));

const observers = [];
class InView {
  constructor(callback) {
    this.callback = callback;
    this.elements = [];
    observers.push(this);
  }
  observe(element) {
    this.elements.push(element);
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

afterEach(() => {
  observers.length = 0;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('a globe that fails never takes the footer, or the page, down', async () => {
  vi.stubGlobal('IntersectionObserver', InView);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  renderWithApp({
    route: '/',
    routeList: [{ path: '/', element: <LandingFooter home={homeChurch({})} /> }],
  });
  await screen.findByRole('contentinfo');

  act(() => {
    for (const observer of observers) {
      observer.callback(observer.elements.map((target) => ({ target, isIntersecting: true, intersectionRatio: 1 })), observer);
    }
  });

  expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  expect(screen.getByText(/All rights reserved/)).toBeInTheDocument();
});
