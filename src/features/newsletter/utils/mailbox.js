import { z } from 'zod';
import { emailField } from '@/lib/forms/schemas';

/** The most a mailbox may send in 24 hours (the API's; Hostinger's largest plan). */
export const MOST_A_DAY = 3000;

export const MAILBOX_FIELDS = Object.freeze(['address', 'host', 'port', 'password', 'daily_limit']);

/** Hostinger's own mail server and port (hostinger.com/support/1575756), for a first mailbox. */
const HOSTINGER = Object.freeze({ host: 'smtp.hostinger.com', port: '465' });

/**
 * Checks the mailbox before it's tried; the API checks it again.
 * @param {{ has_password: boolean }} mailbox what's in use, whose password may be kept
 */
export const mailboxSchema = ({ has_password: hasPassword }) =>
  z.object({
    address: emailField('Enter the mailbox’s address.'),
    host: z.string().trim().min(1, 'Enter the mail server’s name.'),
    port: z.string(),
    password: hasPassword ? z.string() : z.string().min(1, 'Enter the mailbox’s password.'),
    daily_limit: z.number({ error: 'Enter how many.' }).int().min(1).max(MOST_A_DAY),
  });

/** The form as it opens: what's in use, with no password. */
export const mailboxValues = ({ address, host, port, daily_limit: dailyLimit }) => ({
  address: address ?? '',
  host: host ?? HOSTINGER.host,
  port: port ? String(port) : HOSTINGER.port,
  password: '',
  daily_limit: dailyLimit,
});

/** What's sent: a password only when a new one was typed. */
export const mailboxBody = ({ password, port, ...rest }) => ({ ...rest, port: Number(port), ...(password === '' ? {} : { password }) });
