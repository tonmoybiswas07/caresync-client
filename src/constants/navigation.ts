import {
  Bell,
  BriefcaseMedical,
  Building2,
  CalendarCheck,
  CalendarClock,
  CreditCard,
  House,
  Layers,
  LayoutDashboard,
  LogIn,
  Pill,
  Stethoscope,
  UserCog,
  UserRound,
  UserPlus,
  Users,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { ROUTES } from "@/constants/routes";
import type { UserRole } from "@/types/auth";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Match the pathname exactly (used for workspace dashboard roots). */
  exact?: boolean;
  /**
   * Fragment for a homepage section link (e.g. `#specialties`). Such items are
   * active only on `/` while that fragment is the current hash.
   */
  hash?: string;
  description?: string;
  /** True for a feature whose page does not exist yet; rendered disabled. */
  comingSoon?: boolean;
}

export interface FooterLink {
  label: string;
  href: string;
}

/** Section ids rendered on the public homepage; used by in-page links. */
export const HOME_SECTION_IDS = {
  specialties: "specialties",
  featuredDoctors: "featured-doctors",
  howItWorks: "how-it-works",
} as const;

/** Homepage section links (`/#specialties`, `/#featured-doctors`, `/#how-it-works`). */
export const HOME_SECTION_LINKS = {
  specialties: `${ROUTES.home}#${HOME_SECTION_IDS.specialties}`,
  featuredDoctors: `${ROUTES.home}#${HOME_SECTION_IDS.featuredDoctors}`,
  howItWorks: `${ROUTES.home}#${HOME_SECTION_IDS.howItWorks}`,
} as const;

/** Primary public navigation shown in the navbar and mobile sheet. */
export const PUBLIC_NAV_ITEMS: readonly NavItem[] = [
  { label: "Home", href: ROUTES.home, icon: House, exact: true },
  {
    label: "Find Doctors",
    href: ROUTES.doctors,
    icon: Stethoscope,
    description: "Search verified specialists",
  },
  {
    label: "Specialties",
    href: HOME_SECTION_LINKS.specialties,
    icon: Layers,
    hash: `#${HOME_SECTION_IDS.specialties}`,
    description: "Browse care areas",
  },
  {
    label: "How It Works",
    href: HOME_SECTION_LINKS.howItWorks,
    icon: Workflow,
    hash: `#${HOME_SECTION_IDS.howItWorks}`,
    description: "Three steps from search to consultation",
  },
];

/** Account entry points shown in the public navigation. */
export const AUTH_NAV_ITEMS = [
  { label: "Login", href: ROUTES.auth.login, icon: LogIn },
  { label: "Register", href: ROUTES.auth.register, icon: UserPlus },
] as const satisfies readonly NavItem[];

/**
 * Navbar "Book Appointment" destination.
 *
 * Booking requires a patient account, so guests are sent to the working
 * registration page. Signed-in visitors are sent to the doctor directory
 * (`/doctors`) to choose a verified specialist; doctor profiles explain the
 * current booking status honestly.
 */
export const BOOK_APPOINTMENT_NAV = {
  label: "Book Appointment",
  guestHref: ROUTES.auth.register,
  authenticatedHref: ROUTES.doctors,
} as const;

export const FOOTER_QUICK_LINKS: readonly FooterLink[] = [
  { label: "Home", href: ROUTES.home },
  { label: "How It Works", href: HOME_SECTION_LINKS.howItWorks },
  { label: "Specialties", href: HOME_SECTION_LINKS.specialties },
  { label: "Find Doctors", href: ROUTES.doctors },
];

export const FOOTER_DOCTOR_LINKS: readonly FooterLink[] = [
  { label: "Find Doctors", href: ROUTES.doctors },
  { label: "Browse Specialties", href: HOME_SECTION_LINKS.specialties },
  { label: "Featured Doctors", href: HOME_SECTION_LINKS.featuredDoctors },
  { label: "How It Works", href: HOME_SECTION_LINKS.howItWorks },
];

