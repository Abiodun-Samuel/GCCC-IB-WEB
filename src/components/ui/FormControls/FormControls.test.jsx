import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { describe, expect, test, vi } from 'vitest';
import { CheckboxField, DateField, RadioField, SelectField, TextAreaField, TextField } from './FormControls';

/** A tiny form around one control, reporting what it submits. */
function Form({ defaultValues, onSubmit, children }) {
  const { control, handleSubmit } = useForm({ defaultValues });
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {children(control)}
      <button type="submit">Save</button>
    </form>
  );
}

describe('FormControls', () => {
  test('says "optional" after the label of a field that doesn’t need an answer, and only then (2C item 9)', () => {
    const OPTIONS = [{ value: 'yes', label: 'Yes' }];
    render(
      <Form defaultValues={{ a: '', b: '', c: '', d: '', e: '', f: '' }} onSubmit={() => {}}>
        {(control) => (
          <>
            <TextField label="Email" optional registration={{ name: 'a' }} />
            <TextField label="Phone" registration={{ name: 'b' }} />
            <TextAreaField label="Prayer request" optional registration={{ name: 'c' }} />
            <RadioField control={control} name="d" label="Are you a student?" options={OPTIONS} optional />
            <SelectField control={control} name="e" label="Day" options={OPTIONS} optional />
            <DateField control={control} name="f" label="Date of visit" optional />
          </>
        )}
      </Form>,
    );

    expect(screen.getByLabelText('Email (optional)')).toBeInTheDocument();
    expect(screen.getByLabelText('Phone')).toBeInTheDocument();
    expect(screen.getByLabelText('Prayer request (optional)')).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Are you a student? (optional)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Choose… Day \(optional\)$/ })).toBeInTheDocument();
    expect(screen.getAllByText('(optional)')).toHaveLength(5);
    expect(screen.getByRole('group', { name: 'Date of visit (optional)' })).toBeInTheDocument();
  });

  test('CheckboxField submits true once ticked', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(
      <Form defaultValues={{ consent: false }} onSubmit={onSubmit}>
        {(control) => <CheckboxField control={control} name="consent" label="They agreed to be contacted" />}
      </Form>,
    );

    await user.click(screen.getByRole('checkbox', { name: 'They agreed to be contacted' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit.mock.calls[0][0]).toEqual({ consent: true });
  });

  test('CheckboxField can be greyed out, so it can’t be ticked', async () => {
    const user = userEvent.setup();
    render(
      <Form defaultValues={{ batch: false }} onSubmit={vi.fn()}>
        {(control) => <CheckboxField control={control} name="batch" label="As a batch" isDisabled />}
      </Form>,
    );

    const box = screen.getByRole('checkbox', { name: 'As a batch' });
    expect(box).toBeDisabled();
    await user.click(box);
    expect(box).not.toBeChecked();
  });

  test('SelectField takes the choice, then tells the form of it (one field filling in another)', async () => {
    const onSubmit = vi.fn();
    const onChange = vi.fn();
    const user = userEvent.setup();
    const OPTIONS = [{ value: 'sun', label: 'Sunday service' }, { value: 'wed', label: 'Midweek service' }];
    render(
      <Form defaultValues={{ service: 'sun' }} onSubmit={onSubmit}>
        {(control) => <SelectField control={control} name="service" label="Service" options={OPTIONS} onChange={onChange} />}
      </Form>,
    );

    await user.click(screen.getByRole('button', { name: /Service/ }));
    await user.click(screen.getByRole('option', { name: 'Midweek service' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onChange).toHaveBeenCalledWith('wed');
    expect(onSubmit.mock.calls[0][0]).toEqual({ service: 'wed' });
  });

  test('DateField submits YYYY-MM-DD', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(
      <Form defaultValues={{ reached_on: '2026-12-02' }} onSubmit={onSubmit}>
        {(control) => <DateField control={control} name="reached_on" label="Date reached" maxValue="2026-12-02" />}
      </Form>,
    );

    const [day] = within(screen.getByRole('group', { name: 'Date reached' })).getAllByRole('spinbutton');
    await user.click(day);
    await user.keyboard('01');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit.mock.calls[0][0]).toEqual({ reached_on: '2026-12-01' });
  });
});

function RegisteredForm({ onSubmit, children }) {
  const { register, handleSubmit } = useForm({ defaultValues: { prayer_request: '' } });
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {children(register)}
      <button type="submit">Save</button>
    </form>
  );
}

describe('TextAreaField', () => {
  test('is a labelled text area that submits what was typed, with its hint and error', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(
      <RegisteredForm onSubmit={onSubmit}>
        {(register) => (
          <TextAreaField label="Prayer request" hint="Only your follow-up team sees it." error="Use 1,000 characters or fewer." registration={register('prayer_request')} />
        )}
      </RegisteredForm>,
    );

    const box = screen.getByRole('textbox', { name: 'Prayer request' });
    expect(box).toHaveAccessibleDescription(expect.stringContaining('Only your follow-up team sees it.'));
    expect(box).toHaveAttribute('aria-invalid', 'true');
    await user.type(box, 'My exams');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit.mock.calls[0][0]).toEqual({ prayer_request: 'My exams' });
  });
});
