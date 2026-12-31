import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { aManagedPhoto } from '@/test/fixtures';
import { FocusChooser } from './FocusChooser';

const photo = aManagedPhoto({ focus: { x: 50, y: 35 } });

function Chooser() {
  const [focus, setFocus] = useState(photo.focus);
  return <FocusChooser photo={photo} value={focus} onChange={setFocus} />;
}

const across = () => screen.getByRole('slider', { name: 'Part that stays in view, across' });
const down = () => screen.getByRole('slider', { name: 'Part that stays in view, down' });
const place = () => [across().valueAsNumber, down().valueAsNumber];
const previews = (container) => [...container.querySelectorAll('figure img')].map((image) => image.style.objectPosition);

afterEach(() => vi.restoreAllMocks());

describe('the part of a photo that stays in view', () => {
  test('moves with the arrow keys, the way each points, and stops at the edges', async () => {
    const { container } = render(<Chooser />);
    across().focus();

    await userEvent.keyboard('{ArrowRight}{ArrowDown}{ArrowDown}');
    expect(place()).toEqual([55, 45]);
    expect(across()).toHaveAttribute('aria-valuetext', '55% from the left');
    expect(down()).toHaveAttribute('aria-valuetext', '45% from the top');
    expect(previews(container)).toEqual(['55% 45%', '55% 45%']);

    down().focus();
    await userEvent.keyboard('{ArrowUp>12/}{ArrowLeft>15/}');
    expect(place()).toEqual([0, 0]);
  });

  test('goes where the photo is pressed, and follows the marker as it’s dragged', () => {
    const { container } = render(<Chooser />);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 100, 300, 200));

    fireEvent.click(container.querySelector('button'), { clientX: 175, clientY: 150 });
    expect(place()).toEqual([25, 25]);

    const marker = container.querySelector('[data-marker]');
    fireEvent.pointerDown(marker, { pointerId: 1, buttons: 1 });
    fireEvent.pointerMove(marker, { pointerId: 1, buttons: 1, clientX: 340, clientY: 900 });
    expect(place()).toEqual([80, 100]);
    fireEvent.pointerMove(marker, { pointerId: 1, buttons: 0, clientX: 100, clientY: 100 });
    expect(place()).toEqual([80, 100]);
  });
});
