/**
 * In-memory session integration points for the CareSync client.
 *
 * Security model:
 * - The backend returns a short-lived access JWT (`POST /auth/login`) and does
 *   not set any cookie. It currently exposes no refresh endpoint and no
 *   refresh-token/revocation flow (`server/docs/authentication.md`).
 * - The access token therefore lives only in browser module memory. It is
 *   never written to localStorage, sessionStorage, IndexedDB, or cookies.
 * - No token state is held during server rendering, so a token cannot leak
 *   between SSR requests. A full page reload starts a new unauthenticated
 *   session until the backend provides an HttpOnly cookie/refresh flow.
 * - `setAccessToken` / `clearAccessToken` are called only by `AuthProvider`
 *   and the shared API client's `401` interceptor.
 */

const isBrowser = typeof window !== "undefined";

let accessToken: string | null = null;

const tokenListeners = new Set<() => void>();
const sessionExpiredListeners = new Set<() => void>();

/** Snapshot used by `useSyncExternalStore` during server rendering and hydration. */
export const getServerAccessToken = (): string | null => null;

export function getAccessToken(): string | null {
  return isBrowser ? accessToken : null;
}

export function setAccessToken(token: string | null): void {
  if (!isBrowser) {
    return;
  }

  const nextToken = token !== null && token.length > 0 ? token : null;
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
  if (!isBrowser || accessToken === null) {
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
