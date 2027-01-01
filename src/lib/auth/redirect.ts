import { ROLE_META, USER_ROLES, isUserRole } from "@/constants/roles";
import { AUTH_QUERY_PARAMS, ROUTES } from "@/constants/routes";
import type { UserRole } from "@/types/auth";

/**
 * Placeholder origin used only to parse untrusted, app-relative URLs safely
 * with the standard URL parser. It is never navigated to.
 */
const PLACEHOLDER_ORIGIN = "https://caresync.invalid";

const MAX_RETURN_PATH_LENGTH = 2048;

/** Public doctor profile path: `/doctors/<24-hex doctor id>` with no query or hash. */
const DOCTOR_DETAILS_PATH_PATTERN = /^\/doctors\/([0-9a-fA-F]{24})$/;

/**
 * Shared safety checks for untrusted, app-relative URLs. Returns the parsed URL
 * when it is a single-slash relative path with no backslashes or control
 * characters that resolves on the placeholder origin; otherwise `null`.
 */
function parseSafeRelativeUrl(raw: string | null | undefined): URL | null {
  if (typeof raw !== "string") {
    return null;
  }

  const value = raw.trim();
  if (value.length === 0 || value.length > MAX_RETURN_PATH_LENGTH) {
    return null;
  }
  if (!value.startsWith("/") || value.startsWith("//")) {
    return null;
  }
  if (value.includes("\\") || /[\u0000-\u001f\u007f]/.test(value)) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(value, PLACEHOLDER_ORIGIN);
  } catch {
    return null;
  }

  if (parsed.origin !== PLACEHOLDER_ORIGIN) {
    return null;
  }
  if (!parsed.pathname.startsWith("/") || parsed.pathname.startsWith("//")) {
    return null;
  }

  return parsed;
}

/**
 * Returns the role whose workspace owns `pathname`, or `null` when the path is
 * outside the patient, operator, and admin workspaces.
 */
export function getWorkspaceRoleForPath(pathname: string): UserRole | null {
  for (const role of USER_ROLES) {
    const workspaceRoot = ROLE_META[role].workspaceRoot;
    if (pathname === workspaceRoot || pathname.startsWith(`${workspaceRoot}/`)) {
      return role;
    }
  }

  return null;
}

/**
 * Validates an untrusted return path and returns an app-relative workspace URL
 * (pathname + search + hash), or `null` when it is not safe to use.
 *
 * Accepted values must:
 * - be a relative path starting with a single `/` (no `//host`, no scheme);
 * - contain no backslashes or control characters;
 * - resolve on the same origin; and
 * - point inside one of the three role workspaces (`/patient`, `/operator`,
 *   `/admin`), which also excludes auth pages, `/unauthorized`, and API paths.
 *
 * This prevents open redirects (`https://evil.example`, `//evil.example`),
 * auth-page redirect loops, and cross-role return paths.
 */
