import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { RowActions } from './RowActions';

describe('RowActions', () => {
  test('is a small ⋯ button named for its row that opens the row’s actions (2C item 20)', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(
      <RowActions
        label="Actions for Ada Okafor"
        items={[
          { id: 'open', label: 'Open', onAction: onOpen },
          { id: 'reassign', label: 'Reassign', onAction: vi.fn() },
        ]}
      />,
    );

    const button = screen.getByRole('button', { name: 'Actions for Ada Okafor' });
    expect(button.querySelector('svg')).not.toBeNull();
    await user.click(button);
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Open', 'Reassign']);
    await user.click(screen.getByRole('menuitem', { name: 'Open' }));
    expect(onOpen).toHaveBeenCalledOnce();
  });

  test('groups many actions under titles, leaving out an empty group (phase Q)', async () => {
    const user = userEvent.setup();
    render(
      <RowActions
        label="Actions for Media"
        sections={[
          { id: 'people', title: 'People', items: [{ id: 'view', label: 'View members', onAction: vi.fn() }] },
          { id: 'reach', title: 'Reach them', items: [] },
          { id: 'unit', title: 'The unit', items: [{ id: 'rename', label: 'Rename', onAction: vi.fn() }] },
        ]}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Actions for Media' }));
    expect(screen.getAllByRole('group')).toHaveLength(2);
    expect(screen.getByRole('group', { name: 'People' })).toHaveTextContent('View members');
    expect(screen.getByRole('group', { name: 'The unit' })).toHaveTextContent('Rename');
  });

  test('draws nothing when the row has no actions, in items or in groups', () => {
    const { container } = render(<RowActions label="Actions for Ada" items={[]} />);
    expect(container.firstChild).toBeNull();
    const grouped = render(<RowActions label="Actions for Ada" sections={[{ id: 'a', title: 'A', items: [] }]} />);
    expect(grouped.container.firstChild).toBeNull();
  });
});
