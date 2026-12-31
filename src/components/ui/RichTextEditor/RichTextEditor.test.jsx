import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { RichTextEditor } from './RichTextEditor';

/** The editor with its value kept in state, the way a form holds it. */
function Editor({ initial = '<p>Hello Ada</p>', onChange = () => {}, ...props }) {
  const [value, setValue] = useState(initial);
  return (
    <RichTextEditor
      label="Message"
      value={value}
      onChange={(html) => {
        setValue(html);
        onChange(html);
      }}
      {...props}
    />
  );
}

/** Puts the cursor in the editor and selects everything in it. */
async function selectAll(user) {
  await user.click(screen.getByRole('textbox', { name: 'Message' }));
  await user.keyboard('{Control>}a{/Control}');
}

describe('RichTextEditor', () => {
  test('writes no style element of its own: the website’s CSP lets in none (ADR 0057)', () => {
    render(<Editor />);

    expect(screen.getByRole('textbox', { name: 'Message' })).toBeInTheDocument();
    expect(document.querySelectorAll('style[data-tiptap-style]')).toHaveLength(0);
  });

  test('shows the message in a labelled text box with a formatting toolbar', () => {
    render(<Editor hint="Write what they'll read." error="Write the message." />);

    const box = screen.getByRole('textbox', { name: 'Message' });
    expect(box).toHaveTextContent('Hello Ada');
    expect(box).toHaveAttribute('aria-multiline', 'true');
    expect(box).toHaveAccessibleDescription("Write the message. Write what they'll read.");
    expect(box).toBeInvalid();
    // A field's words, the size of the Subject above it, and 16px on touch so iOS doesn't zoom.
    expect(box).toHaveClass('text-control', 'pointer-coarse:text-base');
    expect(box).not.toHaveClass('text-ui');
    const toolbar = screen.getByRole('toolbar', { name: 'Formatting' });
    for (const name of ['Bold', 'Italic', 'Underline', 'Heading', 'Bulleted list', 'Numbered list', 'Quote', 'Link']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
    expect(toolbar).toBeInTheDocument();
  });

  test('the toolbar buttons toggle formatting on what is selected', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Editor onChange={onChange} />);

    await selectAll(user);
    await user.click(screen.getByRole('button', { name: 'Bold' }));

    expect(onChange).toHaveBeenLastCalledWith('<p><strong>Hello Ada</strong></p>');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Bold' })).toHaveAttribute('aria-pressed', 'true'));

    await user.click(screen.getByRole('button', { name: 'Bold' }));
    expect(onChange).toHaveBeenLastCalledWith('<p>Hello Ada</p>');

    await user.click(screen.getByRole('button', { name: 'Bulleted list' }));
    // An empty line follows the list, so there's somewhere to keep writing.
    expect(onChange).toHaveBeenLastCalledWith('<ul><li><p>Hello Ada</p></li></ul><p></p>');
  });

  test('adds a web or email link, and refuses any other kind', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Editor onChange={onChange} />);

    await selectAll(user);
    await user.click(screen.getByRole('button', { name: 'Link' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a link' });
    await user.type(screen.getByRole('textbox', { name: 'Web address' }), 'javascript:alert(1)');
    await user.click(screen.getByRole('button', { name: 'Add link' }));

    expect(screen.getByRole('textbox', { name: 'Web address' })).toHaveAccessibleDescription(
      expect.stringContaining('Use a web address that starts with https://, or an email link (mailto:).'),
    );
    expect(dialog).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();

    await user.clear(screen.getByRole('textbox', { name: 'Web address' }));
    await user.type(screen.getByRole('textbox', { name: 'Web address' }), 'https://gcccibadan.org');
    await user.click(screen.getByRole('button', { name: 'Add link' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(onChange.mock.lastCall[0]).toContain('href="https://gcccibadan.org"');
  });

  test('inserts a placeholder from the Insert menu', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Editor initial="<p></p>" onChange={onChange} insertables={[{ label: 'First name', value: '{first_name}' }]} />);

    await user.click(screen.getByRole('textbox', { name: 'Message' }));
    await user.click(screen.getByRole('button', { name: 'Insert' }));
    await user.click(await screen.findByRole('menuitem', { name: 'First name' }));

    expect(onChange).toHaveBeenLastCalledWith('<p>{first_name}</p>');
  });

  test('shows new content when its value is replaced (a template picked)', async () => {
    const { rerender } = render(<RichTextEditor label="Message" value="<p>One</p>" onChange={() => {}} />);
    rerender(<RichTextEditor label="Message" value="<p>Two</p>" onChange={() => {}} />);

    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Message' })).toHaveTextContent('Two'));
  });

  test('read-only, it shows the formatted message with nothing to edit', () => {
    render(<RichTextEditor label="Preview" value="<h2>Welcome</h2><p><strong>Hello</strong> Ada</p>" readOnly />);

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Welcome' })).toBeInTheDocument();
    expect(screen.getByText('Hello').tagName).toBe('STRONG');
    expect(document.querySelector('[contenteditable="true"]')).toBeNull();
  });

  test('read-only, it drops script and unsafe links', () => {
    render(
      <RichTextEditor
        label="Preview"
        value={'<p>Hi<script>alert(1)</script> <a href="javascript:alert(1)">tap</a> <a href="https://ok.org">ok</a></p>'}
        readOnly
      />,
    );

    expect(document.querySelector('script')).toBeNull();
    expect(screen.getByText(/tap/)).toHaveTextContent('Hi tap ok');
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'ok' })).toHaveAttribute('href', 'https://ok.org');
  });
});

