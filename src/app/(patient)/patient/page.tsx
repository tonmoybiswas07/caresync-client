import type { Metadata } from "next";
import { PortalPlaceholder } from "@/components/shared/portal-placeholder";

export const metadata: Metadata = {
  title: "Patient portal",
  description: "Patient workspace foundation for CareSync.",
};

export default function PatientPortalPage() {
  return <PortalPlaceholder role="patient" />;
}
