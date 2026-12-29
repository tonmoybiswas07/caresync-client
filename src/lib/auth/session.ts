/**
 * In-memory session integration points for the CareSync client.
 *
 * The access token lives only in module memory:
 * - it is never written to localStorage, sessionStorage, or cookies;
 * - it is lost on a full page reload (the auth feature can later restore a
 *   session through a refresh flow or an httpOnly cookie).
 *
 * Login/logout flows are implemented in the authentication stage. They call
 * `setAccessToken` / `clearAccessToken`, and the API client attaches the
 * bearer token to outgoing requests.
 */

let accessToken: string | null = null;

const tokenListeners = new Set<() => void>();
const sessionExpiredListeners = new Set<() => void>();

/** Snapshot used by `useSyncExternalStore` during server rendering and hydration. */
export const getServerAccessToken = (): string | null => null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  const nextToken = token && token.length > 0 ? token : null;
  if (nextToken === accessToken) {
    return;
  }
  accessToken = nextToken;
  for (const listener of tokenListeners) {
    listener();
  }
}

/**
 * Clears the current access token.
 * @returns `true` only when a token was actually present, so callers can avoid
 * duplicate "session expired" notifications from concurrent 401 responses.
 */
export function clearAccessToken(): boolean {
  if (accessToken === null) {
    return false;
  }
  accessToken = null;
  for (const listener of tokenListeners) {
    listener();
  }
  return true;
}

/** Subscribe to token changes (used by `useSyncExternalStore`). */
export function subscribeToAccessToken(listener: () => void): () => void {
  tokenListeners.add(listener);
  return () => {
    tokenListeners.delete(listener);
  };
}

/**
 * Subscribe to session-expired events raised by the API client when an
 * authenticated request receives a 401 response.
 */
export function subscribeToSessionExpired(listener: () => void): () => void {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

export function notifySessionExpired(): void {
  for (const listener of sessionExpiredListeners) {
    listener();
  }
}
