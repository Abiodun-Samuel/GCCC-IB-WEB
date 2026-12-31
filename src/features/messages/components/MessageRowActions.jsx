import { CircleSlash, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { CancelMessageDialog } from './CancelMessageDialog';

/**
 * A message row's actions: open it, and cancel it while it's still scheduled
 * (its sender, or a leader: `can.cancel`).
 * @param {{ message: { id: string, subject: string, can: { cancel: boolean } } }} props
 */
export function MessageRowActions({ message }) {
  const navigate = useNavigate();
  const [cancelling, setCancelling] = useState(false);
  const items = [
    { id: 'open', label: 'Open', icon: ExternalLink, onAction: () => navigate(`/dashboard/messages/${message.id}`) },
    message.can.cancel && { id: 'cancel', label: 'Cancel', icon: CircleSlash, tone: 'danger', onAction: () => setCancelling(true) },
  ].filter(Boolean);

  return (
    <>
      <RowActions label={`Actions for ${message.subject}`} items={items} />
      <CancelMessageDialog messageId={message.id} isOpen={cancelling} onOpenChange={setCancelling} />
    </>
  );
}
