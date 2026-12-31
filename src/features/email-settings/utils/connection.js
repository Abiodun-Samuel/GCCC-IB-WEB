import { z } from 'zod';
import { emailField } from '@/lib/forms/schemas';

/** What email goes through, as the page says it: the server's own can be others, such as `log`. */
export const SERVICES = Object.freeze({
  zeptomail: 'ZeptoMail',
  smtp: 'Another mail server',
  log: 'Not sent: written to a file on the server',
});

/** What a super admin can choose. */
export const SERVICE_OPTIONS = ['zeptomail', 'smtp'].map((value) => ({ value, label: SERVICES[value] }));

/** The ports the API takes (ChangeEmailConnectionRequest). */
export const PORT_OPTIONS = ['465', '587', '2525'].map((value) => ({ value, label: value }));

/** Each service's own fields, in screen order: the rest aren't checked or sent. */
const SERVICE_FIELDS = {
  zeptomail: ['zeptomail_url', 'zeptomail_key'],
  smtp: ['smtp_host', 'smtp_port', 'smtp_username', 'smtp_password'],
};
export const CONNECTION_FIELDS = ['service', 'sender_address', ...SERVICE_FIELDS.zeptomail, ...SERVICE_FIELDS.smtp];

/** Never shown once saved, so an empty one means "keep it" when there's one to keep. */
const SECRETS = { zeptomail_key: 'has_zeptomail_key', smtp_password: 'has_smtp_password' };

const MISSING = {
  zeptomail_url: 'Copy the API address from ZeptoMail.',
  zeptomail_key: 'Copy the key from ZeptoMail.',
  smtp_host: 'Enter the mail server’s name, such as smtp.gmail.com.',
  smtp_username: 'Enter the username the mail server gave you.',
  smtp_password: 'Enter the password for this mail server.',
};

/**
 * Checks the chosen service's fields only; the API checks them again, and
 * tries them.
 * @param {{ has_zeptomail_key: boolean, has_smtp_password: boolean }} connection what's in use, from GET /email-settings
 */
export const connectionSchema = (connection) =>
  z
    .object({
      service: z.enum(['zeptomail', 'smtp'], 'Choose what email goes through.'),
      sender_address: emailField('Enter the address emails come from.'),
      zeptomail_url: z.string().trim(),
      zeptomail_key: z.string().trim(),
      smtp_host: z.string().trim(),
      smtp_port: z.string(),
      smtp_username: z.string().trim(),
      smtp_password: z.string(),
    })
    .superRefine((form, context) => {
      for (const field of SERVICE_FIELDS[form.service]) {
        if (form[field] === '' && !connection[SECRETS[field]]) {
          context.addIssue({ code: 'custom', path: [field], message: MISSING[field] });
        }
      }
    });

/** The form as it opens: what's in use, with no keys. */
export const connectionValues = ({ service, sender_address: sender, connection }) => ({
  service: service === 'smtp' ? 'smtp' : 'zeptomail',
  sender_address: sender ?? '',
  zeptomail_url: connection.zeptomail_url ?? '',
  zeptomail_key: '',
  smtp_host: connection.smtp_host ?? '',
  smtp_port: connection.smtp_port ? String(connection.smtp_port) : '587',
  smtp_username: connection.smtp_username ?? '',
  smtp_password: '',
});

/** What's sent: the chosen service's fields, and a key only when a new one was typed. */
export const connectionBody = (form) => ({
  service: form.service,
  sender_address: form.sender_address,
  ...Object.fromEntries(
    SERVICE_FIELDS[form.service]
      .filter((field) => !(field in SECRETS && form[field] === ''))
      .map((field) => [field, field === 'smtp_port' ? Number(form[field]) : form[field]]),
  ),
});
