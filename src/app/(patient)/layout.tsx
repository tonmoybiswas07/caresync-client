import type { ReactNode } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";

/** Layout for the patient workspace (`/patient/...`). */
export default function PatientAreaLayout({ children }: { children: ReactNode }) {
  return <DashboardLayout role="patient">{children}</DashboardLayout>;
}
