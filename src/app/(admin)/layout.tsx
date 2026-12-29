import type { ReactNode } from "react";
import { RoleShell } from "@/components/layout/role-shell";

/** Layout for the admin console (`/admin/...`). */
export default function AdminAreaLayout({ children }: { children: ReactNode }) {
  return <RoleShell role="admin">{children}</RoleShell>;
}
