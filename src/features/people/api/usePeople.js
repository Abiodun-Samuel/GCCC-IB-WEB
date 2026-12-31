import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { apiDownload, apiRequest } from '@/lib/api/client';
import { saveFile } from '@/lib/files/saveFile';
import { todayIn } from '@/lib/format/format';
import { fetchAllPages } from '@/lib/api/fetchAllPages';

/** Cache key part for people. */
export const PEOPLE_KEY = ['people'];

/**
 * One page of the people the viewer may see (`{ data, meta }`). Always a
 * POST to people/search, so a searched name or phone never goes in a URL
 * (browser history, server logs).
 * `membership` narrows to first timers or members (First timers always
 * sends first_timer; Members has its own list, phase O).
 * `journey` narrows to a journey status, `status` to open or stopped people,
 * `visit` to two-week visits due or overdue (phase C), and `away` to first
 * timers who haven't come in two weeks (phase P).
 * @param {{ membership?: 'first_timer' | 'member', journey?: string, source?: string, welcome?: 'waiting', quiet?: '1', away?: '1', visit?: 'due' | 'overdue', assignedTo?: string, status?: 'open' | 'stopped', search?: string, sort?: string, page?: number, perPage?: number }} params
 */
export function usePeople({
  membership,
  journey,
  source,
  assignedTo,
  welcome,
  quiet,
  away,
  visit,
  status,
  search,
  sort,
  page,
  perPage,
} = {}) {
  const filter = {
    membership,
    journey,
    source,
    assigned_to: assignedTo,
    welcome,
    quiet,
    away,
    visit,
    status,
  };

  return useQuery({
    queryKey: [...PEOPLE_KEY, 'list', { filter, search, sort, page, perPage }],
    queryFn: ({ signal }) =>
      apiRequest('searchPeople', { body: { filter, search, sort, page, per_page: perPage }, signal }),
    placeholderData: keepPreviousData,
  });
}

/**
 * One page of the members the viewer may see (phase O), the Glory Team and
 * the rest, with their contact details, units and (for those who see
 * accounts) how they sign in. Always a POST to members/search, like people.
 * Kept under the people lists' key, so whatever refreshes them refreshes it.
 * @param {{ gloryTeam?: 'yes' | 'no', unit?: string, assignedTo?: string, account?: string, status?: 'open' | 'stopped', isNew?: '1', search?: string, sort?: string, page?: number }} params
 */
export function useMembers({ gloryTeam, unit, assignedTo, account, status, isNew, search, sort, page } = {}) {
  const filter = { glory_team: gloryTeam, unit, assigned_to: assignedTo, account, status, new: isNew };

  return useQuery({
    queryKey: [...PEOPLE_KEY, 'list', 'members', { filter, search, sort, page }],
    queryFn: ({ signal }) => apiRequest('searchMembers', { body: { filter, search, sort, page }, signal }),
    placeholderData: keepPreviousData,
  });
}

/** One person, with what the viewer may do (`can`). */
export function usePerson(id) {
  return useQuery({
    queryKey: [...PEOPLE_KEY, 'detail', id],
    queryFn: ({ signal }) =>
      apiRequest('person', { params: { person: id }, signal }).then((body) => body.data),
  });
}

/** A person's timeline, newest first; `fetchNextPage()` loads older entries. */
export function useTimeline(id) {
  return useInfiniteQuery({
    queryKey: [...PEOPLE_KEY, 'timeline', id],
    queryFn: ({ pageParam, signal }) =>
      apiRequest('personTimeline', { params: { person: id }, query: { cursor: pageParam }, signal }),
    initialPageParam: null,
    getNextPageParam: (last) => last.meta?.next_cursor ?? null,
  });
}

/** Everyone people can be assigned to (the Follow-up unit's active members, ADR 0022), by name. */
export function useAssignees() {
  return useQuery({
    queryKey: [...PEOPLE_KEY, 'assignees'],
    queryFn: ({ signal }) => fetchAllPages('assignees', { signal }),
  });
}

/** Asks who in the church already has a phone (E.164). Resolves to everyone with it, oldest first (phase B). */
export function usePhoneCheck() {
  return useMutation({
    mutationFn: async (phone) => (await apiRequest('phoneCheck', { body: { phone } })).data.matches,
  });
}

/** Adds a person. Resolves to the person. */
export function useCreatePerson() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body) => (await apiRequest('createPerson', { body })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...PEOPLE_KEY, 'list'] }),
  });
}

/**
 * Says a message went to this person by WhatsApp, from the
 * member's own phone (round C2, spec 18.8): `{ channel, words, purpose? }`.
 * Their page, timeline and the lists refresh (it's a contact), with the
 * messages and Home.
 */
