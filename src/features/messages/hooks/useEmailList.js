import { useReducer, useState } from 'react';
import { isApiError } from '@/lib/api/errors';
import { errorMessage } from '@/lib/api/errorMessage';
import { SHEET_OR_TEXT, listFileProblem } from '@/lib/files/listFile';
import { useCheckEmailList } from '../api/useMessages';
import { EMPTY_LIST, emailListReducer, listCount } from '../utils/emailList';

/** Who an admin's email can go to besides people and groups: addresses they type or upload (ADR 0064). */
export const EMAIL_LIST = 'email_list';

/**
 * A list of emails being put together (ADR 0064): what's typed, what the API
 * found in it or in a file, who won't get it, and the tick that everyone on
 * it agreed. More added after the tick asks for it again.
 */
export function useEmailList() {
  const check = useCheckEmailList();
  const [list, dispatch] = useReducer(emailListReducer, EMPTY_LIST);
  const [text, setText] = useState('');
  const [agreed, setAgreed] = useState(false);
  const { entries, found, error } = list;
  const fail = (problems) => dispatch({ type: 'failed', error: problems });

  const add = (from, what) =>
    check.mutate(what, {
      onSuccess: (data) => {
        dispatch({ type: 'added', from, data });
        setAgreed(false);
        if (from === 'text') setText('');
      },
      onError: (failure) => {
        const fields = isApiError(failure) ? failure.fieldErrors : {};
        fail({ [from]: fields[from]?.[0] ?? errorMessage(failure) });
      },
    });

  return {
    entries,
    found,
    error,
    count: listCount(entries),
    text,
    agreed,
    adding: check.isPending ? (check.variables.file ? 'file' : 'text') : null,
    type: (value) => {
      setText(value);
      if (error.text) fail({ ...error, text: undefined });
    },
    agree: (value) => {
      setAgreed(value);
      if (error.consent) fail({ ...error, consent: undefined });
    },
    addTyped: () => (text.trim() === '' ? fail({ text: 'Type an email address.' }) : add('text', { text })),
    addFile: (file) => {
      const problem = listFileProblem(file, SHEET_OR_TEXT);
      if (problem) fail({ file: problem });
      else add('file', { file });
    },
    remove: (email) => dispatch({ type: 'removed', email }),
    clear: () => dispatch({ type: 'cleared' }),
    fail,
    /** What the API takes for it: everyone on it, whoever it then leaves out too. */
    body: { emails: entries.map(({ email, first_name }) => ({ email, first_name })), consent: agreed },
    /** Shows a refusal that's about the list on it. @returns {boolean} whether it was */
    refused: (failure) => {
      const fields = isApiError(failure) ? failure.fieldErrors : {};
      const about = Object.keys(fields).find((field) => field === 'consent' || field.split('.')[0] === 'emails');
      if (about) fail(about === 'consent' ? { consent: fields.consent[0] } : { list: fields[about][0] });
      return Boolean(about);
    },
    /** Whether it can go; says what's missing when it can't. */
    check: () => {
      const missing = {
        ...(text.trim() !== '' ? { text: 'Add what you typed to the list, or clear it.' } : {}),
        ...(text.trim() === '' && entries.length === 0 ? { text: 'Add an email address, or upload a list.' } : {}),
        ...(entries.length > 0 && !agreed ? { consent: 'Confirm everyone on this list agreed to be emailed.' } : {}),
      };
      fail(missing);
      return Object.keys(missing).length === 0 && listCount(entries).will_get > 0;
    },
  };
}
