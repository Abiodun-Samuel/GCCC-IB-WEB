import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { QrCode } from './QrCode';

const grid = Array.from({ length: 21 }, (_, y) => Array.from({ length: 21 }, (_, x) => ((x + y) % 2 ? '1' : '0')).join(''));

describe('QrCode', () => {
  test('is an image with its name, drawn inside a quiet zone', () => {
    render(<QrCode rows={grid} title="QR code for GCCC Ojodu's first-timer form" />);

    const image = screen.getByRole('img', { name: "QR code for GCCC Ojodu's first-timer form" });
    expect(image).toHaveAttribute('viewBox', '0 0 29 29');
    expect(image.querySelector('path')).toHaveAttribute('d', expect.stringContaining('M5 4h1v1h-1z'));
  });
});
