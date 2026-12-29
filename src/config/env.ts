/**
 * Public runtime configuration for the CareSync client.
 *
 * Only `NEXT_PUBLIC_*` variables belong here: Next.js inlines them into the
 * browser bundle at build time, so they must never contain secrets.
 */

/** Local Express API server (see `server/.env.example` → PORT=5001, mounted at /api/v1). */
export const DEFAULT_API_BASE_URL = "http://localhost:5001/api/v1";

/** Request timeout for API calls, in milliseconds. */
const API_TIMEOUT_MS = 15_000;

function normalizeApiBaseUrl(rawValue: string | undefined): string {
  const value = rawValue?.trim();
  if (!value) {
    return DEFAULT_API_BASE_URL;
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(
      `Invalid NEXT_PUBLIC_API_BASE_URL "${value}". Expected an absolute http(s) URL such as ${DEFAULT_API_BASE_URL}.`,
    );
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(
      `Invalid NEXT_PUBLIC_API_BASE_URL "${value}". Only http and https URLs are supported.`,
    );
  }

  // The Axios base URL is joined with paths that start with "/", so drop trailing slashes.
  return value.replace(/\/+$/, "");
}

export const env = {
  /** Base URL of the CareSync API, including the `/api/v1` version prefix. */
  apiBaseUrl: normalizeApiBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL),
  /** Request timeout for API calls in milliseconds. */
  apiTimeoutMs: API_TIMEOUT_MS,
} as const;
