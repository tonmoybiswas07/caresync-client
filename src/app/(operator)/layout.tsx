import type { ReactNode } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";

/** Layout for the operator (doctor) workspace (`/operator/...`). */
export default function OperatorAreaLayout({ children }: { children: ReactNode }) {
  return <DashboardLayout role="operator">{children}</DashboardLayout>;
}
