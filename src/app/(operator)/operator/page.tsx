import type { Metadata } from "next";
import { PortalPlaceholder } from "@/components/shared/portal-placeholder";

export const metadata: Metadata = {
  title: "Operator portal",
  description: "Operator and doctor workspace foundation for CareSync.",
};

export default function OperatorPortalPage() {
  return <PortalPlaceholder role="operator" />;
}
