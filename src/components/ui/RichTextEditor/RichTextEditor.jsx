import { Image } from '@tiptap/extension-image';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect, useId, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { FIELD_ERROR_CLASSES, FieldErrorText } from '../FormField/FieldErrorText';
import { EditorToolbar } from './EditorToolbar';
import { isSafeLink } from './LinkDialog';
import './RichTextEditor.css';

/** How the words look, editing or reading: the email's own blocks, on the type scale. */
const CONTENT = cn(
  'text-ui text-ink [&>*:first-child]:mt-0 [&>*:last-child]:mb-0',
  '[&_p]:my-2 [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-section [&_h2]:font-semibold [&_h3]:mt-3 [&_h3]:mb-1.5 [&_h3]:font-semibold',
  '[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_li_p]:my-0.5',
  '[&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:border-line-strong [&_blockquote]:pl-3 [&_blockquote]:text-ink-muted',
  '[&_a]:text-accent [&_a]:underline',
  '[&_img]:my-2 [&_img]:block [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-inner',
);

/** The widest a picture is set: the email's own width (MessageHtml keeps the same limit). */
const MAX_PICTURE_WIDTH = 600;

/**
 * A picture as a block of its own, by address, description and width only
 * (what the server keeps). Never written into the email (no data: URLs), and
 * never from Markdown typed in, which could point anywhere.
 */
const Picture = Image.extend({
  addAttributes: () => ({ src: { default: null }, alt: { default: null }, width: { default: null } }),
  addInputRules: () => [],
}).configure({ inline: false, allowBase64: false });

/** The picture files in a paste or a drop. */
const pictureFiles = (transfer) => [...(transfer?.files ?? [])].filter((file) => file.type.startsWith('image/'));

/** Pictures in text pasted from elsewhere can't go in an email (only uploaded ones can), so they're left out. */
const withoutPictures = (html) => html.replace(/<img\b[^>]*>/gi, '');

/**
 * The blocks and marks an email message may have; the server keeps the same
 * set (MessageHtml). Anything else (a script, a table, a javascript: link) is
 * dropped when content is read in, so the read-only view is safe for stored HTML.
 */
const extensions = [
  StarterKit.configure({
    code: false,
    codeBlock: false,
    horizontalRule: false,
    heading: { levels: [2, 3] },
    link: { openOnClick: false, autolink: true, isAllowedUri: (url) => isSafeLink(url) },
  }),
  Picture,
];

/** A stored picture's attributes in the email: no wider than the email. */
const pictureAttributes = ({ url, alt = '', width }) => ({
  src: url,
  alt,
  width: width ? Math.min(width, MAX_PICTURE_WIDTH) : null,
});

/**
 * Formatted text for an email (TipTap): bold, italic, underline, a heading,
 * lists, quotes, links and pictures, as HTML. `readOnly` shows stored HTML
 * formatted, safely and with nothing to edit (a preview, a sent message): the
 * editor's schema rebuilds it, so no raw HTML reaches the page. Lazy-loaded
 * with the pages that use it.
 * @param {{
 *   label: string,
 *   value: string,
 *   onChange?: (html: string) => void,
 *   hint?: string,
 *   error?: string,
 *   readOnly?: boolean,
 *   insertables?: { label: string, value: string }[],
 *   images?: import('./InsertImageDialog').PictureSource,
 *   className?: string,
 * }} props `insertables` adds an Insert menu that puts its `value` in at the
 *   cursor (a placeholder such as {first_name}). `images` (phase B) adds
 *   Picture to the toolbar, and uploads picture files pasted or dropped in,
 *   putting each in where it landed.
 */
