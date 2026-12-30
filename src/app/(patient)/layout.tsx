import type { ReactNode } from "react";
import { RoleGuard } from "@/components/auth";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";

const PATIENT_ROLES = ["patient"] as const;

/** Protected layout for the patient workspace (`/patient/...`). */
export default function PatientAreaLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard allowedRoles={PATIENT_ROLES}>
      <DashboardLayout role="patient">{children}</DashboardLayout>
    </RoleGuard>
  );
}
