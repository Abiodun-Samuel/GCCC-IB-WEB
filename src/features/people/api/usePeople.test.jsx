import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { createQueryClient } from '@/app/providers';
import { aPerson, aPersonRow, aTimelineEntry, paginated } from '@/test/fixtures';
import { API, server } from '@/test/server';
import {
  useCreatePerson,
  usePeople,
  usePerson,
  useRemovePersonPhoto,
  useSavePersonPhoto,
  useStopFollowUp,
  useTimeline,
} from './usePeople';

const wrapper = ({ children }) => (
  <QueryClientProvider client={createQueryClient({ retry: false })}>{children}</QueryClientProvider>
);

/** Serves the people search and counts the loads, recording each body and URL. */
const serveList = () => {
  const seen = { count: 0, bodies: [], urls: [] };
  server.use(
    http.post(`${API}/people/search`, async ({ request }) => {
      seen.count += 1;
      seen.urls.push(request.url);
      seen.bodies.push(await request.json());
      return HttpResponse.json(paginated([aPersonRow()]));
    }),
  );
  return seen;
};

describe('people hooks', () => {
  afterEach(() => vi.restoreAllMocks());

  test('the list sends the filters, search and sort in a POST body, never in the URL', async () => {
    const seen = serveList();
    const { result } = renderHook(
      () =>
        usePeople({
          journey: 'not_contacted',
          visit: 'due',
          assignedTo: 'me',
          status: 'open',
          search: '0803 123 4567',
          sort: 'name',
          page: 2,
        }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(seen.bodies[0]).toEqual({
      filter: { journey: 'not_contacted', visit: 'due', assigned_to: 'me', status: 'open' },
      search: '0803 123 4567',
      sort: 'name',
      page: 2,
    });
    expect(seen.urls[0]).toBe(`${API}/people/search`);
  });

  test('creating a person refreshes the list', async () => {
    const seen = serveList();
    server.use(http.post(`${API}/people`, () => HttpResponse.json({ data: aPerson() }, { status: 201 })));
    const { result } = renderHook(() => ({ list: usePeople({}), create: useCreatePerson() }), { wrapper });
    await waitFor(() => expect(seen.count).toBe(1));

    let created;
    await act(async () => {
      created = await result.current.create.mutateAsync({ first_name: 'Ada' });
    });

    expect(created.id).toBe(aPerson().id);
    await waitFor(() => expect(seen.count).toBe(2));
  });

  test('stopping someone’s follow-up updates their page and timeline (phase C)', async () => {
    const id = aPerson().id;
    const timeline = { count: 0 };
    server.use(
      http.get(`${API}/people/${id}`, () => HttpResponse.json({ data: aPerson() })),
      http.get(`${API}/people/${id}/timeline`, () => {
        timeline.count += 1;
        return HttpResponse.json({ data: [aTimelineEntry()], links: {}, meta: { next_cursor: null } });
      }),
      http.post(`${API}/people/${id}/stop`, () =>
        HttpResponse.json({ data: aPerson({ stop_status: 'declined_follow_up' }) }),
      ),
    );
    const { result } = renderHook(
      () => ({ person: usePerson(id), timeline: useTimeline(id), stop: useStopFollowUp(id) }),
      { wrapper },
    );
    await waitFor(() =>
      expect(result.current.person.isSuccess && result.current.timeline.isSuccess).toBe(true),
    );

    await act(async () => {
      await result.current.stop.mutateAsync({ status: 'declined_follow_up', note: 'Said so' });
    });

    expect(result.current.person.data.stop_status).toBe('declined_follow_up');
    await waitFor(() => expect(timeline.count).toBe(2));
  });

  test('the timeline loads older entries from the cursor', async () => {
    const id = aPerson().id;
    server.use(
      http.get(`${API}/people/${id}/timeline`, ({ request }) => {
        const cursor = new URL(request.url).searchParams.get('cursor');
        return HttpResponse.json(
          cursor === 'older'
            ? { data: [aTimelineEntry({ id: 'E2' })], links: {}, meta: { next_cursor: null } }
            : { data: [aTimelineEntry({ id: 'E1' })], links: {}, meta: { next_cursor: 'older' } },
        );
      }),
    );
    const { result } = renderHook(() => useTimeline(id), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.hasNextPage).toBe(true);

    await act(async () => {
      await result.current.fetchNextPage();
    });

    await waitFor(() =>
      expect(result.current.data.pages.flatMap((page) => page.data).map((entry) => entry.id)).toEqual([
        'E1',
        'E2',
      ]),
    );
    expect(result.current.hasNextPage).toBe(false);
  });

  test('saving a photo sends both files with their agreement, and shows the person the API returned (phase R)', async () => {
    const id = aPerson().id;
    const photo = {
      face_url: 'https://api.example/person-photos/a-face.webp',
      full_url: 'https://api.example/person-photos/a.webp',
    };
    // Reading a multipart body isn't possible under jsdom, so the test records what was appended.
    const appended = [];
    const append = FormData.prototype.append;
    vi.spyOn(FormData.prototype, 'append').mockImplementation(function record(name, value) {
      appended.push([name, typeof value === 'string' ? value : value.name]);
      return append.call(this, name, value);
    });
    const seen = {};
    server.use(
      http.get(`${API}/people/${id}`, () => HttpResponse.json({ data: aPerson() })),
      http.post(`${API}/people/${id}/photo`, ({ request }) => {
        seen.type = request.headers.get('Content-Type');
        return HttpResponse.json({ data: aPerson({ photo }) });
      }),
    );
    const { result } = renderHook(() => ({ person: usePerson(id), save: useSavePersonPhoto(id) }), { wrapper });
    await waitFor(() => expect(result.current.person.isSuccess).toBe(true));

    await act(async () => {
      await result.current.save.mutateAsync({
        photo: new File(['p'], 'photo.webp', { type: 'image/webp' }),
        face: new File(['f'], 'face.webp', { type: 'image/webp' }),
      });
    });

    expect(appended).toEqual([
      ['photo', 'photo.webp'],
      ['face', 'face.webp'],
      ['agreed', '1'],
    ]);
    expect(seen.type).toMatch(/^multipart\/form-data/);
    await waitFor(() => expect(result.current.person.data.photo).toEqual(photo));
  });

  test('removing the photo shows the person without it (phase R)', async () => {
    const id = aPerson().id;
    server.use(
      http.get(`${API}/people/${id}`, () => HttpResponse.json({ data: aPerson({ photo: { face_url: 'f', full_url: 'p' } }) })),
      http.delete(`${API}/people/${id}/photo`, () => HttpResponse.json({ data: aPerson({ photo: null }) })),
    );
    const { result } = renderHook(() => ({ person: usePerson(id), remove: useRemovePersonPhoto(id) }), { wrapper });
    await waitFor(() => expect(result.current.person.isSuccess).toBe(true));

    await act(async () => {
      await result.current.remove.mutateAsync();
    });

    await waitFor(() => expect(result.current.person.data.photo).toBeNull());
  });
});
