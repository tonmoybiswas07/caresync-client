import type { Metadata } from "next";
import { PatientDashboard } from "@/components/patient-dashboard";

export const metadata: Metadata = {
  title: "Patient Dashboard",
  description:
    "View your CareSync appointments, account summary, and quick actions in one place.",
};

export default function PatientDashboardPage() {
  return <PatientDashboard />;
}
