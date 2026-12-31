import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useFieldArray, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui/Button/Button';
import { SelectField, SwitchField, TextAreaField, TextField } from '@/components/ui/FormControls/FormControls';
import { newQuestion } from '../utils/eventSchema';
import { QUESTION_TYPES } from '../utils/labels';

const MAX_QUESTIONS = 10;

/** One question: its words, what it takes (a choice's options one a line), whether it's needed, and moving it. */
function QuestionRow({ index, count, form: { register, control, errors }, onMove, onRemove }) {
  const type = useWatch({ control, name: `questions.${index}.type` });
  const label = useWatch({ control, name: `questions.${index}.label` });
  const name = label?.trim() || `Question ${index + 1}`;
  const fieldErrors = errors.questions?.[index] ?? {};

  return (
    <li className="flex flex-col gap-4 rounded-control border border-line p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <TextField label={`Question ${index + 1}`} error={fieldErrors.label?.message} maxLength={120} registration={register(`questions.${index}.label`)} />
        </div>
        <SelectField control={control} name={`questions.${index}.type`} label="It takes" options={QUESTION_TYPES} />
        <div className="flex items-end">
          <SwitchField control={control} name={`questions.${index}.required`} label="An answer is needed" />
        </div>
        {type === 'choice' && (
          <div className="sm:col-span-2">
            <TextAreaField
              label="Choices"
              hint="One a line, 2 to 10."
              rows={3}
              error={fieldErrors.options_text?.message}
              registration={register(`questions.${index}.options_text`)}
            />
          </div>
        )}
      </div>
      <div role="group" aria-label={`Move or remove ${name}`} className="flex flex-wrap gap-2">
        <Button size="sm" variant="ghost" onClick={() => onMove(index, index - 1)} disabled={index === 0}>
          <ArrowUp className="size-4" aria-hidden="true" />
          Up
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onMove(index, index + 1)} disabled={index === count - 1}>
          <ArrowDown className="size-4" aria-hidden="true" />
          Down
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onRemove(index)} aria-label={`Remove ${name}`}>
          <Trash2 className="size-4" aria-hidden="true" />
          Remove
        </Button>
      </div>
    </li>
  );
}

/**
 * The event's own registration questions (item 9: "registration form
 * details"): add up to 10, word them, choose what each takes, order them.
 * A question keeps its key when edited, so answers given stay with it.
 * @param {{ form: { register: Function, control: object, errors: object } }} props
 */
export function QuestionsEditor({ form }) {
  const { fields, append, remove, move } = useFieldArray({ control: form.control, name: 'questions' });

  return (
    <div className="flex flex-col gap-4">
      {fields.length === 0 ? (
        <p className="text-ui text-ink-muted">Registration asks for their name and phone (and an email from visitors, if they like). Add questions of your own if you need more.</p>
      ) : (
        <ol aria-label="Registration questions" className="flex flex-col gap-3">
          {fields.map((field, index) => (
            <QuestionRow key={field.id} index={index} count={fields.length} form={form} onMove={move} onRemove={remove} />
          ))}
        </ol>
      )}
      {form.errors.questions?.message && <p className="text-caption text-danger-ink">{form.errors.questions.message}</p>}
      <div>
        <Button variant="secondary" onClick={() => append(newQuestion())} disabled={fields.length >= MAX_QUESTIONS}>
          <Plus className="size-4" aria-hidden="true" />
          Add a question
        </Button>
      </div>
    </div>
  );
}
