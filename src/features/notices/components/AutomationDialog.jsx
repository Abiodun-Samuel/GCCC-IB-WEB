import { useId, useState } from 'react';
import { Alert } from '@/components/ui/Alert/Alert';
import { Button } from '@/components/ui/Button/Button';
import { Modal } from '@/components/ui/Modal/Modal';
import { RadioGroup } from '@/components/ui/RadioGroup/RadioGroup';
import { Select } from '@/components/ui/Select/Select';
import { Switch } from '@/components/ui/Switch/Switch';
import { useToast } from '@/components/ui/Toast/Toast';
import { useSetAutomation } from '../api/useNotices';
import { BY_HAND_OPTIONS, HOUR_OPTIONS, saveError } from '../utils/notices';

/**
 * How one automatic message goes (round C2, spec 18.7): emailed by the app
 * or not, whom someone is asked to send it to by WhatsApp, and for
 * the birthday greeting the hour it goes. Mount it only while it's open.
 * @param {{ automation: { automation: string, label: string, email: boolean, by_hand: string, send_at: string | null }, onClose: () => void }} props
 */
export function AutomationDialog({ automation, onClose }) {
  const toast = useToast();
  const save = useSetAutomation();
  const formId = useId();
  const [email, setEmail] = useState(automation.email);
  const [byHand, setByHand] = useState(automation.by_hand);
  const [sendAt, setSendAt] = useState(automation.send_at);
  const timed = automation.send_at !== null;

  const submit = (event) => {
    event.preventDefault();
    save.mutate(
      { automation: automation.automation, email, by_hand: byHand, ...(timed ? { send_at: sendAt } : {}) },
      {
        onSuccess: () => {
          toast.success(`Saved how ${automation.label} goes`);
          onClose();
        },
      },
    );
  };

  return (
    <Modal title={automation.label} isOpen onOpenChange={(open) => !open && onClose()}>
      <form id={formId} noValidate onSubmit={submit} className="flex flex-col gap-6">
        {save.error && (
          <Alert variant="error">
            <p>{saveError(save.error)}</p>
          </Alert>
        )}
        <div className="flex flex-col gap-1.5">
          <Switch label="Email it by itself" isSelected={email} onChange={setEmail} />
          <p className="text-caption text-ink-muted">To everyone who can be emailed. Nobody gets it twice.</p>
        </div>
        {timed && <Select label="Time" options={HOUR_OPTIONS} value={sendAt} onChange={setSendAt} />}
        <div className="flex flex-col gap-1.5">
          <RadioGroup
            label="Ask someone to send it by WhatsApp to"
            options={BY_HAND_OPTIONS}
            value={byHand}
            onChange={setByHand}
          />
          <p className="text-caption text-ink-muted">
            Their follow-up person is asked, else whoever gets the notice about it.
          </p>
        </div>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  );
}
