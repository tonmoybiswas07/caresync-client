import { ROLE_META, USER_ROLES, isUserRole } from "@/constants/roles";
import { AUTH_QUERY_PARAMS, ROUTES } from "@/constants/routes";
import type { UserRole } from "@/types/auth";

/**
 * Placeholder origin used only to parse untrusted, app-relative URLs safely
 * with the standard URL parser. It is never navigated to.
 */
const PLACEHOLDER_ORIGIN = "https://caresync.invalid";

const MAX_RETURN_PATH_LENGTH = 2048;

/**
 * Returns the role whose workspace owns `pathname`, or `null` when the path is
 * outside the patient, operator, and admin workspaces.
 */
export function getWorkspaceRoleForPath(pathname: string): UserRole | null {
  for (const role of USER_ROLES) {
    const homePath = ROLE_META[role].homePath;
    if (pathname === homePath || pathname.startsWith(`${homePath}/`)) {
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
  if (getWorkspaceRoleForPath(parsed.pathname) === null) {
    return null;
  }

  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

/**
 * Resolves the post-login destination for an authenticated user.
 *
 * The role comes from the backend-returned user. A requested workspace path is
 * used only when it is safe and belongs to that same role's workspace; every
 * other case falls back to the role's dashboard home. Unknown roles are sent
 * to `/unauthorized` instead of guessing a destination.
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
