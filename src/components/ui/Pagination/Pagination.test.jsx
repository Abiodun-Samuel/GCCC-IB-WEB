import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { Pagination } from './Pagination';

const meta = (current, last) => ({ current_page: current, last_page: last, per_page: 20, total: last * 20, from: 1, to: 20 });

describe('Pagination', () => {
  test('says where you are and disables the ends', () => {
    render(<Pagination meta={meta(1, 3)} onPageChange={() => {}} />);
    const nav = screen.getByRole('navigation', { name: 'Pagination' });
    expect(nav).toHaveTextContent('Page 1 of 3');
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled();
  });

  test('moves to the next page', async () => {
    const onPageChange = vi.fn();
    render(<Pagination meta={meta(1, 3)} onPageChange={onPageChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  test('hides itself when everything fits on one page', () => {
    render(<Pagination meta={meta(1, 1)} onPageChange={() => {}} />);
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });
});
