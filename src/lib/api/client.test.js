import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { API, server } from '@/test/server';
import { apiDownload, apiRequest, REQUEST_TIMEOUT_MS, UPLOAD_TIMEOUT_MS } from './client';
import { ApiError, NetworkError } from './errors';
import { clearSession, onSessionCleared, readSession, saveSession } from './token';

const signIn = () =>
  saveSession({
    token: '1|abc',
    expires_at: new Date(Date.now() + 3600 * 1000).toISOString(),
    kind: 'staff',
  });

describe('apiRequest', () => {
  afterEach(() => {
    clearSession();
    vi.useRealTimers();
  });

  test('sends the bearer token and never credentials', async () => {
    signIn();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    let seen;
    server.use(
      http.get(`${API}/me`, ({ request }) => {
        seen = request;
        return HttpResponse.json({ data: { ok: true } });
      }),
    );

    await expect(apiRequest('me')).resolves.toEqual({ data: { ok: true } });
    expect(seen.headers.get('authorization')).toBe('Bearer 1|abc');
    expect(seen.headers.get('accept')).toBe('application/json');
    // MSW's copy of the request doesn't keep `credentials`, so check what fetch was given.
    expect(fetchSpy.mock.calls[0][1].credentials).toBe('omit');
  });

  test('sends no Authorization header when signed out', async () => {
    let seen;
    server.use(
      http.get(`${API}/auth/providers`, ({ request }) => {
        seen = request;
        return HttpResponse.json({ data: { google: false } });
      }),
    );

    await apiRequest('authProviders');
    expect(seen.headers.has('authorization')).toBe(false);
  });

  test('sends a JSON body', async () => {
    let body;
    server.use(
      http.post(`${API}/auth/sign-in`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ data: {} });
      }),
    );

    await apiRequest('signIn', { body: { email: 'a@b.c', password: 'x' } });
    expect(body).toEqual({ email: 'a@b.c', password: 'x' });
  });

  test('sends a FormData body as it is, letting the browser set the multipart type', async () => {
    signIn();
    // jsdom's FormData can't go through Node's fetch, so check what fetch is given;
    // encoding the multipart body is the browser's job.
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(Response.json({ data: { logo_url: 'https://x/logo' } }));
    const form = new FormData();
    form.append('logo', new File(['png-bytes'], 'logo.png', { type: 'image/png' }));

    await expect(apiRequest('churchLogo', { body: form })).resolves.toEqual({
      data: { logo_url: 'https://x/logo' },
    });

    const [url, init] = fetchSpy.mock.calls[0];
    expect(String(url)).toMatch(/\/church\/logo$/);
    expect(init.method).toBe('POST');
    expect(init.body).toBe(form);
    expect(init.headers['Content-Type']).toBeUndefined();
    expect(init.headers.Authorization).toBe('Bearer 1|abc');
  });

  test('turns the error shape into ApiError', async () => {
    server.use(
      http.post(`${API}/accounts`, () =>
        HttpResponse.json(
          { message: 'Invalid.', code: 'validation_failed', errors: { email: ['Taken.'] }, request_id: 'X' },
          { status: 422 },
        ),
      ),
    );

    const error = await apiRequest('createAccount', { body: {} }).catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 422,
      code: 'validation_failed',
      message: 'Invalid.',
      requestId: 'X',
    });
    expect(error.fieldErrors.email[0]).toBe('Taken.');
  });

  test('clears the session on 401 with reason expired', async () => {
    signIn();
    const listener = vi.fn();
    const stop = onSessionCleared(listener);
    server.use(
      http.get(`${API}/me`, () =>
        HttpResponse.json(
          { message: 'Sign in to continue.', code: 'unauthenticated', request_id: 'R' },
          { status: 401 },
        ),
      ),
    );

    await expect(apiRequest('me')).rejects.toBeInstanceOf(ApiError);
    expect(readSession()).toBeNull();
    expect(listener).toHaveBeenCalledWith('expired');
    stop();
  });

  test('keeps the session on 403', async () => {
    signIn();
    server.use(
      http.get(`${API}/accounts`, () =>
        HttpResponse.json({ message: 'No.', code: 'forbidden', request_id: 'R' }, { status: 403 }),
      ),
    );

    await expect(apiRequest('accounts')).rejects.toMatchObject({ status: 403, code: 'forbidden' });
    expect(readSession()).not.toBeNull();
  });

  test('times out after REQUEST_TIMEOUT_MS', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    server.use(http.get(`${API}/me`, () => new Promise(() => {})));

    const pending = apiRequest('me').catch((e) => e);
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS + 1);
    const error = await pending;

    expect(REQUEST_TIMEOUT_MS).toBe(15000);
    expect(error).toBeInstanceOf(NetworkError);
    expect(error.reason).toBe('timeout');
  });

  test('gives a file upload UPLOAD_TIMEOUT_MS instead, since a 2 MB logo on a slow phone connection takes longer', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    signIn();
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      (url, init) =>
        new Promise((resolve, reject) => {
          init.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
        }),
    );
    const form = new FormData();
    form.append('logo', new File(['png-bytes'], 'logo.png', { type: 'image/png' }));

    let settled = false;
    const pending = apiRequest('churchLogo', { body: form })
      .catch((e) => e)
      .finally(() => {
        settled = true;
      });
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS + 1);
    expect(settled).toBe(false);

    await vi.advanceTimersByTimeAsync(UPLOAD_TIMEOUT_MS - REQUEST_TIMEOUT_MS);
    const error = await pending;
    expect(UPLOAD_TIMEOUT_MS).toBe(60000);
    expect(error).toBeInstanceOf(NetworkError);
    expect(error.reason).toBe('timeout');
  });

  test('reports offline', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    server.use(http.get(`${API}/me`, () => HttpResponse.error()));

    const error = await apiRequest('me').catch((e) => e);
    expect(error).toBeInstanceOf(NetworkError);
    expect(error.reason).toBe('offline');
  });

  test('a failed request while online is reported as failed', async () => {
    server.use(http.get(`${API}/me`, () => HttpResponse.error()));

    await expect(apiRequest('me')).rejects.toMatchObject({ reason: 'failed' });
  });

  test('encodes path params and filter queries', async () => {
    let url;
    server.use(
      http.get(`${API}/accounts/:user`, ({ request }) => {
        url = new URL(request.url);
        return HttpResponse.json({ data: {} });
      }),
      http.get(`${API}/accounts`, ({ request }) => {
        url = new URL(request.url);
        return HttpResponse.json({ data: [] });
      }),
    );

    await apiRequest('account', { params: { user: 'a/b' } });
    expect(url.pathname).toBe('/api/v1/accounts/a%2Fb');

    await apiRequest('accounts', {
      query: { filter: { role: 'admin', status: undefined }, page: 2, search: '' },
    });
    expect(url.searchParams.get('filter[role]')).toBe('admin');
    expect(url.searchParams.get('page')).toBe('2');
    expect(url.searchParams.has('filter[status]')).toBe(false);
    expect(url.searchParams.has('search')).toBe(false);
  });

  test('a 429 carries Retry-After in seconds', async () => {
    server.use(
      http.post(`${API}/auth/sign-in`, () =>
        HttpResponse.json(
          {
            message: 'Too many attempts. Please wait and try again.',
            code: 'too_many_requests',
            request_id: 'R',
          },
          { status: 429, headers: { 'Retry-After': '120' } },
        ),
      ),
    );

    const error = await apiRequest('signIn', { body: {} }).catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(429);
    expect(error.retryAfter).toBe(120);
  });

  test('Retry-After as an HTTP date becomes seconds from now', async () => {
    const at = new Date(Date.now() + 90 * 1000).toUTCString();
    server.use(
      http.post(`${API}/auth/sign-in`, () =>
        HttpResponse.json(
          { message: 'Too many attempts.', code: 'too_many_requests', request_id: 'R' },
          { status: 429, headers: { 'Retry-After': at } },
        ),
      ),
    );

    const error = await apiRequest('signIn', { body: {} }).catch((e) => e);

    expect(error.retryAfter).toBeGreaterThanOrEqual(88);
    expect(error.retryAfter).toBeLessThanOrEqual(90);
  });

  test('retryAfter is null when the header is missing or unreadable', async () => {
    server.use(
      http.post(`${API}/auth/sign-in`, () =>
        HttpResponse.json(
          { message: 'Too many attempts.', code: 'too_many_requests', request_id: 'R' },
          { status: 429, headers: { 'Retry-After': 'soon' } },
        ),
      ),
    );

    const error = await apiRequest('signIn', { body: {} }).catch((e) => e);

    expect(error.retryAfter).toBeNull();
    expect(new ApiError(500, {}).retryAfter).toBeNull();
  });

  test('keeps an error’s details, when the API gives some (phase B: image_in_use)', () => {
    const uses = [{ type: 'template', id: 'T1', name: 'Welcome' }];

    expect(new ApiError(409, { code: 'image_in_use', details: { uses } }).details).toEqual({ uses });
    expect(new ApiError(409, { code: 'conflict' }).details).toBeNull();
    expect(new ApiError(409, { details: 'not an object' }).details).toBeNull();
  });

  test('returns null for 204', async () => {
    signIn();
    server.use(http.post(`${API}/auth/sign-out`, () => new HttpResponse(null, { status: 204 })));

    await expect(apiRequest('signOut')).resolves.toBeNull();
  });
});

