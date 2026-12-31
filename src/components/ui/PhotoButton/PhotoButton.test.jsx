import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { PhotoButton } from './PhotoButton';

test('named by its photo’s words, pressed by mouse or keyboard, and never sends a form', async () => {
  const onClick = vi.fn();
  const onSubmit = vi.fn((event) => event.preventDefault());
  const user = userEvent.setup();
  render(
    <form onSubmit={onSubmit}>
      <PhotoButton label="The choir singing" className="size-14" onClick={onClick}>
        <img src="/choir.jpg" alt="" />
      </PhotoButton>
    </form>,
  );

  const photo = screen.getByRole('button', { name: 'The choir singing' });
  expect(photo).toHaveClass('size-14');
  await user.click(photo);
  await user.keyboard('{Enter}');

  expect(onClick).toHaveBeenCalledTimes(2);
  expect(onSubmit).not.toHaveBeenCalled();
});
