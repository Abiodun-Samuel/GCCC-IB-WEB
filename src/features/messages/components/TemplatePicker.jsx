import { useEffect, useRef, useState } from 'react';
import { Select } from '@/components/ui/Select/Select';
import { useMessageTemplates } from '../api/useMessages';

/**
 * Starting from a template hands it to `onPick`, which copies what it
 * needs. Any template will do, the app's own too: the church's links fill
 * in for any message (phase B). A welcome starts from the template of kind
 * `startKind` once the templates are in. Shows nothing when there are none.
 * @param {{ startKind?: string | null, onPick: (template: object) => void }} props
 */
export function TemplatePicker({ startKind = null, onPick }) {
  const templates = useMessageTemplates();
  const [picked, setPicked] = useState(null);
  const started = useRef(false);
  const all = templates.data ?? [];
  const start = startKind ? all.find((template) => template.kind === startKind) : undefined;

  useEffect(() => {
    if (!start || started.current) return;
    started.current = true;
    onPick(start);
  }, [start, onPick]);

  const options = all.map((template) => ({ value: template.id, label: template.name }));
  if (templates.isSuccess && options.length === 0) return null;

  return (
    <Select
      label="Start from a template"
      optional
      placeholder="Choose a template"
      options={options}
      value={picked ?? start?.id ?? null}
      isDisabled={!templates.isSuccess}
      onChange={(id) => {
        setPicked(id);
        onPick(all.find((template) => template.id === id));
      }}
    />
  );
}
