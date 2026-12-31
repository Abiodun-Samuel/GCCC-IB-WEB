import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, test, vi } from 'vitest';
import { Button } from '../Button/Button';
import { SelectionBar, tickedOnPage } from './SelectionBar';

const open = (props) =>
  render(
    <SelectionBar label="Selected forms" onPage="none" onSelectPage={vi.fn()} selected={null} onClear={vi.fn()} {...props}>
      <Button size="sm">Delete</Button>
    </SelectionBar>,
  );
const box = () => screen.getByRole('checkbox', { name: 'Select all on this page' });

test('with nothing ticked, only the box for the whole page', async () => {
  const onSelectPage = vi.fn();
  open({ onSelectPage });

  expect(screen.getByRole('region', { name: 'Selected forms' })).toBeInTheDocument();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  expect(box()).not.toBeChecked();
  expect(box()).not.toBePartiallyChecked();
  await userEvent.click(box());
  expect(onSelectPage).toHaveBeenCalledWith(true);
});

test('with some ticked, how many, Clear and what to do with them; the box is partly ticked and ticks the rest', async () => {
  const onClear = vi.fn();
  const onSelectPage = vi.fn();
  open({ onPage: 'some', selected: '3 forms', onClear, onSelectPage });

  expect(screen.getByText('3 forms selected')).toBeInTheDocument();
  expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['Clear', 'Delete']);
  expect(box()).toBePartiallyChecked();
  await userEvent.click(box());
  expect(onSelectPage).toHaveBeenCalledWith(true);
  await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(onClear).toHaveBeenCalled();
});

test('with the whole page ticked, the box unticks it', async () => {
  const onSelectPage = vi.fn();
  open({ onPage: 'all', selected: '20 forms', onSelectPage });

  expect(box()).toBeChecked();
  await userEvent.click(box());
  expect(onSelectPage).toHaveBeenCalledWith(false);
});

/** The bar over some ticks that Clear and Delete take away, beside a field. */
function Ticked() {
  const [selected, setSelected] = useState('3 forms');
  return (
    <>
      <input aria-label="Search" onChange={() => setSelected(null)} />
      <SelectionBar label="Selected forms" onPage={selected ? 'some' : 'none'} onSelectPage={vi.fn()} selected={selected} onClear={() => setSelected(null)}>
        <Button size="sm" onClick={() => setSelected(null)}>
          Delete
        </Button>
      </SelectionBar>
    </>
  );
}

test.each(['Clear', 'Delete'])('%s goes with the ticks, so the keyboard’s place moves to the box', async (name) => {
  render(<Ticked />);

  screen.getByRole('button', { name }).focus();
  await userEvent.keyboard('{Enter}');

  await waitFor(() => expect(box()).toHaveFocus());
});

test('leaves the keyboard where it is when the ticks go while it’s somewhere else', async () => {
  render(<Ticked />);
  const field = screen.getByRole('textbox', { name: 'Search' });

  await userEvent.type(field, 'a');
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  expect(field).toHaveFocus();
});

test('says how much of a page is ticked, whatever is ticked on others', () => {
  const ticked = new Set(['a', 'b', 'other page']);
  const isTicked = (id) => ticked.has(id);

  expect(tickedOnPage(['a', 'b'], isTicked)).toBe('all');
  expect(tickedOnPage(['a', 'c'], isTicked)).toBe('some');
  expect(tickedOnPage(['c'], isTicked)).toBe('none');
  expect(tickedOnPage([], isTicked)).toBe('none');
});

test('on a page that shows everything at once, the box says so', () => {
  open({ allLabel: 'Select all' });

  expect(screen.getByRole('checkbox', { name: 'Select all' })).toBeInTheDocument();
});
