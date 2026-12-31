import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge/Badge';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { FormError } from '@/components/ui/FormError/FormError';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { Switch } from '@/components/ui/Switch/Switch';
import { useToast } from '@/components/ui/Toast/Toast';
import { CUSTOM_TYPES, QUESTIONS, SECTIONS } from '@/features/first-timer-form';
import { useUpdateFirstTimerFormSettings } from '../api/useFirstTimerFormSettings';
import { QuestionDialog } from './QuestionDialog';
import { TOUCH_WIDTH } from '@/components/ui/controlSize';

const BUILT_IN = new Map(QUESTIONS.map((question) => [question.key, question]));
const TYPE_LABELS = Object.fromEntries(CUSTOM_TYPES.map((type) => [type.value, type.label]));

/** A question's words: the built-in one's, or the church's own. */
const labelOf = (question) => BUILT_IN.get(question.key)?.label ?? question.label;
/** The layout in the form's order: the sections in turn, each question in its place. */
const inOrder = (list) =>
  SECTIONS.flatMap((section) => list.filter((question) => question.section === section.id));

/** One question's row: its words, Shown and Required, moving it, and for the church's own, Edit and Delete. */
function QuestionRow({ question, isFirst, isLast, onChange, onMove, onEdit, onDelete }) {
  const label = labelOf(question);
  const builtIn = BUILT_IN.get(question.key);

  return (
    <li className="py-3 first:pt-0 last:pb-0">
      {/* The words keep 12rem; the switches and moves wrap below them when the row is narrow. */}
      <div role="group" aria-label={label} className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <div className="flex min-w-48 flex-1 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2 text-ui font-medium text-ink">
            {label}
            {!builtIn && (
              <Badge tone="brand" size="xs">
                Your question · {TYPE_LABELS[question.type]}
              </Badge>
            )}
          </span>
          {builtIn?.detail && <span className="text-caption text-ink-muted">{builtIn.detail}</span>}
          {question.type === 'choice' && (
            <span className="text-caption text-ink-muted">{question.options.join(' · ')}</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Switch
            label="Shown"
            isSelected={question.shown}
            onChange={(shown) => onChange({ ...question, shown })}
          />
          <Switch
            label="Required"
            isSelected={question.shown && question.required}
            isDisabled={!question.shown}
            onChange={(required) => onChange({ ...question, required })}
          />
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="xs"
              aria-label={`Move “${label}” up`}
              disabled={isFirst}
              onClick={() => onMove(-1)}
              className={`min-w-7.5 px-0 ${TOUCH_WIDTH}`}
            >
              <ArrowUp className="size-4" aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="xs"
              aria-label={`Move “${label}” down`}
              disabled={isLast}
              onClick={() => onMove(1)}
              className={`min-w-7.5 px-0 ${TOUCH_WIDTH}`}
            >
              <ArrowDown className="size-4" aria-hidden="true" />
            </Button>
            {!builtIn && (
              <RowActions
                label={`Actions for ${label}`}
                items={[
                  { id: 'edit', label: 'Edit', icon: Pencil, onAction: onEdit },
                  { id: 'delete', label: 'Delete', icon: Trash2, tone: 'danger', onAction: onDelete },
                ]}
              />
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

/**
 * The first-timer form's questions (2D item 4, ADR 0020), section by
 * section: show or hide each, require it or not, move it within its section,
 * and add, change or delete the church's own. Nothing is saved until Save
 * changes, which sends the whole layout.
 * @param {{ settings: { questions: object[] } }} props
 */
export function QuestionsBuilder({ settings }) {
  const toast = useToast();
  const update = useUpdateFirstTimerFormSettings();
  const [list, setList] = useState(() => inOrder(settings.questions));
  // Which dialog is open: null, 'new', or the index of the question being changed.
  const [editing, setEditing] = useState(null);

  const replace = (index, question) =>
    setList((current) => inOrder(current.map((item, i) => (i === index ? question : item))));
  const move = (index, direction) =>
    setList((current) => {
      const sameSection = current
        .map((item, i) => [item, i])
        .filter(([item]) => item.section === current[index].section)
        .map(([, i]) => i);
      const target = sameSection[sameSection.indexOf(index) + direction];
      if (target === undefined) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  const saveQuestion = (question) => {
    if (editing === 'new') setList((current) => inOrder([...current, question]));
    else replace(editing, question);
    setEditing(null);
  };

  const save = () =>
    update.mutate(
      { questions: list },
      {
        onSuccess: (saved) => {
          setList(inOrder(saved.questions));
          toast.success('Form saved');
        },
      },
    );

  return (
    <Card className="flex flex-col gap-5">
      <p className="text-ui text-ink-muted">
        Always asked, and required: first name, phone, email and the consent line.
      </p>
      <FormError error={update.error} />
      {SECTIONS.map((section) => {
        const rows = list
          .map((question, index) => [question, index])
          .filter(([question]) => question.section === section.id);
        if (rows.length === 0) return null;
        return (
          <section
            key={section.id}
            aria-labelledby={`questions-${section.id}`}
            className="flex flex-col gap-2"
          >
            <h3
              id={`questions-${section.id}`}
              className="border-b border-line pb-2 text-ui font-semibold text-ink"
            >
              {section.title}
            </h3>
            <ul className="flex flex-col divide-y divide-line">
              {rows.map(([question, index], position) => (
                <QuestionRow
                  key={question.key ?? `new-${index}`}
                  question={question}
                  isFirst={position === 0}
                  isLast={position === rows.length - 1}
                  onChange={(changed) => replace(index, changed)}
                  onMove={(direction) => move(index, direction)}
                  onEdit={() => setEditing(index)}
                  onDelete={() => setList((current) => current.filter((_, i) => i !== index))}
                />
              ))}
            </ul>
          </section>
        );
      })}
      <div className="flex flex-wrap gap-3 border-t border-line pt-4">
        <Button variant="secondary" onClick={() => setEditing('new')}>
          <Plus className="size-4" aria-hidden="true" />
          Add a question
        </Button>
        <Button onClick={save} loading={update.isPending} className="ml-auto">
          Save changes
        </Button>
      </div>
      <QuestionDialog
        question={editing === null || editing === 'new' ? null : list[editing]}
        isOpen={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        onSave={saveQuestion}
      />
    </Card>
  );
}
