import type { ReactNode } from "react";
import { RoleGuard } from "@/components/auth";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";

const OPERATOR_ROLES = ["operator"] as const;

/** Protected layout for the operator (doctor) workspace (`/operator/...`). */
export default function OperatorAreaLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard allowedRoles={OPERATOR_ROLES}>
      <DashboardLayout role="operator">{children}</DashboardLayout>
    </RoleGuard>
  );
}
