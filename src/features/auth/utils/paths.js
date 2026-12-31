/**
 * Where sign-in lives. Where it lands afterwards is PublicOnly's job
 * (src/app/router/guards.jsx).
 */
export const SIGN_IN_PATHS = Object.freeze({ signIn: '/sign-in', code: '/sign-in/code' });

/**
 * What the sign-in pages read from router state: a notice to show (e.g. "this
 * sign-in has expired") and the page to return to afterwards.
 * @param {unknown} state
 * @returns {{ notice: string | null, from: string | undefined }}
 */
export const readSignInState = (state) => ({
  notice: typeof state?.notice === 'string' ? state.notice : null,
  from: typeof state?.from === 'string' ? state.from : undefined,
});
