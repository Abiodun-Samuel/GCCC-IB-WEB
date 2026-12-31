import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { InsertImageDialog } from './InsertImageDialog';

const PICNIC = { url: 'https://res.cloudinary.com/demo/image/upload/c_limit,w_1200/q_auto/v1/gccc/email-images/picnic.jpg', width: 600 };
const CHOIR = { url: 'https://res.cloudinary.com/demo/image/upload/c_limit,w_1200/q_auto/v1/gccc/email-images/choir.png', width: 320 };
const jpeg = () => new File(['jpeg'], 'picnic.jpg', { type: 'image/jpeg' });

/** A picture source like a page gives: a library of one, and uploads that resolve to PICNIC. */
const pictures = (overrides = {}) => ({
  accept: ['image/jpeg', 'image/png'],
  upload: vi.fn(async () => PICNIC),
  renderLibrary: ({ selected, onSelect }) => (
    <button type="button" aria-pressed={selected?.url === CHOIR.url} onClick={() => onSelect(CHOIR)}>
      Choir.png
    </button>
  ),
  ...overrides,
});

/** The dialog, open, inside a page form of its own (as in the template editor). */
function setup(images = pictures()) {
  const onInsert = vi.fn();
  const onPageSubmit = vi.fn((event) => event.preventDefault());
  render(
    <form onSubmit={onPageSubmit}>
      <InsertImageDialog isOpen onOpenChange={() => {}} images={images} onInsert={onInsert} />
    </form>,
  );
  return { user: userEvent.setup(), dialog: screen.getByRole('dialog', { name: 'Add a picture' }), onInsert, onPageSubmit, images };
}

const fileInput = (dialog) => dialog.querySelector('input[type="file"]');

describe('InsertImageDialog', () => {
  test('offers an upload or a picture already uploaded, and Insert once one is chosen', async () => {
    const { user, dialog } = setup();

    expect(within(dialog).getByRole('tablist', { name: 'Where the picture comes from' })).toBeInTheDocument();
    expect(within(dialog).getByRole('tab', { name: 'Upload' })).toHaveAttribute('aria-selected', 'true');
    expect(within(dialog).getByText('Drop a picture here, or choose one.')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Insert' })).toBeDisabled();

    await user.upload(fileInput(dialog), jpeg());

    expect(within(dialog).getByText('picnic.jpg')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Choose another picture' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Insert' })).toBeEnabled();
  });

  test('uploads the chosen file on Insert and hands over the picture with its description', async () => {
    const { user, dialog, onInsert, images } = setup();

    await user.upload(fileInput(dialog), jpeg());
    await user.type(within(dialog).getByRole('textbox', { name: /^Describe the picture/ }), '  Our picnic  ');
    expect(images.upload).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Insert' }));

    await waitFor(() => expect(onInsert).toHaveBeenCalledWith({ ...PICNIC, alt: 'Our picnic' }));
    expect(images.upload).toHaveBeenCalledWith(expect.objectContaining({ name: 'picnic.jpg' }));
  });

  test('shows the upload under way, then why it failed, and tries again', async () => {
    let fail;
    const upload = vi
      .fn()
      .mockImplementationOnce(() => new Promise((_, reject) => (fail = reject)))
      .mockResolvedValueOnce(PICNIC);
    const { user, dialog, onInsert } = setup(pictures({ upload }));

    await user.upload(fileInput(dialog), jpeg());
    await user.click(within(dialog).getByRole('button', { name: 'Insert' }));
    expect(await within(dialog).findByRole('button', { name: 'Uploading…' })).toHaveAttribute('aria-busy', 'true');

    fail(new Error('We couldn’t upload the picture just now. Try again in a minute.'));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('We couldn’t upload the picture just now. Try again in a minute.');
    expect(onInsert).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Insert' }));
    await waitFor(() => expect(onInsert).toHaveBeenCalledWith({ ...PICNIC, alt: '' }));
    expect(upload).toHaveBeenCalledTimes(2);
  });

  test('inserts a picture picked from those already uploaded, without uploading anything', async () => {
    const { user, dialog, onInsert, images } = setup();

    await user.click(within(dialog).getByRole('tab', { name: 'Uploaded' }));
    expect(within(dialog).getByRole('button', { name: 'Insert' })).toBeDisabled();
    await user.click(within(dialog).getByRole('button', { name: 'Choir.png' }));
    await user.click(within(dialog).getByRole('button', { name: 'Insert' }));

    expect(onInsert).toHaveBeenCalledWith({ ...CHOIR, alt: '' });
    expect(images.upload).not.toHaveBeenCalled();
  });

  test('inserting doesn’t submit the page’s own form behind the dialog', async () => {
    const { user, dialog, onInsert, onPageSubmit } = setup();

    await user.click(within(dialog).getByRole('tab', { name: 'Uploaded' }));
    await user.click(within(dialog).getByRole('button', { name: 'Choir.png' }));
    await user.type(within(dialog).getByRole('textbox', { name: /^Describe the picture/ }), 'The choir{Enter}');

    expect(onInsert).toHaveBeenCalledWith({ ...CHOIR, alt: 'The choir' });
    expect(onPageSubmit).not.toHaveBeenCalled();
  });
});
