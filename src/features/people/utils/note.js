import { z } from 'zod';

// The notes on reassigning a person, and on stopping and resuming their
// follow-up (stored encrypted on their timeline).

const MAX_NOTE = 'Use 1,000 characters or fewer.';

/** An optional note, at most 1,000 characters. */
export const noteField = z.string().trim().max(1000, MAX_NOTE);

/** A note that must be given: a stop status is set by hand with a note (phase C, spec 8). */
export const requiredNoteField = z.string().trim().min(1, 'Add a note.').max(1000, MAX_NOTE);

/**
 * What the API gets: the trimmed note, or null for none.
 * @param {string} note
 */
export const noteOrNull = (note) => note.trim() || null;
