import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { CONTROL_HEIGHT } from '../controlSize';
import { Modal } from '../Modal/Modal';
import { Select } from './Select';

const OPTIONS = [
  { value: 'worker', label: 'Worker' },
  { value: 'admin', label: 'Admin' },
];

const SERVICES = [
  { value: 'sun', label: 'Sunday service' },
  { value: 'tue', label: 'Tuesday service' },
  { value: 'fri', label: 'Friday online service' },
  { value: 'vigil', label: 'Night vigil' },
  { value: 'easter', label: 'Easter service' },
];

describe('Select', () => {
  test('with more than 4 options, a search box above them narrows the list as you type (phase O)', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Select label="Service" options={SERVICES} value={null} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: /Service/ }));
    const search = await screen.findByRole('searchbox', { name: 'Search service' });
    expect(search).toHaveFocus();
    expect(screen.getAllByRole('option')).toHaveLength(5);

    await user.keyboard('vig');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Night vigil']);
    await user.click(screen.getByRole('option', { name: 'Night vigil' }));

    expect(onChange).toHaveBeenCalledWith('vigil');
  });

  test('says "Nothing matches" when the search finds nothing (phase O)', async () => {
    const user = userEvent.setup();
    render(<Select label="Service" options={SERVICES} value={null} onChange={() => {}} />);

    await user.click(screen.getByRole('button', { name: /Service/ }));
    await screen.findByRole('searchbox', { name: 'Search service' });
    await user.keyboard('zzz');

    // react-aria gives the empty message the option role, so a screen reader reads it in the list.
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Nothing matches']);
  });

  test('picks from the search with the keyboard: type, then arrow down and Enter (phase O)', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Select label="Service" options={SERVICES} value={null} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: /Service/ }));
    await screen.findByRole('searchbox', { name: 'Search service' });
    await user.keyboard('tues');
    await user.keyboard('{ArrowDown}{Enter}');

    expect(onChange).toHaveBeenCalledWith('tue');
  });

  test('Escape in a dialog closes the searchable list, not the dialog under it (phase O)', async () => {
    const onOpenChange = vi.fn();
    const user = userEvent.setup();
    render(
      <Modal title="Record a visit" isOpen onOpenChange={onOpenChange}>
        <Select label="Service" options={SERVICES} value={null} onChange={() => {}} />
      </Modal>,
    );

    await user.click(screen.getByRole('button', { name: /Service/ }));
    await screen.findByRole('searchbox', { name: 'Search service' });
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Record a visit' })).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
    // Focus comes back to the trigger once the list has gone.
    await waitFor(() => expect(screen.getByRole('button', { name: /Service/ })).toHaveFocus());
  });

  test('with 4 options or fewer, no search box (phase O)', async () => {
    const user = userEvent.setup();
    render(<Select label="Service" options={SERVICES.slice(0, 4)} value={null} onChange={() => {}} />);

    await user.click(screen.getByRole('button', { name: /Service/ }));
    await screen.findByRole('listbox');

    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });

  test('picks an option', async () => {
    const onChange = vi.fn();
    render(
      <Select label="Role" options={OPTIONS} value={null} onChange={onChange} placeholder="Choose a role" />,
    );

    const trigger = screen.getByRole('button', { name: /Role/ });
    expect(trigger).toHaveTextContent('Choose a role');
    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole('option', { name: 'Admin' }));

    expect(onChange).toHaveBeenCalledWith('admin');
  });

  test('picks several with selectionMode multiple, and shows them all', async () => {
    const onChange = vi.fn();
    render(
      <Select
        label="Who"
        selectionMode="multiple"
        options={OPTIONS}
        value={['worker']}
        onChange={onChange}
      />,
    );

    const trigger = screen.getByRole('button', { name: /Who/ });
    expect(trigger).toHaveTextContent('Worker');
    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole('option', { name: 'Admin' }));

    expect(onChange).toHaveBeenLastCalledWith(['worker', 'admin']);
  });

  test('works from the keyboard', async () => {
    const onChange = vi.fn();
    render(<Select label="Role" options={OPTIONS} value={null} onChange={onChange} />);

    screen.getByRole('button', { name: /Role/ }).focus();
    await userEvent.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    await userEvent.keyboard('{ArrowDown}{Enter}');

    expect(onChange).toHaveBeenCalledWith('admin');
  });

  test('ref reaches the button, so a form can focus it (React Hook Form does on errors)', () => {
    let element = null;
    render(
      <Select
        ref={(node) => (element = node)}
        label="Role"
        options={OPTIONS}
        value={null}
        onChange={() => {}}
      />,
    );

    element.focus();

    expect(screen.getByRole('button', { name: /Role/ })).toHaveFocus();
  });

  test('an error has the same icon as other field errors', () => {
    render(<Select label="Role" options={OPTIONS} value={null} onChange={() => {}} error="Choose a role." />);
    expect(screen.getByText('Choose a role.').querySelector('svg')).not.toBeNull();
  });

  test('shows the selected option and announces an error', () => {
    render(
      <Select label="Role" options={OPTIONS} value="worker" onChange={() => {}} error="Choose a role." />,
    );
    expect(screen.getByRole('button', { name: /Role/ })).toHaveTextContent('Worker');
    expect(screen.getByText('Choose a role.')).toBeInTheDocument();
  });

  test('the trigger takes the field look, 16px on touch screens', () => {
    render(<Select label="Role" options={OPTIONS} value={null} onChange={() => {}} />);
    const trigger = screen.getByRole('button', { name: /Role/ });
    expect(trigger).toHaveClass(
      CONTROL_HEIGHT.md,
      'border-line',
      'hover:border-line-strong',
      'bg-surface',
      'text-control',
      'text-ink',
      'pointer-coarse:text-base',
      'data-[focus-visible]:border-focus',
    );
    expect(trigger.className).not.toMatch(/ring/);
  });
});
