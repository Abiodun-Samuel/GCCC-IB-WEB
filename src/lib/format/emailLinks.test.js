import { describe, expect, test } from 'vitest';
import { emailUrl } from './emailLinks';

describe('emailUrl', () => {
  test('opens an email to the address, with its subject', () => {
    expect(emailUrl('ada@example.com')).toBe('mailto:ada@example.com');
    expect(emailUrl('ada@example.com', 'Re: Visiting & parking')).toBe('mailto:ada@example.com?subject=Re%3A%20Visiting%20%26%20parking');
  });

  test('an address can’t add anyone else to it', () => {
    expect(emailUrl('a?bcc=b@example.com')).toBe('mailto:a%3Fbcc%3Db@example.com');
  });
});
