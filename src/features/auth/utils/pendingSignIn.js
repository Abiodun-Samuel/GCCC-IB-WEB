// Between sign-in step 1 (password) and step 2 (the emailed code), the
// challenge and email are held here, in memory only: never in router state,
// which the browser keeps in session history across reloads, and never in
// storage. A reload therefore starts sign-in again, by design.

/** @type {{ challenge: { challenge_id: string, expires_at: string }, email: string } | null} */
let pending = null;

/** Holds step 1's result for the code step. */
export const holdPendingSignIn = ({ challenge, email }) => {
  pending = { challenge, email };
};

/** The pending sign-in, or null. */
export const getPendingSignIn = () => pending;

/** Forgets it: after signing in, or when it expired. */
export const clearPendingSignIn = () => {
  pending = null;
};
