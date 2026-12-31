import { BirthdayField } from '@/components/ui/BirthdayField/BirthdayField';
import { RadioField, TextAreaField, TextField } from '@/components/ui/FormControls/FormControls';
import { ADDRESS_PARTS, YES_NO } from '../utils/questions';

/** Fields that read best across the whole width of the form. */
const WIDE = 'sm:col-span-2';
/** The address parts a required home address needs (2D item 4). */
const REQUIRED_ADDRESS = ['address', 'area', 'city'];

/**
 * One question's field(s), marked "(optional)" only when the church made it
 * optional (2D item 4; required is the default). The home address is its
 * five parts, the street across the form.
 * @param {{ question: import('../utils/questions').Question, form: { register: Function, control: object, errors: object } }} props
 */
export function QuestionField({ question, form }) {
  const { register, control, errors } = form;
  const { key, label } = question;
  const optional = !question.required;
  const error = errors[key]?.message;

  switch (question.kind) {
    case 'gender':
    case 'choice':
      return <RadioField control={control} name={key} label={label} options={question.options} optional={optional} />;
    case 'yesNo':
      return <RadioField control={control} name={key} label={label} options={YES_NO} optional={optional} />;
    case 'address':
      return ADDRESS_PARTS.map((part) => (
        <div key={part.key} className={part.key === 'address' ? WIDE : undefined}>
          <TextField
            label={part.label}
            optional={optional || !REQUIRED_ADDRESS.includes(part.key)}
            hint={part.hint}
            error={errors[part.key]?.message}
            autoComplete={part.key === 'address' ? 'street-address' : undefined}
            registration={register(part.key)}
          />
        </div>
      ));
    case 'text':
      return <TextField label={label} optional={optional} hint={question.hint} maxLength={question.max} error={error} registration={register(key)} />;
    case 'longText':
      return (
        <div className={WIDE}>
          <TextAreaField label={label} optional={optional} maxLength={question.max} error={error} registration={register(key)} />
        </div>
      );
    case 'birthday':
      return (
        <div className={WIDE}>
          <BirthdayField control={control} label={label} optional={optional} />
        </div>
      );
    default:
      return null;
  }
}
