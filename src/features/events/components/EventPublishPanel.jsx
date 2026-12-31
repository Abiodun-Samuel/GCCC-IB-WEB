import { Megaphone } from 'lucide-react';
import { SwitchField } from '@/components/ui/FormControls/FormControls';
import { EditorCard } from './EditorCard';

/**
 * Who sees the event: published, and featured on the homepage; on a wide
 * screen the form's buttons follow under a rule.
 * @param {{ control: object, children?: React.ReactNode }} props `children`: the buttons
 */
export function EventPublishPanel({ control, children }) {
  return (
    <EditorCard title="Who sees it" icon={Megaphone}>
      <SwitchField control={control} name="published" label="Published" description="Everyone signed in sees it, and it has a public page." />
      <SwitchField control={control} name="featured" label="Featured" description="On the homepage until it’s over." />
      {children && <div className="border-t border-line pt-5">{children}</div>}
    </EditorCard>
  );
}
