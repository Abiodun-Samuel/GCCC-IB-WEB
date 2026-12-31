import { CirclePlay, Pause, Play } from 'lucide-react';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { usePauseScheduledTask, useRunScheduledTask } from '../api/useBackgroundWork';

/**
 * A scheduled task's actions: Run now, and Pause or Resume where the task
 * can be paused (the minute run can't). A task already running says so (409).
 * @param {{ task: { key: string, name: string, can_pause: boolean, paused: boolean } }} props
 */
export function TaskActions({ task }) {
  const toast = useToast();
  const run = useRunScheduledTask();
  const pause = usePauseScheduledTask();
  const failed = (error) => toast.error(errorMessage(error));

  const items = [
    {
      id: 'run',
      label: 'Run now',
      icon: Play,
      onAction: () =>
        run.mutate(task.key, { onSuccess: () => toast.success(`Running “${task.name}” now.`), onError: failed }),
    },
    ...(task.can_pause
      ? [
          {
            id: 'pause',
            label: task.paused ? 'Resume' : 'Pause',
            icon: task.paused ? CirclePlay : Pause,
            onAction: () =>
              pause.mutate(
                { task: task.key, paused: !task.paused },
                {
                  onSuccess: () => toast.success(`${task.paused ? 'Resumed' : 'Paused'} “${task.name}”.`),
                  onError: failed,
                },
              ),
          },
        ]
      : []),
  ];

  return <RowActions label={`Actions for ${task.name}`} items={items} />;
}
