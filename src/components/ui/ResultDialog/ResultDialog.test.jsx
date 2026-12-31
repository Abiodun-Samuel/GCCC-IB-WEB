import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { ResultDialog } from './ResultDialog';

test('lists each group by name with why, leaves out an empty one, and closes with Done', async () => {
  const onClose = vi.fn();
  render(
    <ResultDialog
      title="1 of 2 sent"
      groups={[
        { title: 'Sent', items: [{ id: '1', name: 'Ada Okafor' }] },
        { title: 'Waiting', items: [] },
        { title: 'Not sent', items: [{ id: '2', name: 'Musa Bello', note: 'No email address' }] },
      ]}
      isOpen
      onClose={onClose}
    />,
  );

  const dialog = screen.getByRole('dialog', { name: '1 of 2 sent' });
  expect(within(dialog).getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual(['Sent', 'Not sent']);
  expect(within(dialog).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Ada Okafor', 'Musa BelloNo email address']);
  await userEvent.click(within(dialog).getByRole('button', { name: 'Done' }));
  expect(onClose).toHaveBeenCalled();
});
