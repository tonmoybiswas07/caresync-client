/**
 * Route paths for the CareSync client.
 *
 * Route groups map to URLs as follows:
 * - `(public)`  → `/`, `/doctors`, `/departments`, `/design-system` (dev only)
 * - `(auth)`    → `/login`, `/register` (reserved; pages arrive with the auth feature)
 * - `(patient)` → `/patient/...`
 * - `(operator)`→ `/operator/...`
 * - `(admin)`   → `/admin/...`
 *
 * Paths other than `/` and `/design-system` are defined future destinations.
 * They are centralised here so navigation, breadcrumbs and redirects never
 * duplicate string literals.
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
