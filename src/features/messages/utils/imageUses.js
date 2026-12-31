/** How each kind of use reads (EmailImageUse's type). */
const USE_KINDS = { template: 'template', message: 'scheduled message', event_email: 'event email going out', birthday_message: 'birthday email', newsletter: 'newsletter' };

/**
 * Where a picture is used, as people read it: "Welcome (template)". A
 * message the viewer may not open comes without its subject (phase B minors);
 * a personal birthday email is named by its person (phase Q).
 * @param {{ type: 'template' | 'message' | 'event_email' | 'birthday_message' | 'newsletter', name: string | null }} use
 */
export const describeUse = (use) =>
  use.name === null ? `Someone else’s ${USE_KINDS[use.type] ?? use.type}` : `${use.name} (${USE_KINDS[use.type] ?? use.type})`;
