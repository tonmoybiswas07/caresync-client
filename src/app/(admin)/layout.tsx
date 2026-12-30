import type { ReactNode } from "react";
import { RoleGuard } from "@/components/auth";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";

const ADMIN_ROLES = ["admin"] as const;

/** Protected layout for the admin console (`/admin/...`). */
export default function AdminAreaLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard allowedRoles={ADMIN_ROLES}>
      <DashboardLayout role="admin">{children}</DashboardLayout>
    </RoleGuard>
  );
}
