import { formatPhone } from '@/lib/format/phone';
import { useSession } from './SessionProvider';

const NOBODY = Object.freeze({ first_name: '', last_name: '', email: '', phone: '' });

/**
 * A signed-in visitor's own names, email and phone, to fill the website's
 * forms in for them; empty for anyone else, and until the session is read.
 * @returns {{ first_name: string, last_name: string, email: string, phone: string }} `phone` written the local way
 */
export function useMyDetails() {
  const session = useSession();
  if (session.status !== 'staff') return NOBODY;
  const { account, church } = session.me;
  return {
    first_name: account.first_name ?? '',
    last_name: account.last_name ?? '',
    email: account.email ?? '',
    phone: account.phone ? formatPhone(account.phone, church?.country_code ?? 'NG') : '',
  };
}
