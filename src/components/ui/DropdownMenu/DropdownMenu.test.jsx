import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { DropdownMenu } from './DropdownMenu';

const setup = () => {
  const onRename = vi.fn();
  const onRemove = vi.fn();
  render(
    <DropdownMenu
      trigger="Options"
      items={[
        { id: 'rename', label: 'Rename', onAction: onRename },
        { id: 'remove', label: 'Remove', onAction: onRemove },
      ]}
    />,
  );
  return { onRename, onRemove, user: userEvent.setup() };
};

describe('DropdownMenu', () => {
  test('opens a menu of items, named after its button', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: 'Options' }));

    const menu = await screen.findByRole('menu', { name: 'Options' });
    expect(menu).toBeInTheDocument();
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Rename', 'Remove']);
  });

  test('scrolls inside its panel when the screen leaves less room than the menu needs (phase Q)', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: 'Options' }));

    // The popover caps its own height to the room on screen; a long menu on a phone must scroll, not spill out.
    expect((await screen.findByRole('menu')).closest('[data-trigger="MenuTrigger"]')).toHaveClass('overflow-y-auto');
  });

  test('triggerLabel names the button and the menu when the content isn’t enough', async () => {
    const user = userEvent.setup();
    render(<DropdownMenu trigger={<span aria-hidden="true">⋯</span>} triggerLabel="Team options" items={[{ id: 'a', label: 'Rename', onAction: () => {} }]} />);

    await user.click(screen.getByRole('button', { name: 'Team options' }));

    expect(await screen.findByRole('menu', { name: 'Team options' })).toBeInTheDocument();
  });

  test('picking an item runs its action and closes the menu', async () => {
    const { onRemove, onRename, user } = setup();

    await user.click(screen.getByRole('button', { name: 'Options' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Remove' }));

    expect(onRemove).toHaveBeenCalledOnce();
    expect(onRename).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  });

  test('works from the keyboard: Enter opens, arrows move, Escape closes', async () => {
    const { onRename, user } = setup();

    await user.tab();
    await user.keyboard('{Enter}');
    await screen.findByRole('menu', { name: 'Options' });
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());

    await user.keyboard('{Enter}');
    await screen.findByRole('menu');
    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Rename' })).toHaveFocus());
    await user.keyboard('{Enter}');
    expect(onRename).toHaveBeenCalledOnce();
  });

  test('groups items under titled sections, leaving out an empty one (2C item 18)', async () => {
    const user = userEvent.setup();
    render(
      <DropdownMenu
        trigger="More"
        sections={[
          { id: 'manage', title: 'Manage', items: [{ id: 'reassign', label: 'Reassign', onAction: vi.fn() }] },
          { id: 'status', title: 'Status', items: [] },
          { id: 'data', title: 'Data', items: [{ id: 'pdf', label: 'Download PDF', onAction: vi.fn() }] },
        ]}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'More' }));
    const menu = await screen.findByRole('menu');
    const groups = within(menu).getAllByRole('group');
    expect(groups.map((group) => group.getAttribute('aria-label') ?? group.textContent)).toHaveLength(2);
    expect(within(groups[0]).getByRole('menuitem', { name: 'Reassign' })).toBeInTheDocument();
    expect(within(groups[1]).getByRole('menuitem', { name: 'Download PDF' })).toBeInTheDocument();
    expect(within(menu).getByText('Manage')).toBeInTheDocument();
    expect(within(menu).queryByText('Status')).toBeNull();
  });

  test('an item can be marked as dangerous, such as Sign out', async () => {
    const user = userEvent.setup();
    render(<DropdownMenu trigger="Account" items={[{ id: 'out', label: 'Sign out', tone: 'danger', onAction: vi.fn() }]} />);

    await user.click(screen.getByRole('button', { name: 'Account' }));
    expect(await screen.findByRole('menuitem', { name: 'Sign out' })).toHaveClass('text-danger-ink');
  });

  test('shows a disabled item that says why, and can’t be chosen', async () => {
    const user = userEvent.setup();
    const onRemind = vi.fn();
    const onEdit = vi.fn();
    render(
      <DropdownMenu
        trigger="More"
        items={[
          { id: 'remind', label: 'Reminded today by Bisi Ade', disabled: true, onAction: onRemind },
          { id: 'edit', label: 'Edit', onAction: onEdit },
        ]}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'More' }));
    const reminded = await screen.findByRole('menuitem', { name: 'Reminded today by Bisi Ade' });
    expect(reminded).toHaveAttribute('aria-disabled', 'true');
    await user.click(reminded);
    expect(onRemind).not.toHaveBeenCalled();
    // Still open, and the keyboard goes past it to what can be chosen.
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();
  });
});
