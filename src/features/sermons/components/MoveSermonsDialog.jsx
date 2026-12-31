import { useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { Modal } from '@/components/ui/Modal/Modal';
import { RadioGroup } from '@/components/ui/RadioGroup/RadioGroup';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { plural } from '@/lib/format/format';
import { useUpdateSermon, useUpdateSermons } from '../api/useSermons';

/**
 * Moving sermons to another playlist (owner, 2026-12-11: "admins can move a
 * video to another group"), to none, or back to YouTube's own grouping.
 * A move sticks through every fetch until "Follow YouTube".
 * @param {{
 *   sermons: { id: string, title: string }[],
 *   groups: { id: string, title: string, hidden?: boolean }[],
 *   isOpen: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   onMoved: () => void,
 * }} props
 */
export function MoveSermonsDialog({ sermons, groups, isOpen, onOpenChange, onMoved }) {
  const [group, setGroup] = useState(null);
  const one = useUpdateSermon();
  const many = useUpdateSermons();
  const toast = useToast();
  const title = sermons.length === 1 ? `Move ${sermons[0].title}` : `Move ${plural(sermons.length, 'sermon', 'sermons')}`;

  const close = (open) => {
    if (!open) setGroup(null);
    onOpenChange(open);
  };
  const move = () => {
    const done = {
      onSuccess: () => {
        toast.success(sermons.length === 1 ? 'Moved.' : `${plural(sermons.length, 'sermon', 'sermons')} moved.`);
        setGroup(null);
        onMoved();
      },
      onError: (error) => toast.error(errorMessage(error)),
    };
    if (sermons.length === 1) one.mutate({ id: sermons[0].id, changes: { group } }, done);
    else many.mutate({ ids: sermons.map((sermon) => sermon.id), changes: { group } }, done);
  };

  return (
    <Modal title={title} isOpen={isOpen} onOpenChange={close}>
      <div className="flex flex-col gap-5">
        <RadioGroup
          label="Playlist"
          value={group}
          onChange={setGroup}
          options={[
            ...groups.map((choice) => ({ value: choice.id, label: choice.hidden ? `${choice.title} (hidden)` : choice.title })),
            { value: 'none', label: 'No playlist' },
            { value: 'auto', label: 'Follow YouTube: back to its playlist there' },
          ]}
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => close(false)}>
            Cancel
          </Button>
          <Button onClick={move} disabled={group === null} loading={one.isPending || many.isPending}>
            Move
          </Button>
        </div>
      </div>
    </Modal>
  );
}
