/**
 * A person's or the church's address as the lines it's read in: the street,
 * then the area, city (with its postcode) and state together (2C item 8).
 * Parts not given are left out; no parts gives no lines. The nearest landmark
 * is shown on its own.
 * @param {{ address?: string | null, area?: string | null, city?: string | null, postal_code?: string | null, state?: string | null }} place
 * @returns {string[]}
 */
export function addressLines({ address, area, city, postal_code: postalCode, state }) {
  const place = [area, [city, postalCode].filter(Boolean).join(' '), state].filter(Boolean).join(', ');
  return [address, place].filter(Boolean);
}
