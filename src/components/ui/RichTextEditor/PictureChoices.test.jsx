import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { PictureChoices, PictureChoicesSkeleton } from './PictureChoices';

const picture = (id, name) => ({
  id,
  url: `https://res.cloudinary.com/demo/image/upload/c_limit,w_1200/q_auto/v1/gccc/email-images/${id}.jpg`,
  thumbnailUrl: `https://res.cloudinary.com/demo/image/upload/c_fill,w_320,h_200/f_auto/q_auto/v1/gccc/email-images/${id}`,
  name,
  width: 600,
});
const PICTURES = [picture('a', 'Picnic.jpg'), picture('b', 'Choir.png'), picture('c', 'Hall.jpg')];

describe('PictureChoices', () => {
  test('lists the pictures as choices named by their files, with the chosen one marked', () => {
    render(<PictureChoices label="Uploaded pictures" pictures={PICTURES} selected={{ url: PICTURES[1].url }} onSelect={() => {}} />);

    expect(screen.getByRole('radiogroup', { name: 'Uploaded pictures' })).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(screen.getByRole('radio', { name: 'Choir.png' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Picnic.jpg' })).not.toBeChecked();
  });

  test('picks with a click or the arrow keys, handing over the picture', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<PictureChoices label="Uploaded pictures" pictures={PICTURES} selected={null} onSelect={onSelect} />);

    await user.click(screen.getByRole('radio', { name: 'Picnic.jpg' }));
    expect(onSelect).toHaveBeenLastCalledWith(PICTURES[0]);

    await user.keyboard('{ArrowRight}');
    expect(onSelect).toHaveBeenLastCalledWith(PICTURES[1]);
  });

  test('while loading, draws the same grid: a thumbnail and a name in each', () => {
    const { container } = render(<PictureChoices label="Uploaded pictures" pictures={PICTURES} selected={null} onSelect={() => {}} />);
    const loaded = screen.getByRole('radiogroup');
    render(<PictureChoicesSkeleton />);
    const skeleton = screen.getByTestId('picture-choices-skeleton');

    expect(skeleton.className).toBe(loaded.className);
    expect(skeleton.children).toHaveLength(6);
    for (const placeholder of skeleton.children) {
      expect(placeholder.children).toHaveLength(2);
    }
    expect(container.querySelectorAll('img')).toHaveLength(3);
  });
});
