import type { ReactNode } from "react";
import { RoleShell } from "@/components/layout/role-shell";

/** Layout for the patient workspace (`/patient/...`). */
export default function PatientAreaLayout({ children }: { children: ReactNode }) {
  return <RoleShell role="patient">{children}</RoleShell>;
}
