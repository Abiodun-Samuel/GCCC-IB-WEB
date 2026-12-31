import { ClipboardList } from 'lucide-react';
import { Panel } from '@/components/ui/Panel/Panel';
import { BORN_AGAIN_OPTIONS, MEMBERSHIP_OPTIONS, QUESTIONS } from '@/features/first-timer-form';
import { formatDay } from '@/lib/format/format';
import { DetailRow } from './DetailRow';

const labelOf = (options, value) => options.find((option) => option.value === value)?.label ?? value;

/** One answer in words, or null when it wasn't given. */
function answerText(question, value) {
  if (value === null || value === undefined || value === '') return null;
  switch (question.kind) {
    case 'yesNo':
      return value ? 'Yes' : 'No';
    case 'choice':
      return labelOf(question.key === 'born_again' ? BORN_AGAIN_OPTIONS : MEMBERSHIP_OPTIONS, value);
    default:
      return value;
  }
}

/** The day they came: the day they sent the form (2D item 4), not a question. */
const VISIT_DATE = { key: 'visit_date', label: 'Date of visit' };

/**
 * What a first timer answered on the form (phase 2B design 4.2, 2D item 4),
 * only the ones they answered: the day they came, the built-in questions,
 * then the church's own (`answers.custom`, already in words).
 * @param {{ answers: Record<string, any> }} props
 */
export function FirstTimerAnswersCard({ answers }) {
  const given = [
    [VISIT_DATE, answers.visit_date ? formatDay(answers.visit_date) : null],
    // The birthday is the person's own now (2F item 5), shown in their summary.
    ...QUESTIONS.filter((question) => question.kind !== 'birthday').map((question) => [
      question,
      answerText(question, answers[question.key]),
    ]),
    ...(answers.custom ?? []).map((custom, index) => [
      { key: `custom-${index}`, label: custom.label },
      custom.answer,
    ]),
  ].filter(([, text]) => text !== null && text !== '');

  return (
    <Panel icon={ClipboardList} title="First-timer answers">
      {given.length === 0 ? (
        <p className="text-ui text-ink-muted">They didn’t answer any of the other questions.</p>
      ) : (
        <dl className="flex flex-col gap-3">
          {given.map(([question, text]) => (
            <DetailRow key={question.key} term={question.label}>
              {text}
            </DetailRow>
          ))}
        </dl>
      )}
    </Panel>
  );
}