describe('slow endpoints', () => {
  afterEach(() => {
    clearSession();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  test('give confirming an upload UPLOAD_TIMEOUT_MS: adding 2,000 people takes a while, and a timeout would hide that it worked', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    signIn();
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      (url, init) =>
        new Promise((resolve, reject) => {
          init.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
        }),
    );

    let settled = false;
    const pending = apiRequest('confirmUpload', { params: { upload: 'UP1' }, body: { assign: 'me' } })
      .catch((e) => e)
      .finally(() => {
        settled = true;
      });
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS + 1);
    expect(settled).toBe(false);

    await vi.advanceTimersByTimeAsync(UPLOAD_TIMEOUT_MS - REQUEST_TIMEOUT_MS);
    expect((await pending).reason).toBe('timeout');
  });
});

describe('apiDownload', () => {
  afterEach(() => clearSession());

  test('downloads a file with the token and hands back its contents', async () => {
    signIn();
    let seen;
    server.use(
      http.get(`${API}/people/upload-template`, ({ request }) => {
        seen = request;
        return new HttpResponse('First name,Phone', { headers: { 'Content-Type': 'text/csv' } });
      }),
    );

    const blob = await apiDownload('uploadTemplate', { query: { format: 'csv' } });

    expect(await blob.text()).toBe('First name,Phone');
    expect(seen.headers.get('authorization')).toBe('Bearer 1|abc');
    expect(new URL(seen.url).searchParams.get('format')).toBe('csv');
  });

  test('turns a failed download into an ApiError', async () => {
    signIn();
    server.use(
      http.get(`${API}/people/{person}/data`.replace('{person}', 'P1'), () =>
        HttpResponse.json({ message: 'This action is unauthorized.', code: 'forbidden' }, { status: 403 }),
      ),
    );

    await expect(apiDownload('personData', { params: { person: 'P1' } })).rejects.toBeInstanceOf(ApiError);
  });
});