export function RichTextEditor({ label, value, onChange, hint, error, readOnly = false, insertables, images, className }) {
  const id = useId();
  const labelId = `${id}-label`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ');
  const [uploading, setUploading] = useState(0);
  const [pictureError, setPictureError] = useState(null);
  // The latest source, for the paste and drop handlers the editor keeps.
  const imagesRef = useRef(images);
  useEffect(() => {
    imagesRef.current = images;
  });

  const editor = useEditor({
    extensions,
    // Its base rules are in RichTextEditor.css: the website's CSP lets in no style element it would write.
    injectCSS: false,
    content: value,
    editable: !readOnly,
    onUpdate: ({ editor: current }) => onChange?.(current.getHTML()),
  });

  // Name the editing area, link its hint and error, and take pictures pasted or dropped in.
  useEffect(() => {
    if (!editor) return;
    // TipTap names its area a text box unless told otherwise; read-only, it's just the words.
    const attributes = readOnly
      ? { class: CONTENT, role: 'presentation' }
      : {
          class: cn(CONTENT, 'min-h-40 px-3.5 py-2 text-control outline-none pointer-coarse:text-base'),
          role: 'textbox',
          'aria-multiline': 'true',
          'aria-labelledby': labelId,
          ...(describedBy ? { 'aria-describedby': describedBy } : {}),
          ...(error ? { 'aria-invalid': 'true' } : {}),
        };

    /** Uploads each file, then puts it in at `at` (a drop) or the cursor (a paste). */
    const addPictures = (files, at) => {
      setPictureError(null);
      for (const file of files) {
        setUploading((count) => count + 1);
        imagesRef.current
          .upload(file)
          .then(
            (stored) => {
              const picture = { type: 'image', attrs: pictureAttributes(stored) };
              if (at === null) editor.chain().focus().insertContent(picture).run();
              else editor.chain().insertContentAt(Math.min(at, editor.state.doc.content.size), picture).run();
            },
            (failure) => setPictureError(failure instanceof Error ? failure.message : 'The picture didn’t upload. Try again.'),
          )
          .finally(() => setUploading((count) => count - 1));
      }
    };

    editor.setOptions({
      editorProps: {
        attributes,
        transformPastedHTML: withoutPictures,
        handlePaste: (_view, event) => {
          const files = pictureFiles(event.clipboardData);
          if (!imagesRef.current || files.length === 0) return false;
          addPictures(files, null);
          return true;
        },
        handleDrop: (view, event, _slice, moved) => {
          const files = pictureFiles(event.dataTransfer);
          if (moved || !imagesRef.current || files.length === 0) return false;
          event.preventDefault();
          addPictures(files, view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos ?? null);
          return true;
        },
      },
    });
  }, [editor, readOnly, labelId, describedBy, error]);

  // A new value from outside (a template picked, a preview refilled) replaces the text.
  useEffect(() => {
    if (editor && value !== editor.getHTML()) editor.commands.setContent(value ?? '', { emitUpdate: false });
  }, [editor, value]);

  if (readOnly) {
    return (
      <section aria-label={label} className={className}>
        <EditorContent editor={editor} />
      </section>
    );
  }

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <span id={labelId} className="text-ui font-medium text-ink">
        {label}
      </span>
      <div
        className={cn(
          'rounded-control border bg-surface transition-colors',
          error ? 'border-danger-solid' : 'border-line hover:border-line-strong focus-within:border-focus',
        )}
      >
        {editor && (
          <EditorToolbar
            editor={editor}
            insertables={insertables}
            images={images}
            onInsertPicture={(picture) => editor.chain().focus().insertContent({ type: 'image', attrs: pictureAttributes(picture) }).run()}
          />
        )}
        <EditorContent editor={editor} />
      </div>
      {images && (
        <p role="status" className="text-caption text-ink-muted empty:hidden">
          {uploading > 0 ? 'Uploading picture…' : ''}
        </p>
      )}
      {pictureError && (
        <p role="alert" className={FIELD_ERROR_CLASSES}>
          <FieldErrorText>{pictureError}</FieldErrorText>
        </p>
      )}
      {hint && (
        <p id={hintId} className="text-caption text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className={FIELD_ERROR_CLASSES}>
          <FieldErrorText>{error}</FieldErrorText>
        </p>
      )}
    </div>
  );
}