export function useSendByHand(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body) => (await apiRequest('sendByHand', { params: { person: id }, body })).data,
    onSuccess: () => {
      for (const key of [[...PEOPLE_KEY, 'detail', id], [...PEOPLE_KEY, 'timeline', id], [...PEOPLE_KEY, 'list'], ['messages'], ['today'], ['summary']])
        queryClient.invalidateQueries({ queryKey: key });
    },
  });
}

/**
 * After a change: show the person the API returned, and refresh their
 * timeline, the lists, and the bookings (stopping cancels theirs; reassigning
 * moves them to the new member), with Home's Today and counts.
 */
function usePersonChanged(id) {
  const queryClient = useQueryClient();
  return (person) => {
    queryClient.setQueryData([...PEOPLE_KEY, 'detail', id], person);
    queryClient.invalidateQueries({ queryKey: [...PEOPLE_KEY, 'timeline', id] });
    queryClient.invalidateQueries({ queryKey: [...PEOPLE_KEY, 'list'] });
    for (const key of ['bookings', 'today', 'summary'])
      queryClient.invalidateQueries({ queryKey: [key] });
  };
}

/**
 * A change to one person through `endpoint`. Resolves to the person.
 * @param {string} endpoint
 * @param {string} id
 */
function usePersonAction(endpoint, id) {
  return useMutation({
    mutationFn: async (body) => (await apiRequest(endpoint, { params: { person: id }, body })).data,
    onSuccess: usePersonChanged(id),
  });
}

/** Edits a person's details. */
export const useUpdatePerson = (id) => usePersonAction('updatePerson', id);

/**
 * Saves the church's photo of them (phase R): the whole photo and its face,
 * from photoFiles, with the tick that they agreed. Resolves to the person.
 * @param {string} id
 */
export function useSavePersonPhoto(id) {
  return useMutation({
    mutationFn: async ({ photo, face }) => {
      const body = new FormData();
      body.append('photo', photo);
      body.append('face', face);
      body.append('agreed', '1');
      return (await apiRequest('savePersonPhoto', { params: { person: id }, body })).data;
    },
    onSuccess: usePersonChanged(id),
  });
}

/** Removes the church's photo of them (phase R). */
export const useRemovePersonPhoto = (id) => usePersonAction('removePersonPhoto', id);

/** Reassigns a person (`{ user_id, note? }`, leaders). */
export const useReassignPerson = (id) => usePersonAction('reassignPerson', id);

/** Reminds whoever follows them up (`{ note }`, null for none; admins and Follow-up leaders, once a day). */
export const useRemindFollower = (id) => usePersonAction('remindFollower', id);

/** Stops someone's follow-up (`{ status, note, back_around_on? }`, phase C). */
export const useStopFollowUp = (id) => usePersonAction('stopFollowUp', id);

/** Resumes someone's follow-up (`{ consent?, note? }`: leaders, or whoever follows them up). */
export const useResumeFollowUp = (id) => usePersonAction('resumeFollowUp', id);

/** Makes a first timer a member by hand (`{ reason }`: admins and Follow-up leaders, phase C). */
export const useIntegratePerson = (id) => usePersonAction('integratePerson', id);

/** Lets messages go to a person's address again after it bounced for good (whoever may edit them, phase Q). */
export const useRetryEmail = (id) => usePersonAction('retryEmail', id);

/** Records a first timer's visit (`{ service_id, held_on }`, phase O); the fifth makes them a member. */
export const useRecordVisit = (id) => usePersonAction('recordVisit', id);

/** Takes back a visit recorded by mistake (the visit's id, phase O). Resolves to the person. */
export function useTakeBackVisit(id) {
  return useMutation({
    mutationFn: async (visitId) =>
      (await apiRequest('deleteVisit', { params: { person: id, visit: visitId } })).data,
    onSuccess: usePersonChanged(id),
  });
}

/**
 * Saves everything about one person as a PDF (admin; 2C item 21). The file
 * is named here: "{name} - data - {today}.pdf".
 * @param {{ id: string, name: string }} person
 */
export const useDownloadPersonData = (person) =>
  useMutation({
    mutationFn: async () => {
      const today = todayIn(Intl.DateTimeFormat().resolvedOptions().timeZone);
      saveFile(
        await apiDownload('personData', { params: { person: person.id } }),
        `${person.name} - data - ${today}.pdf`,
      );
    },
  });

/** Deletes a person for good (`confirm_first_name`, admin). */
export function useDeletePerson(id) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (confirmFirstName) =>
      apiRequest('deletePerson', { params: { person: id }, body: { confirm_first_name: confirmFirstName } }),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: [...PEOPLE_KEY, 'detail', id] });
      queryClient.removeQueries({ queryKey: [...PEOPLE_KEY, 'timeline', id] });
      queryClient.invalidateQueries({ queryKey: [...PEOPLE_KEY, 'list'] });
    },
  });
}
