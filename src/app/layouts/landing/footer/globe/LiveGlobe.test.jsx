import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import LiveGlobe, { setUpControls } from './LiveGlobe';

describe('LiveGlobe', () => {
  test('without WebGL it shows the still fallback, named for the church and its place', () => {
    // jsdom has no WebGL, as a browser with hardware acceleration off.
    render(<LiveGlobe name="Glory Christian Community Church" place="Ibadan, Oyo" />);

    expect(screen.getByRole('img', { name: 'Glory Christian Community Church, Ibadan, Oyo' })).toBeInTheDocument();
    expect(screen.getAllByText('Ibadan, Oyo').length).toBeGreaterThan(0);
  });
});

describe('the globe’s controls', () => {
  test('it turns by itself, unless the system asks for reduced motion', () => {
    const turning = {};
    setUpControls(turning, false);
    expect(turning).toMatchObject({ autoRotate: true, enableZoom: false, enablePan: false });

    const still = {};
    setUpControls(still, true);
    expect(still.autoRotate).toBe(false);
  });
});
