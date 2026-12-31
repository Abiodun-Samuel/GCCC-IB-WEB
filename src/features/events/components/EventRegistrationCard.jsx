import { Ticket } from 'lucide-react';
import { useWatch } from 'react-hook-form';
import { Alert } from '@/components/ui/Alert/Alert';
import { DateField, RadioField } from '@/components/ui/FormControls/FormControls';
import { REGISTRATION_MODES } from '../utils/labels';
import { EditorCard } from './EditorCard';
import { QuestionsEditor } from './QuestionsEditor';

/**
 * Who may register, and while it's on, when it opens and closes and what
 * people are asked. Its dates and questions are kept while it's off, for
 * turning it back on; one that needs fixing opens them again, so saving is
 * never stopped by something out of sight (phase Q item 6).
 * @param {{ form: { register: Function, control: object, errors: object } }} props
 */
export function EventRegistrationCard({ form }) {
  const { control, errors } = form;
  const mode = useWatch({ control, name: 'registration_mode' });
  const needsFixing = Boolean(errors.registration_opens_on || errors.registration_closes_on || errors.questions);
  const off = mode === 'off';

  return (
    <EditorCard title="Registration" icon={Ticket} description="Whether people register, when, and what they’re asked.">
      <RadioField control={control} name="registration_mode" label="Who may register" options={REGISTRATION_MODES} />
      {(!off || needsFixing) && (
        <>
          {off && (
            <Alert variant="warning" title="Registration is off, but this needs fixing before the event can be saved.">
              Fix it or remove it. Questions are kept for when registration is on.
            </Alert>
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            <DateField control={control} name="registration_opens_on" label="Opens on" optional hint="Leave empty to open now." />
            <DateField control={control} name="registration_closes_on" label="Closes on" optional hint="Leave empty to close when it starts." />
          </div>
          <QuestionsEditor form={form} />
        </>
      )}
    </EditorCard>
  );
}
