import { useEditorState } from '@tiptap/react';
import { Bold, Braces, Heading2, ImagePlus, Italic, Link2, List, ListOrdered, Quote, Underline } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Button as AriaButton, ToggleButton, Toolbar } from 'react-aria-components';
import { cn } from '@/lib/cn';
import { CONTROL_HEIGHT, CONTROL_SQUARE_SM, FOCUS_RING } from '../controlSize';
import { DropdownMenu } from '../DropdownMenu/DropdownMenu';
import { LinkDialog } from './LinkDialog';

// The picture dialog brings react-aria's drag and drop, which would push the
// editor's chunk past Vite's 500 kB warning, so it loads on its own: after the
// toolbar shows Picture, before anyone presses it.
const loadInsertImageDialog = () => import('./InsertImageDialog');
const InsertImageDialog = lazy(async () => ({ default: (await loadInsertImageDialog()).InsertImageDialog }));

const BUTTON =
  `inline-flex items-center justify-center rounded-inner text-ink-muted transition-colors hover:bg-surface hover:text-ink data-[selected]:bg-accent-soft data-[selected]:text-accent ${CONTROL_SQUARE_SM}`;

/** Each formatting button: its name, icon, whether it's on, and what it toggles. */
const FORMATS = [
  { name: 'Bold', icon: Bold, isOn: (e) => e.isActive('bold'), toggle: (c) => c.toggleBold() },
  { name: 'Italic', icon: Italic, isOn: (e) => e.isActive('italic'), toggle: (c) => c.toggleItalic() },
  { name: 'Underline', icon: Underline, isOn: (e) => e.isActive('underline'), toggle: (c) => c.toggleUnderline() },
  { name: 'Heading', icon: Heading2, isOn: (e) => e.isActive('heading', { level: 2 }), toggle: (c) => c.toggleHeading({ level: 2 }) },
  { name: 'Bulleted list', icon: List, isOn: (e) => e.isActive('bulletList'), toggle: (c) => c.toggleBulletList() },
  { name: 'Numbered list', icon: ListOrdered, isOn: (e) => e.isActive('orderedList'), toggle: (c) => c.toggleOrderedList() },
  { name: 'Quote', icon: Quote, isOn: (e) => e.isActive('blockquote'), toggle: (c) => c.toggleBlockquote() },
];

function Divider() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px bg-line" />;
}

/** The link button and its dialog. With nothing selected, the address goes in as the link's words. */
function LinkButton({ editor, isOn }) {
  const [isOpen, setOpen] = useState(false);
  const currentHref = isOn ? (editor.getAttributes('link').href ?? null) : null;

  const save = (href) => {
    const chain = editor.chain().focus().extendMarkRange('link');
    if (editor.state.selection.empty && !isOn) {
      chain.insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] }).run();
    } else {
      chain.setLink({ href }).run();
    }
    setOpen(false);
  };
  const remove = () => {
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    setOpen(false);
  };

  return (
    <>
      <ToggleButton aria-label="Link" isSelected={isOn} onChange={() => setOpen(true)} className={cn(BUTTON, FOCUS_RING)}>
        <Link2 className="size-4.5" aria-hidden="true" />
      </ToggleButton>
      <LinkDialog isOpen={isOpen} onOpenChange={setOpen} currentHref={currentHref} onSave={save} onRemove={remove} />
    </>
  );
}

/** The picture button and its dialog (phase B): the picture goes in at the cursor. */
function PictureButton({ images, onInsert }) {
  const [isOpen, setOpen] = useState(false);

  useEffect(() => {
    // A failed early load is retried when the dialog first renders, which reports it.
    loadInsertImageDialog().catch(() => {});
  }, []);

  return (
    <>
      <AriaButton aria-label="Picture" onPress={() => setOpen(true)} className={cn(BUTTON, FOCUS_RING)}>
        <ImagePlus className="size-4.5" aria-hidden="true" />
      </AriaButton>
      <Suspense fallback={null}>
        <InsertImageDialog
          isOpen={isOpen}
          onOpenChange={setOpen}
          images={images}
          onInsert={(picture) => {
            setOpen(false);
            onInsert(picture);
          }}
        />
      </Suspense>
    </>
  );
}

/**
 * The formatting buttons over a RichTextEditor, one toolbar (arrow keys move
 * between them). `insertables` adds an Insert menu of words to put in;
 * `images` adds Picture, and `onInsertPicture` puts the chosen one in.
 * @param {{
 *   editor: import('@tiptap/react').Editor,
 *   insertables?: { label: string, value: string }[],
 *   images?: import('./InsertImageDialog').PictureSource,
 *   onInsertPicture?: (picture: { url: string, width?: number | null, alt: string }) => void,
 * }} props
 */
export function EditorToolbar({ editor, insertables = [], images, onInsertPicture }) {
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      ...Object.fromEntries(FORMATS.map((format) => [format.name, format.isOn(current)])),
      link: current.isActive('link'),
    }),
  });

  return (
    <Toolbar aria-label="Formatting" className="flex flex-wrap items-center gap-0.5 rounded-t-control border-b border-line bg-surface-muted p-1">
      {FORMATS.map(({ name, icon: Icon, toggle }, index) => (
        <span key={name} className="contents">
          {(index === 3 || index === 4) && <Divider />}
          <ToggleButton
            aria-label={name}
            isSelected={active[name]}
            onChange={() => toggle(editor.chain().focus()).run()}
            className={cn(BUTTON, FOCUS_RING)}
          >
            <Icon className="size-4.5" aria-hidden="true" />
          </ToggleButton>
        </span>
      ))}
      <Divider />
      <LinkButton editor={editor} isOn={active.link} />
      {images && onInsertPicture && <PictureButton images={images} onInsert={onInsertPicture} />}
      {insertables.length > 0 && (
        <>
          <Divider />
          <DropdownMenu
            trigger={
              <>
                <Braces className="size-4.5" aria-hidden="true" />
                Insert
              </>
            }
            triggerClassName={cn(CONTROL_HEIGHT.sm, 'min-w-0 px-2 text-ui text-ink-muted hover:bg-surface hover:text-ink', FOCUS_RING)}
            items={insertables.map((item) => ({
              id: item.value,
              label: item.label,
              onAction: () => editor.chain().focus().insertContent(item.value).run(),
            }))}
          />
        </>
      )}
    </Toolbar>
  );
}
