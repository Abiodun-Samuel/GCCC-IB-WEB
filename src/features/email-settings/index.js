// What other features may use from the email settings: the ports a mail
// server may be on, for the newsletter's mailbox too (ADR 0067).
export { PORT_OPTIONS } from './utils/connection';
// Whether something email depends on is set up: the newsletter's mailbox being read (ADR 0069).
export { SetUpState, SetUpStateSkeleton } from './components/SetUpState';
