import { Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { useResetMessageTemplate } from '../api/useMessages';
import { isAppTemplate } from '../utils/placeholders';
import { DeleteTemplateDialog } from './DeleteTemplateDialog';

/**
 * A template row's actions for leaders: change it, and delete it; the app's
 * own templates (the welcome, the birthday greeting) can't be deleted, only
 * reset to the default (ADRs 0023, 0025). (Anyone starts a message from a
 * template in the composer.)
 * @param {{ template: { id: string, name: string, kind: string | null, can_delete: boolean } }} props
 */
export function TemplateRowActions({ template }) {
  const navigate = useNavigate();
  const toast = useToast();
  const reset = useResetMessageTemplate();
  const [open, setOpen] = useState(null);
  const items = [
    { id: 'edit', label: 'Edit', icon: Pencil, onAction: () => navigate(`/dashboard/messages/templates/${template.id}`) },
    ...(isAppTemplate(template) ? [{ id: 'reset', label: 'Reset to the default', icon: RotateCcw, onAction: () => setOpen('reset') }] : []),
    ...(template.can_delete ? [{ id: 'delete', label: 'Delete', icon: Trash2, tone: 'danger', onAction: () => setOpen('delete') }] : []),
  ];

  return (
    <>
      <RowActions label={`Actions for ${template.name}`} items={items} />
      <DeleteTemplateDialog template={template} isOpen={open === 'delete'} onOpenChange={(isOpen) => setOpen(isOpen ? 'delete' : null)} />
      <ConfirmDialog
        isOpen={open === 'reset'}
        onOpenChange={(isOpen) => !isOpen && setOpen(null)}
        title="Reset to the default?"
        message="Its name, subject and words go back to the app’s default. Your changes are lost."
        confirmLabel="Reset to the default"
        onConfirm={() =>
          reset.mutateAsync(template.id).then(
            () => toast.success(`${template.name} reset to the default`),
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
