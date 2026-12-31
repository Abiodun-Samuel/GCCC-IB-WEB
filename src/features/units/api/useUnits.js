import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { meKey, useSession } from '@/app/session';
import { ACCOUNTS_KEY } from '@/features/accounts';
import { apiDownload, apiRequest } from '@/lib/api/client';
import { fetchAllPages } from '@/lib/api/fetchAllPages';
import { saveFile } from '@/lib/files/saveFile';
import { todayIn } from '@/lib/format/format';

// The church's units (2D item 1; 2E, ADR 0022): the admin sees and changes
// them all; a unit's leaders and assistant leaders see the ones they lead.

export const UNITS_KEY = ['units'];

/** The units the viewer may see, by name (OpenAPI Unit[]). */
export function useUnits() {
  return useQuery({
    queryKey: [...UNITS_KEY, 'list'],
    queryFn: ({ signal }) => fetchAllPages('units', { signal }),
  });
}

/**
 * After a unit or its members change: the units and their members, the
 * accounts (who is in Follow-up), Members and their pages (their units,
 * phase O), and the viewer's own access, which a place in a unit decides.
 */
export function useUnitsChanged() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: [...UNITS_KEY] });
    queryClient.invalidateQueries({ queryKey: [...ACCOUNTS_KEY] });
    queryClient.invalidateQueries({ queryKey: ['people'] });
    queryClient.invalidateQueries({ queryKey: meKey() });
  };
}

/** Adds a unit (`name`); the admin. */
export function useCreateUnit() {
  return useMutation({
    mutationFn: async (name) => (await apiRequest('createUnit', { body: { name } })).data,
    onSuccess: useUnitsChanged(),
  });
}

/** Renames a unit (`{ id, name }`); the admin. */
export function useRenameUnit() {
  return useMutation({
    mutationFn: async ({ id, name }) =>
      (await apiRequest('updateUnit', { params: { unit: id }, body: { name } })).data,
    onSuccess: useUnitsChanged(),
  });
}

/**
 * Downloads a unit's members (`mutate('xlsx' | 'pdf')`): the member report
 * for that unit (phase G), saved as "{unit} members {today}.{format}".
 * @param {{ id: string, name: string }} unit
 */
export function useDownloadUnitList(unit) {
  const { me } = useSession();
  return useMutation({
    mutationFn: async (format) => {
      const file = await apiDownload('reportMembers', { query: { unit: unit.id, format } });
      saveFile(file, `${unit.name} members ${todayIn(me.church.timezone)}.${format}`);
    },
  });
}

/** Deletes a unit (by id); its members leave it. The admin; never the Follow-up unit. */
export function useDeleteUnit() {
  return useMutation({
    mutationFn: (id) => apiRequest('deleteUnit', { params: { unit: id } }),
    onSuccess: useUnitsChanged(),
  });
}
