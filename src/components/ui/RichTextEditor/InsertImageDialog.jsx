import { ImageUp } from 'lucide-react';
import { useState } from 'react';
import { Button as AriaButton, DropZone, FileTrigger, Text } from 'react-aria-components';
import { cn } from '@/lib/cn';
import { Button, buttonClasses } from '../Button/Button';
import { FIELD_ERROR_CLASSES, FieldErrorText } from '../FormField/FieldErrorText';
import { FormField } from '../FormField/FormField';
import { Input } from '../Input/Input';
import { Modal } from '../Modal/Modal';
import { Tabs } from '../Tabs/Tabs';

/**
 * @typedef {{ url: string, width?: number | null }} Picture a stored picture: its address and width in pixels
 * @typedef {{
 *   upload: (file: File) => Promise<Picture>,
 *   renderLibrary: (props: { selected: Picture | null, onSelect: (picture: Picture) => void }) => React.ReactNode,
 *   accept?: string[],
 * }} PictureSource where an editor's pictures come from: `upload` stores a
 *   file (rejecting with an Error whose message says why not), `renderLibrary`
 *   shows the pictures already stored to pick from, `accept` lists the file
 *   types the picker offers.
 */

/** Choosing or dropping a picture file. */
function FilePicker({ file, accept, onChoose }) {
  const choose = (files) => {
    const chosen = files?.[0];
    if (chosen) onChoose(chosen);
  };

  return (
    <DropZone
      getDropOperation={(types) => ([...(accept ?? [])].some((type) => types.has(type)) || !accept ? 'copy' : 'cancel')}
      onDrop={async (event) => {
        const item = event.items.find((dropped) => dropped.kind === 'file');
        if (item) onChoose(await item.getFile());
      }}
      className="flex flex-col items-center gap-3 rounded-control border border-dashed border-line-strong bg-surface-muted px-4 py-6 text-center data-[drop-target]:border-accent data-[drop-target]:bg-accent-soft"
    >
      <ImageUp className="size-6 text-ink-muted" aria-hidden="true" />
      <Text slot="label" className="text-ui text-ink-muted">
        {file ? <span className="break-all font-medium text-ink">{file.name}</span> : 'Drop a picture here, or choose one.'}
      </Text>
      <FileTrigger acceptedFileTypes={accept} onSelect={choose}>
        <AriaButton className={buttonClasses('secondary', 'sm')}>{file ? 'Choose another picture' : 'Choose a picture'}</AriaButton>
      </FileTrigger>
    </DropZone>
  );
}

/** The dialog's content, mounted afresh each time it opens. */
function InsertImageForm({ images, onInsert }) {
  const [tab, setTab] = useState('upload');
  const [file, setFile] = useState(null);
  const [picked, setPicked] = useState(null);
  const [alt, setAlt] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const ready = tab === 'upload' ? Boolean(file) : Boolean(picked);

  const insert = async (event) => {
    event.preventDefault();
    // The dialog sits in a portal, but React passes its submit up to the page's own form.
    event.stopPropagation();
    if (!ready || busy) return;
    setError(null);
    if (tab === 'uploaded') {
      onInsert({ ...picked, alt: alt.trim() });
      return;
    }
    setBusy(true);
    try {
      const stored = await images.upload(file);
      onInsert({ ...stored, alt: alt.trim() });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'The picture didn’t upload. Try again.');
      setBusy(false);
    }
  };

  return (
    <form onSubmit={insert} noValidate className="flex flex-col gap-5">
      <Tabs
        label="Where the picture comes from"
        selectedKey={tab}
        onSelectionChange={(key) => {
          setTab(key);
          setError(null);
        }}
        items={[
          {
            id: 'upload',
            label: 'Upload',
            content: (
              <FilePicker
                file={file}
                accept={images.accept}
                onChoose={(chosen) => {
                  setFile(chosen);
                  setError(null);
                }}
              />
            ),
          },
          { id: 'uploaded', label: 'Uploaded', content: images.renderLibrary({ selected: picked, onSelect: setPicked }) },
        ]}
      />
      <FormField label="Describe the picture" hint="Read out to people who can’t see it, and shown when a mail app hides pictures." optional>
        {(field) => (
          <Input
            id={field.inputId}
            aria-describedby={field.describedBy}
            value={alt}
            maxLength={150}
            onChange={(event) => setAlt(event.target.value)}
          />
        )}
      </FormField>
      {error && (
        <p role="alert" className={cn(FIELD_ERROR_CLASSES, '-mt-2')}>
          <FieldErrorText>{error}</FieldErrorText>
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-3">
        <Button type="submit" disabled={!ready} loading={busy}>
          {busy ? 'Uploading…' : 'Insert'}
        </Button>
      </div>
    </form>
  );
}

/**
 * Puts a picture in an email (phase B, spec 17.4): upload a new one (chosen
 * or dropped) or pick one already uploaded, with a description for people
 * who can't see it. `onInsert` receives the stored picture and its `alt`.
 * @param {{ isOpen: boolean, onOpenChange: (open: boolean) => void, images: PictureSource, onInsert: (picture: Picture & { alt: string }) => void }} props
 */
export function InsertImageDialog({ isOpen, onOpenChange, images, onInsert }) {
  return (
    <Modal title="Add a picture" isOpen={isOpen} onOpenChange={onOpenChange} className="sm:max-w-2xl">
      {isOpen && <InsertImageForm images={images} onInsert={onInsert} />}
    </Modal>
  );
}
