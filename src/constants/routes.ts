/**
 * Route paths for the CareSync client.
 *
 * Route groups map to URLs as follows:
 * - `(public)`  → `/` and other public pages
 * - `(auth)`    → `/login`, `/register` (reserved; pages arrive with the auth feature)
 * - `(patient)` → `/patient/...`
 * - `(operator)`→ `/operator/...`
 * - `(admin)`   → `/admin/...`
 */
export const ROUTES = {
  home: "/",
  auth: {
    login: "/login",
    register: "/register",
  },
  patient: {
    home: "/patient",
  },
  operator: {
    home: "/operator",
  },
  admin: {
    home: "/admin",
  },
} as const;
