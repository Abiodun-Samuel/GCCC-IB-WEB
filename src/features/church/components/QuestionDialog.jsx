import { useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { Checkbox } from '@/components/ui/Checkbox/Checkbox';
import { FormField } from '@/components/ui/FormField/FormField';
import { Input } from '@/components/ui/Input/Input';
import { Modal } from '@/components/ui/Modal/Modal';
import { RadioGroup } from '@/components/ui/RadioGroup/RadioGroup';
import { Select } from '@/components/ui/Select/Select';
import { Textarea } from '@/components/ui/Textarea/Textarea';
import { CUSTOM_TYPES, SECTIONS } from '@/features/first-timer-form';

const SECTION_OPTIONS = SECTIONS.map((section) => ({ value: section.id, label: section.title }));
const TYPE_OPTIONS = CUSTOM_TYPES.map((type) => ({ value: type.value, label: type.label }));
const optionsFrom = (text) => [...new Set(text.split('\n').map((line) => line.trim()).filter(Boolean))];

/**
 * Adds or changes one of the church's own first-timer questions (2D item 4):
 * its wording, its kind, its section, whether it's required, and for a list
 * its options (2 to 10, one per line). Checked here; the API checks again.
 * @param {{ question: object | null, isOpen: boolean, onOpenChange: (open: boolean) => void, onSave: (question: object) => void }} props
 *   `question` is the one being changed, or null for a new one.
 */
export function QuestionDialog({ question, isOpen, onOpenChange, onSave }) {
  const editing = question !== null;

  return (
    <Modal title={editing ? 'Edit question' : 'Add a question'} isOpen={isOpen} onOpenChange={onOpenChange} className="sm:max-w-xl">
      {/* Mounted afresh each time it opens, so it starts from the question shown. */}
      {isOpen && <QuestionForm question={question} onSave={onSave} onCancel={() => onOpenChange(false)} />}
    </Modal>
  );
}

function QuestionForm({ question, onSave, onCancel }) {
  const [label, setLabel] = useState(question?.label ?? '');
  const [type, setType] = useState(question?.type ?? 'short');
  const [section, setSection] = useState(question?.section ?? 'next');
  const [required, setRequired] = useState(question?.required ?? true);
  const [options, setOptions] = useState((question?.options ?? []).join('\n'));
  const [errors, setErrors] = useState({});

  const save = (event) => {
    event.preventDefault();
    const found = {};
    if (!label.trim()) found.label = 'Write the question.';
    else if (label.trim().length > 200) found.label = 'Use 200 characters or fewer.';
    const list = optionsFrom(options);
    if (type === 'choice' && list.length < 2) found.options = 'Give at least two options, one per line.';
    if (type === 'choice' && list.length > 10) found.options = 'Give 10 options at most.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    onSave({
      key: question?.key ?? null,
      section,
      shown: question?.shown ?? true,
      required,
      type,
      label: label.trim(),
      ...(type === 'choice' ? { options: list } : {}),
    });
  };

  return (
    <form noValidate onSubmit={save} className="flex flex-col gap-5">
      <FormField label="Question" error={errors.label}>
        {(field) => (
          <Input
            id={field.inputId}
            aria-describedby={field.describedBy}
            invalid={field.invalid}
            maxLength={200}
            value={label}
            onChange={(event) => setLabel(event.target.value)}
          />
        )}
      </FormField>
      <RadioGroup label="Kind of answer" options={TYPE_OPTIONS} value={type} onChange={setType} orientation="vertical" />
      {type === 'choice' && (
        <FormField label="Options, one per line" hint="Between 2 and 10." error={errors.options}>
          {(field) => (
            <Textarea
              id={field.inputId}
              aria-describedby={field.describedBy}
              invalid={field.invalid}
              rows={4}
              value={options}
              onChange={(event) => setOptions(event.target.value)}
            />
          )}
        </FormField>
      )}
      <Select label="Section" options={SECTION_OPTIONS} value={section} onChange={setSection} />
      <Checkbox isSelected={required} onChange={setRequired}>
        Required
      </Checkbox>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">{question ? 'Save question' : 'Add question'}</Button>
      </div>
    </form>
  );
}
