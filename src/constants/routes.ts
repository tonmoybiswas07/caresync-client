/**
 * Route paths for the CareSync client.
 *
 * Route groups map to URLs as follows:
 * - `(public)`  → `/`, `/doctors`, `/departments`, `/design-system` (dev only)
 * - `(auth)`    → `/login`, `/register` (both implemented)
 * - `(patient)` → `/patient/...`
 * - `(operator)`→ `/operator/...`
 * - `(admin)`   → `/admin/...`
 * - standalone  → `/unauthorized` (access-denied page)
 *
 * Implemented pages are `/`, `/doctors`, `/doctors/[id]`, `/design-system`
 * (development), `/login`, `/register`, `/unauthorized`, the patient dashboard
 * (`/patient/dashboard`), the patient appointment booking page
 * (`/patient/book-appointment/[doctorId]`), the patient "My Appointments" page
 * (`/patient/appointments`) with its appointment details page
 * (`/patient/appointments/[id]`), and the operator/admin workspace roots
 * (`/operator`, `/admin`). `/patient` redirects to `/patient/dashboard` via
 * `next.config.ts`; the `/operator/dashboard` and `/admin/dashboard` paths
 * redirect to the operator and admin roots. Other workspace paths are defined
 * future destinations. They are centralised here so navigation, breadcrumbs
 * and redirects never duplicate string literals.
 */
export const ROUTES = {
  home: "/",
  doctors: "/doctors",
  departments: "/departments",
  designSystem: "/design-system",
  unauthorized: "/unauthorized",
  auth: {
    login: "/login",
    register: "/register",
  },
  patient: {
    /** Canonical patient dashboard route. */
    home: "/patient/dashboard",
    /** Legacy workspace root; redirects to `home`. */
    root: "/patient",
    /**
     * Patient appointment booking flow for one doctor
     * (`/patient/book-appointment/<doctorId>`).
     */
    bookAppointment: (doctorId: string) =>
      `/patient/book-appointment/${encodeURIComponent(doctorId)}`,
    /** Patient "My Appointments" listing (upcoming + paginated history). */
    appointments: "/patient/appointments",
    /** Appointment details and cancellation for one appointment id. */
    appointmentDetails: (appointmentId: string) =>
      `/patient/appointments/${encodeURIComponent(appointmentId)}`,
    prescriptions: "/patient/prescriptions",
    notifications: "/patient/notifications",
    profile: "/patient/profile",
    payments: "/patient/payments",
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
 * - `registered=1` is appended to `/login` after a successful patient
 *   registration so the login page can show a one-time success notice (the
 *   backend does not start a session on registration).
 * - `next` carries a validated, app-relative workspace path (for example
 *   `/patient/appointments`) so a visitor who was sent to `/login` from a
 *   protected page can return there after signing in with the matching role.
 *   Patients may also carry a safe doctor profile path (`/doctors/<id>`) from
 *   the profile booking card so they return to that doctor after signing in.
 */
export const AUTH_QUERY_PARAMS = {
  registered: "registered",
  registeredValue: "1",
  next: "next",
} as const;
