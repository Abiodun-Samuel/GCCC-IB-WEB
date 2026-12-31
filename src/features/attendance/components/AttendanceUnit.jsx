import { UsersRound } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { Select } from '@/components/ui/Select/Select';
import { useToast } from '@/components/ui/Toast/Toast';
import { useUnits } from '@/features/units';
import { useChooseAttendanceUnit } from '../api/useAttendance';

const NO_UNIT = 'none';

/** Chooses the unit that records attendance, or none (the admins alone). Mount it only while it's open. */
function ChooseUnitDialog({ unit, onClose }) {
  const toast = useToast();
  const units = useUnits();
  const choose = useChooseAttendanceUnit();
  const [chosen, setChosen] = useState(unit?.id ?? NO_UNIT);
  const [error, setError] = useState(null);
  // The Follow-up unit has a job of its own (the API refuses it too).
  const options = [
    { value: NO_UNIT, label: 'No unit, the admins only' },
    ...(units.data ?? [])
      .filter((each) => each.kind !== 'follow_up')
      .map((each) => ({ value: each.id, label: each.name })),
  ];

  const onSave = () => {
    setError(null);
    choose.mutate(chosen === NO_UNIT ? null : chosen, {
      onSuccess: () => {
        toast.success('Unit saved');
        onClose();
      },
      onError: setError,
    });
  };

  return (
    <Modal title="Who records attendance" isOpen onOpenChange={(open) => !open && onClose()}>
      <div className="flex flex-col gap-5">
        <FormError error={error} />
        <p className="text-ui text-ink-muted">
          Its members record attendance after each service; its leader and assistant leader finalise it.
          Admins always can.
        </p>
        <Select
          label="Unit"
          options={options}
          value={chosen}
          onChange={setChosen}
          isDisabled={units.isPending}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={choose.isPending}>
            Cancel
          </Button>
          <Button onClick={onSave} loading={choose.isPending}>
            Save
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/**
 * Which unit records attendance, and for the admins the way to choose
 * another (phase M, phase O: any unit but Follow-up, or none).
 * @param {{ unit: { id: string, name: string } | null, canChoose: boolean }} props
 */
export function AttendanceUnit({ unit, canChoose }) {
  const [choosing, setChoosing] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-control border border-line bg-surface px-4 py-3">
      <p className="flex min-w-0 flex-1 basis-64 items-center gap-2 text-ui text-ink-muted">
        <UsersRound className="size-4 shrink-0" aria-hidden="true" />
        <span>
          {unit
            ? `The ${unit.name} unit records attendance; its leaders finalise it.`
            : 'No unit records attendance yet, so only the admins do.'}
        </span>
      </p>
      {canChoose && (
        <Button variant="secondary" size="sm" onClick={() => setChoosing(true)}>
          Change the unit
        </Button>
      )}
      {choosing && <ChooseUnitDialog unit={unit} onClose={() => setChoosing(false)} />}
    </div>
  );
}
