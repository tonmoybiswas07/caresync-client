import {
  Bell,
  BriefcaseMedical,
  Building2,
  CalendarCheck,
  CalendarClock,
  CreditCard,
  House,
  LayoutDashboard,
  Pill,
  Stethoscope,
  UserCog,
  UserRound,
  Users,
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
  description?: string;
}

export interface FooterLink {
  label: string;
  href: string;
}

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
    label: "Departments",
    href: ROUTES.departments,
    icon: Building2,
    description: "Browse care areas",
  },
];

/** Account entry points. Authentication logic arrives in a later stage. */
export const AUTH_NAV_ITEMS = [
  { label: "Login", href: ROUTES.auth.login, icon: UserRound },
  { label: "Register", href: ROUTES.auth.register, icon: UserRound },
] as const satisfies readonly NavItem[];

export const FOOTER_QUICK_LINKS: readonly FooterLink[] = [
  { label: "Home", href: ROUTES.home },
  { label: "Find Doctors", href: ROUTES.doctors },
  { label: "Departments", href: ROUTES.departments },
];

export const FOOTER_PATIENT_LINKS: readonly FooterLink[] = [
  { label: "Patient dashboard", href: ROUTES.patient.home },
  { label: "Appointments", href: ROUTES.patient.appointments },
  { label: "Prescriptions", href: ROUTES.patient.prescriptions },
  { label: "Notifications", href: ROUTES.patient.notifications },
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
    { label: "Appointments", href: ROUTES.patient.appointments, icon: CalendarCheck },
    { label: "Prescriptions", href: ROUTES.patient.prescriptions, icon: Pill },
    { label: "Notifications", href: ROUTES.patient.notifications, icon: Bell },
    { label: "Profile", href: ROUTES.patient.profile, icon: UserRound },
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
