// The one HTTP client (react.md). Sends the bearer token, never cookies, times
// out after 15 s and turns every failure into ApiError or NetworkError.

import { ENDPOINTS } from './endpoints';
import { ApiError, NetworkError } from './errors';
import { clearSession, readSession } from './token';

export const REQUEST_TIMEOUT_MS = 15000;
/** File uploads: a 2 MB logo on a slow phone connection, plus the server's own upload, takes longer. */
export const UPLOAD_TIMEOUT_MS = 60000;

const baseUrl = () => String(import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

const passwordChangeListeners = new Set();

/**
 * Calls `listener` when the API refuses a request because the account must
 * choose its own password first (a 403 `password_change_required`, phase B).
 * @param {() => void} listener
 * @returns {() => void} stops listening
 */
export const onPasswordChangeRequired = (listener) => {
  passwordChangeListeners.add(listener);
  return () => passwordChangeListeners.delete(listener);
};

/**
 * The full address of an API path, for a page the browser goes to itself
 * rather than a fetch (signing in with Google).
 * @param {string} path starting with "/", e.g. "/auth/google/redirect?for=staff"
 */
export const apiUrl = (path) => `${baseUrl()}${path}`;

/** Fills `{name}` placeholders with URL-encoded values. */
const fillPath = (path, params = {}) =>
  path.replace(/\{(\w+)\}/g, (_, name) => {
    if (params[name] === undefined || params[name] === null)
      throw new Error(`Missing path parameter "${name}".`);
    return encodeURIComponent(String(params[name]));
  });

/** Adds query values; nested objects become `key[sub]`. Empty values are left out. */
const appendQuery = (searchParams, query, prefix = '') => {
  for (const [key, value] of Object.entries(query ?? {})) {
    const name = prefix ? `${prefix}[${key}]` : key;
    if (value === undefined || value === null || value === '') continue;
    if (typeof value === 'object') appendQuery(searchParams, value, name);
    else searchParams.append(name, String(value));
  }
};

/**
 * Follows the caller's signal and times out on its own, without
 * AbortSignal.any (not in Safari 16.4).
 */
const timeoutSignal = (callerSignal, timeoutMs) => {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onAbort = () => controller.abort();
  callerSignal?.addEventListener('abort', onAbort, { once: true });

  return {
    signal: controller.signal,
    timedOut: () => timedOut,
    done: () => {
      clearTimeout(timer);
      callerSignal?.removeEventListener('abort', onAbort);
    },
  };
};

const parseBody = async (response) => {
  const text = await response.text();
  if (text === '') return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/**
 * Sends a request to an endpoint by name and returns the successful response.
 * @param {keyof typeof ENDPOINTS} name
 * @param {{ params?: Record<string, string>, query?: Record<string, unknown>, body?: unknown, signal?: AbortSignal }} options
 * @param {number} [timeoutMs] defaults by kind: uploads and slow endpoints get longer
 * @returns {Promise<Response>}
 * @throws {ApiError | NetworkError}
 */
const send = async (name, { params, query, body, signal } = {}, timeoutMs) => {
  const endpoint = ENDPOINTS[name];
  if (!endpoint) throw new Error(`Unknown endpoint "${name}".`);

  const url = new URL(`${baseUrl()}${fillPath(endpoint.path, params)}`);
  appendQuery(url.searchParams, query);

  // A FormData body (a file upload) goes as it is: the browser sets the
  // multipart Content-Type with its boundary.
  const isForm = body instanceof FormData;
  const headers = { Accept: 'application/json' };
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  const session = readSession();
  if (session) headers.Authorization = `Bearer ${session.token}`;

  const timeout = timeoutSignal(
    signal,
    timeoutMs ?? (isForm || endpoint.slow ? UPLOAD_TIMEOUT_MS : REQUEST_TIMEOUT_MS),
  );
  let response;
  try {
    response = await fetch(url, {
      method: endpoint.method,
      headers,
      body: body === undefined || isForm ? body : JSON.stringify(body),
      credentials: 'omit',
      signal: timeout.signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error; // the caller cancelled (TanStack Query does this)
    if (timeout.timedOut()) throw new NetworkError('timeout');
    throw new NetworkError(navigator.onLine === false ? 'offline' : 'failed');
  } finally {
    timeout.done();
  }

  if (response.ok) return response;

  const data = await parseBody(response);
  if (response.status === 401) clearSession('expired');
  if (response.status === 403 && data?.code === 'password_change_required') {
    passwordChangeListeners.forEach((listener) => listener());
  }
  throw new ApiError(response.status, data, {
    retryAfter: parseRetryAfter(response.headers.get('Retry-After')),
  });
};

/**
 * Calls an API endpoint by name (see endpoints.js).
 * @param {keyof typeof ENDPOINTS} name
 * @param {{ params?: Record<string, string>, query?: Record<string, unknown>, body?: unknown, signal?: AbortSignal }} [options]
 * @returns {Promise<any>} the parsed JSON, or null for an empty (204) response
 * @throws {ApiError | NetworkError}
 */
export const apiRequest = async (name, options) => parseBody(await send(name, options));

/**
 * Downloads a file from an endpoint by name, with the signed-in token (so a
 * file never goes through a public URL). The caller names the file when it
 * saves it: the API's Content-Disposition isn't readable across origins.
 * @param {keyof typeof ENDPOINTS} name
 * @param {{ params?: Record<string, string>, query?: Record<string, unknown>, signal?: AbortSignal }} [options]
 * @returns {Promise<Blob>}
 * @throws {ApiError | NetworkError}
 */
export const apiDownload = async (name, options) => (await send(name, options, UPLOAD_TIMEOUT_MS)).blob();

/**
 * Retry-After is either whole seconds or an HTTP date.
 * @param {string | null} value
 * @returns {number | null} seconds to wait, or null if absent or unreadable
 */
function parseRetryAfter(value) {
  if (value === null) return null;
  if (/^\d+$/.test(value.trim())) return Number(value.trim());
  const at = Date.parse(value);
  return Number.isNaN(at) ? null : Math.max(0, Math.ceil((at - Date.now()) / 1000));
}
