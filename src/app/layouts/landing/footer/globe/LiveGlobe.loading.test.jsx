import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

// Its own file: the globe checks for WebGL once per page load.
vi.stubGlobal('WebGLRenderingContext', function WebGLRenderingContext() {});
HTMLCanvasElement.prototype.getContext = () => ({});

test('while the globe loads, a screen reader hears that it is loading', async () => {
  const { default: LiveGlobe } = await import('./LiveGlobe');
  render(<LiveGlobe name="GCCC Ibadan" place="Ibadan, Oyo" />);

  expect(screen.getByRole('status', { name: 'Loading the globe' })).toBeInTheDocument();
});
