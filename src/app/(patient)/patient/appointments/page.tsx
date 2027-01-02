import type { Metadata } from "next";
import { Suspense } from "react";
import {
  MyAppointments,
  MyAppointmentsPageSkeleton,
} from "@/components/patient-appointments";

export const metadata: Metadata = {
  title: "My Appointments",
  description:
    "Review your upcoming CareSync appointments, filter your appointment history by status, and open any appointment for details.",
  robots: { index: false, follow: false },
};

/**
 * Patient "My Appointments" page (`/patient/appointments`).
 *
 * Lives under the `(patient)` route group, so `RoleGuard(["patient"])` and the
 * patient `DashboardLayout` wrap it: guests are sent to
 * `/login?next=/patient/appointments`, non-patient roles go to
 * `/unauthorized`, and only authenticated patients can reach the list.
 *
 * `MyAppointments` reads `?status=&page=` with `useSearchParams()`, which
 * requires a `Suspense` boundary during prerender; the page skeleton is the
 * static fallback.
 */
export default function MyAppointmentsPage() {
  return (
    <Suspense fallback={<MyAppointmentsPageSkeleton />}>
      <MyAppointments />
    </Suspense>
  );
}
