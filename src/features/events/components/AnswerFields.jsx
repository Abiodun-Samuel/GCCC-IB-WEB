import { RadioField } from '@/components/ui/FormControls/RadioField';
import { SelectField } from '@/components/ui/FormControls/SelectField';
import { TextAreaField, TextField } from '@/components/ui/FormControls/TextFields';
import { optionsOf } from '../utils/questions';

/**
 * An event's own questions as fields (item 9: "registration form details"):
 * a short or long answer, yes or no, or a choice (a list past 4 options).
 * Each is named `answers.{key}` in the form.
 * @param {{ questions: object[], form: { register: Function, control: object, errors: object } }} props
 */
export function AnswerFields({ questions, form: { register, control, errors } }) {
  return questions.map((question) => {
    const name = `answers.${question.key}`;
    const error = errors.answers?.[question.key]?.message;
    const optional = !question.required;
    if (question.type === 'text') {
      return <TextField key={question.key} label={question.label} optional={optional} error={error} maxLength={200} registration={register(name)} />;
    }
    if (question.type === 'long_text') {
      return <TextAreaField key={question.key} label={question.label} optional={optional} error={error} rows={4} maxLength={2000} registration={register(name)} />;
    }
    const options = optionsOf(question);
    return options.length > 4 ? (
      <SelectField key={question.key} control={control} name={name} label={question.label} optional={optional} options={options} />
    ) : (
      <RadioField key={question.key} control={control} name={name} label={question.label} optional={optional} options={options} />
    );
  });
}
