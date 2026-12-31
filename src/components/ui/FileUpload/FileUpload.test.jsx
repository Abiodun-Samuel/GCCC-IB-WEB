import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { FileUpload } from './FileUpload';

const ACCEPT = ['image/png', 'image/jpeg', 'image/webp'];
const png = () => new File(['png-bytes'], 'logo.png', { type: 'image/png' });

const setup = (props = {}) => {
  const onSelect = vi.fn();
  const utils = render(<FileUpload label="Logo" accept={ACCEPT} onSelect={onSelect} {...props} />);
  return { ...utils, onSelect, input: utils.container.querySelector('input[type="file"]') };
};

describe('FileUpload', () => {
  test('is a labelled group with a button to choose a file, which hands the file over', () => {
    const { input, onSelect } = setup({ hint: 'PNG, JPEG or WebP, up to 2 MB.' });

    expect(screen.getByRole('group', { name: 'Logo' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Choose image' })).toBeInTheDocument();
    expect(screen.getByText('PNG, JPEG or WebP, up to 2 MB.')).toBeInTheDocument();
    expect(input).toHaveAttribute('accept', ACCEPT.join(','));

    const file = png();
    fireEvent.change(input, { target: { files: [file] } });
    expect(onSelect).toHaveBeenCalledWith(file);
  });

  test('shows its label by default', () => {
    setup();

    expect(screen.getByText('Logo')).not.toHaveClass('sr-only');
  });

  test('can keep its label for screen readers only, under a heading that already says it', () => {
    setup({ labelVisible: false });

    expect(screen.getByRole('group', { name: 'Logo' })).toBeInTheDocument();
    expect(screen.getByText('Logo')).toHaveClass('sr-only');
  });

  test('can be reached with the keyboard', async () => {
    setup();

    await userEvent.tab();

    expect(screen.getByRole('button', { name: 'Choose image' })).toHaveFocus();
  });

  test('shows the current image and a remove button', async () => {
    const onRemove = vi.fn();
    setup({ previewUrl: 'https://x/logo.png', previewAlt: 'GCCC Ojodu logo', onRemove });

    expect(screen.getByRole('img', { name: 'GCCC Ojodu logo' })).toHaveAttribute('src', 'https://x/logo.png');
    expect(screen.getByRole('button', { name: 'Choose another image' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  test('offers no remove button without an image', () => {
    setup({ onRemove: vi.fn() });

    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument();
  });

  test('announces an error as soon as it appears, since focus stays on the choose button', () => {
    setup({ error: 'Choose a PNG, JPEG or WebP image up to 2 MB.' });

    expect(screen.getByRole('alert')).toHaveTextContent('Choose a PNG, JPEG or WebP image up to 2 MB.');
  });

  test('links its error to the group', () => {
    setup({ error: 'Choose a PNG, JPEG or WebP image up to 2 MB.' });

    const group = screen.getByRole('group', { name: 'Logo' });
    const error = screen.getByText('Choose a PNG, JPEG or WebP image up to 2 MB.');
    expect(group.getAttribute('aria-describedby')).toContain(error.closest('[id]').id);
  });

  test('while uploading, says so and can’t be used', () => {
    setup({ isUploading: true, previewUrl: 'https://x/logo.png', previewAlt: 'Logo', onRemove: vi.fn() });

    expect(screen.getByRole('button', { name: 'Uploading…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Remove' })).toBeDisabled();
  });
});

describe('FileUpload for documents', () => {
  test('talks about files and shows the chosen file\'s name', () => {
    const onSelect = vi.fn();
    const { rerender } = render(<FileUpload kind="file" label="People file" accept={['text/csv']} onSelect={onSelect} />);

    expect(screen.getByRole('button', { name: 'Choose file' })).toBeInTheDocument();

    rerender(<FileUpload kind="file" label="People file" accept={['text/csv']} onSelect={onSelect} fileName="people.csv" />);

    expect(screen.getByRole('button', { name: 'Choose another file' })).toBeInTheDocument();
    expect(screen.getByText('people.csv')).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
  });
});
