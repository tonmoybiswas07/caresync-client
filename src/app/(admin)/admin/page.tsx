import type { Metadata } from "next";
import { PortalPlaceholder } from "@/components/shared/portal-placeholder";

export const metadata: Metadata = {
  title: "Admin console",
  description: "Administrator workspace foundation for CareSync.",
};

export default function AdminConsolePage() {
  return <PortalPlaceholder role="admin" />;
}
