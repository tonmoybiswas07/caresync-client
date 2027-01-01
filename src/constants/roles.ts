import { ROUTES } from "@/constants/routes";
import type { UserRole } from "@/types/auth";

/** Runtime list of roles supported by the CareSync API. */
export const USER_ROLES = ["patient", "operator", "admin"] as const satisfies readonly UserRole[];

export interface RoleMeta {
  /** Human-readable role name. */
  label: string;
  /** Name of the workspace / portal for this role. */
  portalName: string;
  /** Short description used on setup and placeholder pages. */
  description: string;
  /** Landing route for this role's workspace. */
  homePath: string;
  /** Path prefix that identifies this role's workspace (e.g. `/patient`). */
  workspaceRoot: string;
}

/**
 * Presentation metadata for each role. Used for placeholder pages and, later,
 * for role-based navigation. This is not an access-control mechanism: the
 * CareSync API authorizes every protected request.
 */
export const ROLE_META: Record<UserRole, RoleMeta> = {
  patient: {
    label: "Patient",
    portalName: "Patient portal",
    description:
      "Find verified specialists, book available consultation slots, and keep appointments, prescriptions, and reviews in one place.",
    homePath: ROUTES.patient.home,
    workspaceRoot: ROUTES.patient.root,
  },
  operator: {
    label: "Operator / Doctor",
    portalName: "Operator portal",
    description:
      "Maintain a doctor profile, publish availability, manage booked appointments, and issue prescriptions for patients.",
    homePath: ROUTES.operator.home,
    workspaceRoot: ROUTES.operator.home,
  },
  admin: {
    label: "Administrator",
    portalName: "Admin console",
    description:
      "Review doctor verification requests, manage users and operators, and oversee departments, clinics, and platform activity.",
    homePath: ROUTES.admin.home,
    workspaceRoot: ROUTES.admin.home,
  },
};

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && (USER_ROLES as readonly string[]).includes(value);
}
