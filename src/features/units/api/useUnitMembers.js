import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/client';
import { UNITS_KEY, useUnitsChanged } from './useUnits';

/** One page of a unit's members, by name, each with their place (`{ data, meta }`). */
export function useUnitMembers(unitId, page) {
  return useQuery({
    queryKey: [...UNITS_KEY, unitId, 'members', { page }],
    queryFn: ({ signal }) =>
      apiRequest('unitMembers', { params: { unit: unitId }, query: { page }, signal }),
    placeholderData: keepPreviousData,
  });
}

/**
 * The church's active accounts not yet in the unit, matching `search` (name
 * or email; empty for the first ones): who can be added (`{ data, meta }`).
 */
export function useUnitCandidates(unitId, search) {
  return useQuery({
    queryKey: [...UNITS_KEY, unitId, 'candidates', search],
    queryFn: ({ signal }) =>
      apiRequest('unitCandidates', {
        params: { unit: unitId },
        query: search ? { filter: { search } } : {},
        signal,
      }),
  });
}

/** How many of each list one search shows when choosing leaders. */
const SEARCH_SIZE = 8;

/**
 * Who could lead the unit, matching `search` (name or email): first its
 * members (`in_unit: true`, with their place), then the church's active
 * members not in it yet (`in_unit: false`, `position: null`). Asks nothing
 * until there's something to search for.
 */
export function useLeaderSearch(unitId, search) {
  return useQuery({
    queryKey: [...UNITS_KEY, unitId, 'leader-search', search],
    queryFn: async ({ signal }) => {
      const query = { filter: { search }, per_page: SEARCH_SIZE };
      const [members, others] = await Promise.all([
        apiRequest('unitMembers', { params: { unit: unitId }, query, signal }),
        apiRequest('unitCandidates', { params: { unit: unitId }, query, signal }),
      ]);
      return [
        ...members.data.map((person) => ({ ...person, in_unit: true })),
        ...others.data.map((person) => ({ ...person, position: null, in_unit: false })),
      ];
    },
    enabled: search !== '',
  });
}

/**
 * Adds someone to the unit, or changes their place (`{ userId, position }`).
 * Resolves to `{ member, signedOut }`: whether the change signed them out
 * (joining the Follow-up unit changes how they sign in, phase Q).
 */
export function useSetUnitMember(unitId) {
  return useMutation({
    mutationFn: async ({ userId, position }) => {
      const body = await apiRequest('setUnitMember', { params: { unit: unitId, user: userId }, body: { position } });
      return { member: body.data, signedOut: body.meta?.signed_out === true };
    },
    onSuccess: useUnitsChanged(),
  });
}

/**
 * Adds members to a unit from Members or a member's page (`{ unitId, personIds }`,
 * ADR 0061). Resolves to `{ added: { id, name, signed_out }[], already_in: { id, name }[], skipped: { id, name, why }[] }`.
 */
export function useAddToUnit() {
  return useMutation({
    mutationFn: async ({ unitId, personIds }) =>
      (await apiRequest('addUnitMembers', { params: { unit: unitId }, body: { person_ids: personIds } })).data,
    onSuccess: useUnitsChanged(),
  });
}

/** Takes someone out of the unit (`mutate(userId)`); their people stay with them (phase B). */
export function useRemoveUnitMember(unitId) {
  return useMutation({
    mutationFn: (userId) => apiRequest('removeUnitMember', { params: { unit: unitId, user: userId } }),
    onSuccess: useUnitsChanged(),
  });
}