const PICNIC = 'https://res.cloudinary.com/demo/image/upload/c_limit,w_1200/q_auto/v1/gccc/email-images/picnic.jpg';
const jpeg = (name = 'picnic.jpg') => new File(['jpeg-bytes'], name, { type: 'image/jpeg' });

/** Where pictures come from, as a page gives them: uploads resolve to the stored picture. */
function pictures(overrides = {}) {
  return {
    upload: vi.fn(async () => ({ url: PICNIC, width: 600 })),
    renderLibrary: ({ onSelect }) => (
      <button type="button" onClick={() => onSelect({ url: PICNIC, width: 300, name: 'Church picnic.jpg' })}>
        Church picnic.jpg
      </button>
    ),
    ...overrides,
  };
}

/** Puts the cursor in the text (jsdom can't move it to a chosen place). */
const intoTheText = (user) => user.click(screen.getByRole('textbox', { name: 'Message' }));

describe('RichTextEditor pictures (phase B, spec 17.4)', () => {
  test('offers Picture only when the page gives it somewhere to keep pictures', () => {
    const { unmount } = render(<Editor />);
    expect(screen.queryByRole('button', { name: 'Picture' })).not.toBeInTheDocument();
    unmount();

    render(<Editor images={pictures()} />);
    expect(screen.getByRole('button', { name: 'Picture' })).toBeInTheDocument();
  });

  test('uploads a picture from the toolbar and puts it in the text', async () => {
    const onChange = vi.fn();
    const images = pictures();
    const user = userEvent.setup();
    render(<Editor onChange={onChange} images={images} />);

    await intoTheText(user);
    await user.click(screen.getByRole('button', { name: 'Picture' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a picture' });
    expect(within(dialog).getByRole('tab', { name: 'Upload' })).toHaveAttribute('aria-selected', 'true');
    expect(within(dialog).getByRole('button', { name: 'Insert' })).toBeDisabled();
    await user.upload(dialog.querySelector('input[type="file"]'), jpeg());
    expect(within(dialog).getByText('picnic.jpg')).toBeInTheDocument();
    await user.type(within(dialog).getByRole('textbox', { name: /^Describe the picture/ }), 'Church picnic');
    await user.click(within(dialog).getByRole('button', { name: 'Insert' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(images.upload).toHaveBeenCalledWith(expect.objectContaining({ name: 'picnic.jpg' }));
    expect(onChange.mock.lastCall[0]).toContain('<p>Hello Ada</p>');
    expect(onChange.mock.lastCall[0]).toContain(`<img src="${PICNIC}" alt="Church picnic" width="600">`);
  });

  test('picks a picture already uploaded', async () => {
    const onChange = vi.fn();
    const images = pictures();
    const user = userEvent.setup();
    render(<Editor onChange={onChange} images={images} />);

    await intoTheText(user);
    await user.click(screen.getByRole('button', { name: 'Picture' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a picture' });
    await user.click(within(dialog).getByRole('tab', { name: 'Uploaded' }));
    await user.click(within(dialog).getByRole('button', { name: 'Church picnic.jpg' }));
    await user.click(within(dialog).getByRole('button', { name: 'Insert' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(images.upload).not.toHaveBeenCalled();
    // No description given: an empty one, so mail apps skip it rather than show the address.
    expect(onChange.mock.lastCall[0]).toContain(`<img src="${PICNIC}" alt="" width="300">`);
  });

  test('says why an upload failed and keeps the dialog open', async () => {
    const onChange = vi.fn();
    const images = pictures({ upload: vi.fn(async () => Promise.reject(new Error('Choose a JPEG, PNG, GIF or WebP picture up to 5 MB.'))) });
    const user = userEvent.setup();
    render(<Editor onChange={onChange} images={images} />);

    await user.click(screen.getByRole('button', { name: 'Picture' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a picture' });
    await user.upload(dialog.querySelector('input[type="file"]'), jpeg());
    await user.click(within(dialog).getByRole('button', { name: 'Insert' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Choose a JPEG, PNG, GIF or WebP picture up to 5 MB.');
    expect(onChange).not.toHaveBeenCalled();
  });

  test('a pasted picture is uploaded and inserted', async () => {
    const onChange = vi.fn();
    let finish;
    const images = pictures({ upload: vi.fn(() => new Promise((resolve) => (finish = resolve))) });
    const user = userEvent.setup();
    render(<Editor onChange={onChange} images={images} />);

    await intoTheText(user);
    fireEvent.paste(screen.getByRole('textbox', { name: 'Message' }), {
      clipboardData: { files: [jpeg('pasted.jpg')], types: ['Files'], getData: () => '' },
    });

    expect(await screen.findByRole('status')).toHaveTextContent('Uploading picture…');
    expect(images.upload).toHaveBeenCalledWith(expect.objectContaining({ name: 'pasted.jpg' }));
    finish({ url: PICNIC, width: 450 });
    await waitFor(() => expect(onChange.mock.lastCall?.[0]).toContain(`<img src="${PICNIC}" alt="" width="450">`));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  test('says so when a pasted picture fails to upload', async () => {
    const onChange = vi.fn();
    const images = pictures({ upload: vi.fn(async () => Promise.reject(new Error('We couldn’t upload the picture just now. Try again in a minute.'))) });
    render(<Editor onChange={onChange} images={images} />);

    fireEvent.paste(screen.getByRole('textbox', { name: 'Message' }), {
      clipboardData: { files: [jpeg()], types: ['Files'], getData: () => '' },
    });

    expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t upload the picture just now. Try again in a minute.');
    expect(onChange).not.toHaveBeenCalled();
  });

  test('leaves out pictures in text pasted from elsewhere, which emails can’t carry', async () => {
    const onChange = vi.fn();
    render(<Editor initial="<p></p>" onChange={onChange} images={pictures()} />);

    fireEvent.paste(screen.getByRole('textbox', { name: 'Message' }), {
      clipboardData: {
        files: [],
        types: ['text/html', 'text/plain'],
        getData: (type) => (type === 'text/html' ? '<p>From a page</p><img src="https://evil.example/x.png">' : 'From a page'),
      },
    });

    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onChange.mock.lastCall[0]).toContain('From a page');
    expect(onChange.mock.lastCall[0]).not.toContain('<img');
  });

  test('read-only, it shows the pictures with their descriptions', () => {
    render(<RichTextEditor label="Preview" value={`<p>Hi</p><img src="${PICNIC}" alt="Church picnic" width="600">`} readOnly />);

    expect(screen.getByRole('img', { name: 'Church picnic' })).toHaveAttribute('src', PICNIC);
  });
});
