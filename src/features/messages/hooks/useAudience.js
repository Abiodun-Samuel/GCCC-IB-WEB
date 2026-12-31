import { useState } from 'react';
import { useAudienceCount } from '../api/useMessages';
import { AUDIENCES } from '../utils/labels';
import { EMAIL_LIST, useEmailList } from './useEmailList';

/** Not a group: the people ticked on First timers or Members. */
export const PEOPLE = 'people';

const isGroup = (value) => AUDIENCES.some((audience) => audience.value === value);

/**
 * Who an admin's email goes to (phase Q, ADR 0049): people they chose, or a
 * group, with how many of it will get it, or a list of emails (ADR 0064),
 * kept while they look at another choice. `?audience=` and `?unit=` choose a
 * group from another page, such as a unit's actions.
 * @param {{ kind: string | null, unitId: string | null, hasPeople: boolean, enabled: boolean }} start `enabled` is false for anyone who can't email groups
 */
export function useAudience({ kind, unitId: startUnitId, hasPeople, enabled }) {
  const [to, setTo] = useState(() => {
    if (enabled && isGroup(kind)) return kind;
    return hasPeople ? PEOPLE : null;
  });
  const [unitId, setUnitId] = useState(startUnitId);
  const [error, setError] = useState({});
  const group = enabled && isGroup(to) ? { kind: to, unitId: to === 'unit' ? unitId : null } : null;
  const count = useAudienceCount(group);
  const emailList = useEmailList();
  const list = enabled && to === EMAIL_LIST ? emailList : null;

  return {
    to,
    unitId,
    group,
    list,
    count,
    error,
    setError,
    choose: (value) => {
      setTo(value);
      setError({});
    },
    chooseUnit: (value) => {
      setUnitId(value);
      setError({});
    },
    /** Whether it's clear who it goes to; says what's missing when it isn't. */
    check: () => {
      const missing = {
        ...(to === null || (to === PEOPLE && !hasPeople) ? { to: 'Choose who it goes to.' } : {}),
        ...(to === 'unit' && !unitId ? { unit: 'Choose a unit.' } : {}),
      };
      setError(missing);
      return (list?.check() ?? true) && Object.keys(missing).length === 0;
    },
  };
}
