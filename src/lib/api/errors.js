/**
 * An error response from the API, in the contract's shape:
 * { message, code, errors (422 only), details (some domain errors), request_id }.
 */
export class ApiError extends Error {
  /**
   * @param {number} status
   * @param {unknown} body the parsed JSON body (may be anything)
   * @param {{ retryAfter?: number | null }} [details] `retryAfter`: seconds to wait, from a 429's Retry-After header
   */
  constructor(status, body, { retryAfter = null } = {}) {
    const shape = body !== null && typeof body === 'object' ? body : {};
    super(typeof shape.message === 'string' ? shape.message : 'Something went wrong.');
    this.name = 'ApiError';
    this.status = status;
    this.code = typeof shape.code === 'string' ? shape.code : 'http_error';
    /** @type {Record<string, string[]>} */
    this.fieldErrors = shape.errors !== null && typeof shape.errors === 'object' ? shape.errors : {};
    /** @type {Record<string, unknown> | null} what the client needs to act on it, e.g. image_in_use's `uses` */
    this.details = shape.details !== null && typeof shape.details === 'object' ? shape.details : null;
    /** @type {string | null} */
    this.requestId = typeof shape.request_id === 'string' ? shape.request_id : null;
    /** @type {number | null} */
    this.retryAfter = retryAfter;
  }
}

/** The request never got an answer: offline, timed out, or failed in transit. */
export class NetworkError extends Error {
  /** @param {'offline' | 'timeout' | 'failed'} reason */
  constructor(reason) {
    super(
      {
        offline: 'You’re offline. Check your connection and try again.',
        timeout: 'The server took too long to answer. Try again.',
        failed: 'We couldn’t reach the server. Try again.',
      }[reason],
    );
    this.name = 'NetworkError';
    this.reason = reason;
  }
}

/**
 * @param {unknown} error
 * @returns {error is ApiError}
 */
export const isApiError = (error) => error instanceof ApiError;
