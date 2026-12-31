import { Alert } from '@/components/ui/Alert/Alert';
import { Button } from '@/components/ui/Button/Button';
import { CopyField } from '@/components/ui/CopyField/CopyField';
import { Modal } from '@/components/ui/Modal/Modal';
import { REPORTS_KEY_NAME } from '../utils/reports';

/**
 * The key just made for ZeptoMail's reports, to copy now: the app never
 * shows it again. Mount it only while it's open.
 * @param {{ reportsKey: string, onClose: () => void }} props
 */
export function ReportsKeyDialog({ reportsKey, onClose }) {
  return (
    <Modal title="The key for ZeptoMail’s reports" isOpen onOpenChange={(open) => !open && onClose()}>
      <div className="flex flex-col gap-5">
        <Alert variant="warning" title="Copy it now">
          It isn’t shown again. Keep it like a password: if it’s lost, or someone else sees it, make a new one.
        </Alert>
        <CopyField label="Authorization key" value={REPORTS_KEY_NAME} />
        <CopyField label="Key value" value={reportsKey} hint="Paste both in ZeptoMail, in the webhook’s boxes with these names." />
        <Button className="self-end" onClick={onClose}>
          Done
        </Button>
      </div>
    </Modal>
  );
}