export function getSafeReturnPath(raw: string | null | undefined): string | null {
  const parsed = parseSafeRelativeUrl(raw);
  if (parsed === null) {
    return null;
  }
  if (getWorkspaceRoleForPath(parsed.pathname) === null) {
    return null;
  }

  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

/**
 * Validates an untrusted return path and returns the canonical public doctor
 * profile URL (`/doctors/<24-hex id>`) when it is safe, or `null` otherwise.
 *
 * It applies the same safety checks as `getSafeReturnPath` (single leading
 * slash, no backslashes/control characters, same-origin relative URL), then
 * requires the path to be exactly `/doctors/<hex ObjectId>` with no query
 * string or hash. The returned id is lowercased so the same profile always has
 * one canonical URL.
 */
export function getSafeDoctorDetailsPath(raw: string | null | undefined): string | null {
  const parsed = parseSafeRelativeUrl(raw);
  if (parsed === null || parsed.search !== "" || parsed.hash !== "") {
    return null;
  }

  const match = DOCTOR_DETAILS_PATH_PATTERN.exec(parsed.pathname);
  if (!match) {
    return null;
  }

  return `${ROUTES.doctors}/${match[1].toLowerCase()}`;
}

/**
 * Resolves the post-login destination for an authenticated user.
 *
 * The role comes from the backend-returned user. A requested workspace path is
 * used only when it is safe and belongs to that same role's workspace. A safe
 * doctor profile path (`/doctors/<id>`) is honored for patients, who are the
 * only role that books appointments; operators and admins keep landing in
 * their own workspace. Every other case falls back to the role's dashboard
 * home. Unknown roles are sent to `/unauthorized` instead of guessing a
 * destination.
 */
export function getPostLoginDestination(
  role: UserRole | null | undefined,
  requestedPath?: string | null,
): string {
  if (!isUserRole(role)) {
    return ROUTES.unauthorized;
  }

  const safePath = getSafeReturnPath(requestedPath);
  if (safePath !== null) {
    const pathname = new URL(safePath, PLACEHOLDER_ORIGIN).pathname;
    if (getWorkspaceRoleForPath(pathname) === role) {
      return safePath;
    }
  }

  if (role === "patient") {
    const doctorPath = getSafeDoctorDetailsPath(requestedPath);
    if (doctorPath !== null) {
      return doctorPath;
    }
  }

  return ROLE_META[role].homePath;
}

/**
 * Builds the `/login` URL for a protected destination, preserving a validated
 * return path as the `next` query parameter. Unsafe or non-workspace values are
 * dropped so the login URL stays plain `/login`.
 */
export function buildLoginHref(returnTo?: string | null): string {
  const safePath = getSafeReturnPath(returnTo);
  if (safePath === null) {
    return ROUTES.auth.login;
  }

  const params = new URLSearchParams({ [AUTH_QUERY_PARAMS.next]: safePath });
  return `${ROUTES.auth.login}?${params.toString()}`;
}

/**
 * Builds the `/login` URL used by the doctor profile booking action for a
 * guest. The `next` parameter is set only when `returnTo` is a safe doctor
 * profile path; anything else falls back to plain `/login`.
 */
export function buildDoctorLoginHref(returnTo?: string | null): string {
  const safePath = getSafeDoctorDetailsPath(returnTo);
  if (safePath === null) {
    return ROUTES.auth.login;
  }

  const params = new URLSearchParams({ [AUTH_QUERY_PARAMS.next]: safePath });
  return `${ROUTES.auth.login}?${params.toString()}`;
}

/**
 * Maximum time the one-shot sign-out marker stays armed. Guards consume it on
 * the very next unauthenticated redirect (normally within the same update as
 * the sign-out), so this only matters if no guarded layout was mounted.
 */
const SIGN_OUT_MARKER_TTL_MS = 5_000;

let signOutRedirectPending = false;
let signOutRedirectTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Marks that the next unauthenticated guard redirect is caused by an explicit
 * sign-out, so it must land on plain `/login` instead of preserving a return
 * path to the workspace the user just left. The marker is one-shot: later
 * visits to protected pages keep the normal `/login?next=…` behavior.
 */
export function markSignOutRedirect(): void {
  signOutRedirectPending = true;

  if (signOutRedirectTimer !== null) {
    clearTimeout(signOutRedirectTimer);
  }
  signOutRedirectTimer = setTimeout(() => {
    signOutRedirectPending = false;
    signOutRedirectTimer = null;
  }, SIGN_OUT_MARKER_TTL_MS);
}

/**
 * Resolves the `/login` URL for an unauthenticated guard redirect. Consumes a
 * pending sign-out marker once; otherwise behaves like `buildLoginHref`.
 */
export function resolveGuardLoginHref(returnTo?: string | null): string {
  if (signOutRedirectPending) {
    signOutRedirectPending = false;
    if (signOutRedirectTimer !== null) {
      clearTimeout(signOutRedirectTimer);
      signOutRedirectTimer = null;
    }
    return ROUTES.auth.login;
  }

  return buildLoginHref(returnTo);
}
