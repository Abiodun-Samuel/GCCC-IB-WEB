import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Spinner } from './Spinner';

describe('Spinner', () => {
  test('says what is loading', () => {
    render(<Spinner label="Loading accounts" />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading accounts');
  });
});
