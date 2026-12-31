import { CircleSlash, Copy, ExternalLink, FilePen, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { useDuplicate } from '../hooks/useDuplicate';
import { newsletterPath } from '../utils/paths';
import { CancelNewsletterDialog } from './CancelNewsletterDialog';
import { DeleteDraftDialog } from './DeleteDraftDialog';

/**
 * A newsletter row's menu (ADR 0067): open or edit it, start another from
 * it, and what its state allows: delete a draft, take a scheduled one back,
 * stop one going out.
 * @param {{ newsletter: object }} props
 */
export function NewsletterRowActions({ newsletter }) {
  const navigate = useNavigate();
  const duplicate = useDuplicate();
  const [open, setOpen] = useState(null);
  const { id, status, subject } = newsletter;
  const draft = status === 'draft';

  const items = [
    { id: 'open', label: draft ? 'Edit' : 'Open', icon: draft ? Pencil : ExternalLink, onAction: () => navigate(newsletterPath(id), { state: { status } }) },
    { id: 'duplicate', label: 'Duplicate', icon: Copy, onAction: () => duplicate.start(id) },
    status === 'scheduled' && { id: 'cancel', label: 'Back to a draft', icon: FilePen, onAction: () => setOpen('cancel') },
    status === 'sending' && { id: 'cancel', label: 'Stop sending', icon: CircleSlash, tone: 'danger', onAction: () => setOpen('cancel') },
    draft && { id: 'delete', label: 'Delete', icon: Trash2, tone: 'danger', onAction: () => setOpen('delete') },
  ].filter(Boolean);

  return (
    <>
      <RowActions label={`Actions for ${subject}`} items={items} />
      <CancelNewsletterDialog newsletter={newsletter} isOpen={open === 'cancel'} onOpenChange={(isOpen) => setOpen(isOpen ? 'cancel' : null)} />
      <DeleteDraftDialog newsletter={newsletter} isOpen={open === 'delete'} onOpenChange={(isOpen) => setOpen(isOpen ? 'delete' : null)} />
    </>
  );
}
