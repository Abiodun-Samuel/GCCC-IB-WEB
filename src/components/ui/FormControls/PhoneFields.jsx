import { Controller, useController, useWatch } from 'react-hook-form';
import { examplePhone, tidyPhone } from '@/lib/format/phone';
import { Checkbox } from '../Checkbox/Checkbox';
import { FormField } from '../FormField/FormField';
import { Input } from '../Input/Input';

// Phone numbers the way people write them (owner, 2026-12-13: asking for
// +234 "is stressful, accept the normal 08…"): the local number, tidied when
// you leave the field; the form sends it in E.164 (toE164) and the API reads
// local numbers the same way.

/**
 * A phone number bound to a form field: the country's own example as the
 * hint, and the number tidied ('0803 123 4567') when you leave it.
 * @param {{ control: object, name: string, countryCode: string, label?: string, optional?: boolean, autoComplete?: string }} props
 */
export function PhoneField({ control, name, ...props }) {
  const { field, fieldState } = useController({ control, name });
  return <PhoneInput field={field} error={fieldState.error?.message} {...props} />;
}

/** The input itself, for a field already bound with useController. */
function PhoneInput({ field, error, countryCode, label = 'Phone', optional = false, autoComplete = 'tel' }) {
  const example = examplePhone(countryCode);
  const hint = `${example ? `For example, ${example}. ` : ''}From another country? Start with + and the country code.`;

  return (
    <FormField label={label} hint={hint} error={error} optional={optional}>
      {(ids) => (
        <Input
          ref={field.ref}
          id={ids.inputId}
          aria-describedby={ids.describedBy}
          invalid={ids.invalid}
          type="tel"
          inputMode="tel"
          autoComplete={autoComplete}
          name={field.name}
          value={field.value ?? ''}
          onChange={(event) => field.onChange(event.target.value)}
          onBlur={() => {
            const tidied = tidyPhone(field.value, countryCode);
            if (tidied !== (field.value ?? '')) field.onChange(tidied);
            field.onBlur();
          }}
        />
      )}
    </FormField>
  );
}

/**
 * Whether their WhatsApp number is the phone (ticked to begin with), and the
 * number only when it isn't. Unticking asks for it; ticking again empties it.
 * @param {{ control: object, name: string, sameName: string, countryCode: string }} props
 *   `name` holds the WhatsApp number, `sameName` the tick; the form sends no
 *   WhatsApp number while it's ticked.
 */
export function WhatsappField({ control, name, sameName, countryCode }) {
  const { field: number, fieldState } = useController({ control, name });
  const isSame = useWatch({ control, name: sameName });

  return (
    <div className="flex flex-col gap-3">
      <Controller
        name={sameName}
        control={control}
        render={({ field }) => (
          <Checkbox
            ref={field.ref}
            name={field.name}
            isSelected={Boolean(field.value)}
            onChange={(selected) => {
              field.onChange(selected);
              if (selected) number.onChange('');
            }}
          >
            This is my WhatsApp number too
          </Checkbox>
        )}
      />
      {!isSame && (
        <PhoneInput
          field={number}
          error={fieldState.error?.message}
          countryCode={countryCode}
          label="WhatsApp number"
          autoComplete="off"
        />
      )}
    </div>
  );
}
