import { CalendarHeart, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { useDeleteVerse, useSaveVerse } from '../api/useVerses';
import { PinVerseDialog } from './PinVerseDialog';
import { VerseDialog } from './VerseDialog';

/**
 * A verse's actions (phase M): Choose for a day (a shown one); Hide or Show;
 * and for the church's own verses Edit and Delete. Built-in verses are only
 * hidden or shown.
 * @param {{ verse: { id: string, reference: string, text: string, translation: string, builtin: boolean, active: boolean }, timeZone: string }} props
 */
export function VerseRowActions({ verse, timeZone }) {
  const toast = useToast();
  const save = useSaveVerse();
  const remove = useDeleteVerse();
  const [open, setOpen] = useState(null);

  const setShown = (active) =>
    save.mutate(
      { id: verse.id, body: { active } },
      {
        onSuccess: () => toast.success(active ? `${verse.reference} shown` : `${verse.reference} hidden`),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );

  const items = [
    ...(verse.active ? [{ id: 'pin', label: 'Choose for a day', icon: CalendarHeart, onAction: () => setOpen('pin') }] : []),
    ...(verse.builtin ? [] : [{ id: 'edit', label: 'Edit', icon: Pencil, onAction: () => setOpen('edit') }]),
    verse.active
      ? { id: 'hide', label: 'Hide', icon: EyeOff, onAction: () => setShown(false) }
      : { id: 'show', label: 'Show', icon: Eye, onAction: () => setShown(true) },
    ...(verse.builtin ? [] : [{ id: 'delete', label: 'Delete', icon: Trash2, tone: 'danger', onAction: () => setOpen('delete') }]),
  ];

  return (
    <>
      <RowActions label={`Actions for ${verse.reference}`} items={items} />
      {open === 'edit' && <VerseDialog verse={verse} onClose={() => setOpen(null)} />}
      {open === 'pin' && <PinVerseDialog verse={verse} timeZone={timeZone} onClose={() => setOpen(null)} />}
      <ConfirmDialog
        isOpen={open === 'delete'}
        onOpenChange={(isOpen) => !isOpen && setOpen(null)}
        title={`Delete ${verse.reference}?`}
        message="It leaves the verses’ turn, and any day it was chosen for takes the next verse instead. This can’t be undone."
        confirmLabel="Delete verse"
        tone="danger"
        onConfirm={() =>
          remove.mutateAsync(verse.id).then(
            () => toast.success('Verse deleted'),
            (error) => {
              toast.error(errorMessage(error));
              throw error;
            },
          )
        }
      />
    </>
  );
}
