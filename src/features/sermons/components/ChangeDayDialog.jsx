import { useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { Modal } from '@/components/ui/Modal/Modal';
import { RadioGroup } from '@/components/ui/RadioGroup/RadioGroup';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { plural } from '@/lib/format/format';
import { useUpdateSermon, useUpdateSermons } from '../api/useSermons';
import { SERMON_DAYS } from '../utils/sermonDays';

/** Back to the day group of its date: fetches work it out again. */
const FROM_ITS_DATE = { value: 'auto', label: 'From its date' };

/**
 * Putting sermons in another day group (phase S), for a sermon whose date on
 * YouTube is wrong: kept through every fetch until "From its date".
 * @param {{
 *   sermons: { id: string, title: string }[],
 *   isOpen: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   onChanged: () => void,
 * }} props
 */
export function ChangeDayDialog({ sermons, isOpen, onOpenChange, onChanged }) {
  const [day, setDay] = useState(null);
  const one = useUpdateSermon();
  const many = useUpdateSermons();
  const toast = useToast();
  const count = plural(sermons.length, 'sermon', 'sermons');
  const title = sermons.length === 1 ? `Change the day of ${sermons[0].title}` : `Change the day of ${count}`;

  const close = (open) => {
    if (!open) setDay(null);
    onOpenChange(open);
  };
  const save = () => {
    const done = {
      onSuccess: () => {
        toast.success(sermons.length === 1 ? 'Day changed.' : `${count} changed.`);
        setDay(null);
        onChanged();
      },
      onError: (error) => toast.error(errorMessage(error)),
    };
    if (sermons.length === 1) one.mutate({ id: sermons[0].id, changes: { day } }, done);
    else many.mutate({ ids: sermons.map((sermon) => sermon.id), changes: { day } }, done);
  };

  return (
    <Modal title={title} isOpen={isOpen} onOpenChange={close}>
      <div className="flex flex-col gap-5">
        <RadioGroup label="Day" value={day} onChange={setDay} options={[FROM_ITS_DATE, ...SERMON_DAYS]} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => close(false)}>
            Cancel
          </Button>
          <Button onClick={save} disabled={day === null} loading={one.isPending || many.isPending}>
            Save
          </Button>
        </div>
      </div>
    </Modal>
  );
}
