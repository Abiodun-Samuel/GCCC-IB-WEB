import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { describe, expect, test, vi } from 'vitest';
import { PhoneField, WhatsappField } from './PhoneFields';

function PhoneForm({ onSubmit, label, optional }) {
  const { control, handleSubmit } = useForm({ defaultValues: { phone: '' } });
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <PhoneField control={control} name="phone" label={label} countryCode="NG" optional={optional} />
      <button type="submit">Save</button>
    </form>
  );
}

function WhatsappForm({ onSubmit }) {
  const { control, handleSubmit } = useForm({ defaultValues: { whatsapp: '', whatsapp_same: true } });
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <WhatsappField
        control={control}
        name="whatsapp"
        sameName="whatsapp_same"
        countryCode="NG"
      />
      <button type="submit">Save</button>
    </form>
  );
}

describe('PhoneField (phase O)', () => {
  test('asks for the number the way people write it here, with the country’s own example', () => {
    render(<PhoneForm onSubmit={() => {}} />);

    const phone = screen.getByRole('textbox', { name: 'Phone' });
    expect(phone).toHaveAttribute('type', 'tel');
    expect(phone).toHaveAttribute('inputmode', 'tel');
    expect(phone).toHaveAccessibleDescription(
      'For example, 0802 123 4567. From another country? Start with + and the country code.',
    );
  });

  test('tidies a local number when you leave it, and keeps what it can’t read as typed', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<PhoneForm onSubmit={onSubmit} />);
    const phone = screen.getByRole('textbox', { name: 'Phone' });

    await user.type(phone, '08031234567');
    await user.tab();
    expect(phone).toHaveValue('0803 123 4567');

    await user.clear(phone);
    await user.type(phone, '+447400123456');
    await user.tab();
    expect(phone).toHaveValue('+44 7400 123456');

    await user.clear(phone);
    await user.type(phone, ' 0803 12 ');
    await user.tab();
    expect(phone).toHaveValue('0803 12');

    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit.mock.calls[0][0]).toEqual({ phone: '0803 12' });
  });

  test('takes its own label, and says when it’s optional', () => {
    render(<PhoneForm onSubmit={() => {}} label="Their phone" optional />);
    expect(screen.getByRole('textbox', { name: /Their phone/ })).toBeInTheDocument();
    expect(screen.getByText(/optional/)).toBeInTheDocument();
  });
});

describe('WhatsappField (phase O)', () => {
  test('starts ticked as the same number, with no second number to type', () => {
    render(<WhatsappForm onSubmit={() => {}} />);

    expect(screen.getByRole('checkbox', { name: 'This is my WhatsApp number too' })).toBeChecked();
    expect(screen.queryByRole('textbox', { name: /WhatsApp number/ })).not.toBeInTheDocument();
  });

  test('unticked, asks for the WhatsApp number; ticked again, forgets it', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<WhatsappForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole('checkbox', { name: 'This is my WhatsApp number too' }));
    const whatsapp = screen.getByRole('textbox', { name: 'WhatsApp number' });
    await user.type(whatsapp, '08123456789');
    await user.tab();
    expect(whatsapp).toHaveValue('0812 345 6789');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit.mock.calls[0][0]).toEqual({ whatsapp: '0812 345 6789', whatsapp_same: false });

    await user.click(screen.getByRole('checkbox', { name: 'This is my WhatsApp number too' }));
    expect(screen.queryByRole('textbox', { name: /WhatsApp number/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit.mock.calls[1][0]).toEqual({ whatsapp: '', whatsapp_same: true });
  });
});
