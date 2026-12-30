/**
 * Route paths for the CareSync client.
 *
 * Route groups map to URLs as follows:
 * - `(public)`  → `/`, `/doctors`, `/departments`, `/design-system` (dev only)
 * - `(auth)`    → `/login`, `/register` (both implemented)
 * - `(patient)` → `/patient/...`
 * - `(operator)`→ `/operator/...`
 * - `(admin)`   → `/admin/...`
 *
 * Paths other than `/`, `/design-system`, `/login`, `/register`, and the role
 * workspace roots (`/patient`, `/operator`, `/admin`) are defined future
 * destinations. They are centralised here so navigation, breadcrumbs and
 * redirects never duplicate string literals.
 */
export const ROUTES = {
  home: "/",
  doctors: "/doctors",
  departments: "/departments",
  designSystem: "/design-system",
  auth: {
    login: "/login",
    register: "/register",
  },
  patient: {
    home: "/patient",
    appointments: "/patient/appointments",
    prescriptions: "/patient/prescriptions",
    notifications: "/patient/notifications",
    profile: "/patient/profile",
  },
  operator: {
    home: "/operator",
    profile: "/operator/profile",
    availability: "/operator/availability",
    appointments: "/operator/appointments",
    prescriptions: "/operator/prescriptions",
    notifications: "/operator/notifications",
  },
  admin: {
    home: "/admin",
    users: "/admin/users",
    operators: "/admin/operators",
    doctors: "/admin/doctors",
    departments: "/admin/departments",
    clinics: "/admin/clinics",
    appointments: "/admin/appointments",
    payments: "/admin/payments",
    notifications: "/admin/notifications",
  },
} as const;

/**
 * Query parameters used by auth redirects.
 *
 * `registered=1` is appended to `/login` after a successful patient
 * registration so the login page can show a one-time success notice (the
 * backend does not start a session on registration).
 */
export const AUTH_QUERY_PARAMS = {
  registered: "registered",
  registeredValue: "1",
} as const;
