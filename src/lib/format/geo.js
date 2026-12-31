/**
 * The browser's time zones (IANA names, as CLDR lists them). The API accepts
 * these, including the older names some browsers still use.
 * @returns {{ value: string, label: string }[]}
 */
export function timeZoneOptions() {
  return Intl.supportedValuesOf('timeZone').map((zone) => ({
    value: zone,
    label: zone.replaceAll('_', ' '),
  }));
}