export const FOOTER_ACCOUNT_LINKS: readonly FooterLink[] = [
  { label: "Login", href: ROUTES.auth.login },
  { label: "Create Patient Account", href: ROUTES.auth.register },
  { label: "Patient Dashboard", href: ROUTES.patient.home },
];

/**
 * Role-based dashboard navigation.
 *
 * This configuration only drives presentation and navigation. It is not an
 * access-control mechanism — the CareSync API authorizes every protected
 * request based on the authenticated user's role.
 */
export const DASHBOARD_NAVIGATION: Record<UserRole, readonly NavItem[]> = {
  patient: [
    { label: "Dashboard", href: ROUTES.patient.home, icon: LayoutDashboard, exact: true },
    { label: "Find Doctors", href: ROUTES.doctors, icon: Stethoscope },
    {
      label: "My Appointments",
      href: ROUTES.patient.appointments,
      icon: CalendarCheck,
      comingSoon: true,
    },
    {
      label: "My Profile",
      href: ROUTES.patient.profile,
      icon: UserRound,
      comingSoon: true,
    },
    {
      label: "Payments",
      href: ROUTES.patient.payments,
      icon: CreditCard,
      comingSoon: true,
    },
  ],
  operator: [
    { label: "Dashboard", href: ROUTES.operator.home, icon: LayoutDashboard, exact: true },
    { label: "Doctor Profile", href: ROUTES.operator.profile, icon: UserCog },
    { label: "Availability", href: ROUTES.operator.availability, icon: CalendarClock },
    { label: "Appointments", href: ROUTES.operator.appointments, icon: CalendarCheck },
    { label: "Prescriptions", href: ROUTES.operator.prescriptions, icon: Pill },
    { label: "Notifications", href: ROUTES.operator.notifications, icon: Bell },
  ],
  admin: [
    { label: "Dashboard", href: ROUTES.admin.home, icon: LayoutDashboard, exact: true },
    { label: "Users", href: ROUTES.admin.users, icon: Users },
    { label: "Operators", href: ROUTES.admin.operators, icon: BriefcaseMedical },
    { label: "Doctors", href: ROUTES.admin.doctors, icon: Stethoscope },
    { label: "Departments", href: ROUTES.admin.departments, icon: Building2 },
    { label: "Clinics", href: ROUTES.admin.clinics, icon: Building2 },
    { label: "Appointments", href: ROUTES.admin.appointments, icon: CalendarCheck },
    { label: "Payments", href: ROUTES.admin.payments, icon: CreditCard },
    { label: "Notifications", href: ROUTES.admin.notifications, icon: Bell },
  ],
};

/**
 * Determines whether a navigation item matches the current pathname.
 * Exact items (workspace dashboards) only match themselves; nested items also
 * match their child routes (e.g. `/patient/appointments/123`).
 */
export function isNavItemActive(
  pathname: string | null,
  item: Pick<NavItem, "href" | "exact">,
): boolean {
  if (!pathname) {
    return false;
  }

  const href = item.href;
  if (item.exact || href === ROUTES.home) {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Fragments owned by homepage section links in the public navigation. */
const PUBLIC_SECTION_HASHES: ReadonlySet<string> = new Set(
  PUBLIC_NAV_ITEMS.flatMap((item) => (item.hash ? [item.hash] : [])),
);

/**
 * Active state for the public navbar.
 *
 * - A section link (`/#specialties`, `/#how-it-works`) is active only on `/`
 *   while its fragment is the current hash.
 * - Home is active on `/` unless a section link owns the current hash.
 * - Every other item uses the standard pathname matching.
 */
export function isPublicNavItemActive(
  pathname: string | null,
  hash: string,
  item: Pick<NavItem, "href" | "exact" | "hash">,
): boolean {
  if (!pathname) {
    return false;
  }

  if (item.hash) {
    return pathname === ROUTES.home && hash === item.hash;
  }

  if (item.href === ROUTES.home) {
    return pathname === ROUTES.home && !PUBLIC_SECTION_HASHES.has(hash);
  }

  return isNavItemActive(pathname, item);
}
