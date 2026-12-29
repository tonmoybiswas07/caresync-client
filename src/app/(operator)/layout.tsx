import type { ReactNode } from "react";
import { RoleShell } from "@/components/layout/role-shell";

/** Layout for the operator (doctor) workspace (`/operator/...`). */
export default function OperatorAreaLayout({ children }: { children: ReactNode }) {
  return <RoleShell role="operator">{children}</RoleShell>;
}
