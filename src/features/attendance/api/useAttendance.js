import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { meKey } from '@/app/session';
import { UNITS_KEY } from '@/features/units';
import { apiRequest } from '@/lib/api/client';
import { isApiError } from '@/lib/api/errors';

/** Cache key part for attendance (the services' changes refresh it too). */
export const ATTENDANCE_KEY = ['attendance'];

/** The API's code for a change refused because the attendance is final by now. */
const FINAL = 'attendance_final';

/**
 * Attendance, newest day first, 20 a page (OpenAPI Attendance[]).
 * @param {{ service: string | null, page: number }} filters
 */
export const useAttendanceList = ({ service, page }) =>
  useQuery({
    queryKey: [...ATTENDANCE_KEY, 'list', { service, page }],
    queryFn: ({ signal }) =>
      apiRequest('attendance', { query: { ...(service ? { service } : {}), page }, signal }),
    placeholderData: keepPreviousData,
  });

/** What the form needs: the services that can be recorded, the unit that records attendance, and what the viewer may do. */
export const useAttendanceSetup = () =>
  useQuery({
    queryKey: [...ATTENDANCE_KEY, 'setup'],
    queryFn: ({ signal }) => apiRequest('attendanceSetup', { signal }).then((body) => body.data),
  });

/**
 * The statistics for the last `weeks` weeks, for every service or one (OpenAPI AttendanceStats).
 * The last numbers stay on screen while the next ones load.
 * @param {{ weeks: number, service: string | null }} filters
 */
export const useAttendanceStats = ({ weeks, service }) =>
  useQuery({
    queryKey: [...ATTENDANCE_KEY, 'stats', { weeks, service }],
    queryFn: ({ signal }) =>
      apiRequest('attendanceStats', { query: { weeks, ...(service ? { service } : {}) }, signal }).then(
        (body) => body.data,
      ),
    placeholderData: keepPreviousData,
  });

/** Asks for attendance again after a change, and when one was refused because it's final by now. */
function useAttendanceChanged() {
  const queryClient = useQueryClient();
  const changed = () => queryClient.invalidateQueries({ queryKey: ATTENDANCE_KEY });
  return {
    onSuccess: changed,
    onError: (error) => {
      if (isApiError(error) && error.code === FINAL) changed();
    },
  };
}

/** Records attendance (`{ body }`) or changes open attendance (`{ id, body }`). */
export const useSaveAttendance = () =>
  useMutation({
    mutationFn: async ({ id, body }) =>
      (
        await apiRequest(id ? 'updateAttendance' : 'recordAttendance', {
          ...(id ? { params: { attendance: id } } : {}),
          body,
        })
      ).data,
    ...useAttendanceChanged(),
  });

/** Finalises (`'finalise'`), reopens (`'reopen'`) or deletes (`'delete'`) attendance, by id. */
export const useAttendanceAction = (action) =>
  useMutation({
    mutationFn: (id) =>
      apiRequest(
        { finalise: 'finaliseAttendance', reopen: 'reopenAttendance', delete: 'deleteAttendance' }[action],
        {
          params: { attendance: id },
        },
      ),
    ...useAttendanceChanged(),
  });

/** Chooses the unit that records attendance (`unitId`, or null): who records it changes, the viewer's access with it. */
export function useChooseAttendanceUnit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (unitId) =>
      apiRequest('chooseAttendanceUnit', { body: { unit_id: unitId } }).then((body) => body.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ATTENDANCE_KEY });
      queryClient.invalidateQueries({ queryKey: UNITS_KEY });
      queryClient.invalidateQueries({ queryKey: meKey() });
    },
  });
}
