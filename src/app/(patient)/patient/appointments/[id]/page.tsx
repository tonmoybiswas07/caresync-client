import type { Metadata } from "next";
import { Suspense } from "react";
import {
  AppointmentDetails,
  AppointmentDetailsSkeleton,
} from "@/components/patient-appointments";

export const metadata: Metadata = {
  title: "Appointment Details",
  description:
    "View the date, time, doctor, status, payment details, and cancellation options for a CareSync appointment.",
  robots: { index: false, follow: false },
};

interface AppointmentDetailsPageProps {
  params: Promise<{ id: string }>;
}

/**
 * Patient appointment details page (`/patient/appointments/[id]`).
 *
 * Lives under the `(patient)` route group, so `RoleGuard(["patient"])` and the
 * patient `DashboardLayout` wrap it: guests are sent to
 * `/login?next=/patient/appointments/<id>`, non-patient roles go to
 * `/unauthorized`. Ownership is enforced by the backend on
 * `GET /api/v1/appointments/:id` and `PATCH /api/v1/appointments/:id/cancel`.
 *
 * Next.js 16 conventions: `params` is a Promise. The runtime `id` is read
 * inside an async child below a `Suspense` boundary (Cache Components), with
 * `AppointmentDetailsSkeleton` as the static fallback.
 */
export default function AppointmentDetailsPage({ params }: AppointmentDetailsPageProps) {
  return (
    <Suspense fallback={<AppointmentDetailsSkeleton />}>
      <AppointmentDetailsRoute params={params} />
    </Suspense>
  );
}

async function AppointmentDetailsRoute({ params }: AppointmentDetailsPageProps) {
  const { id } = await params;
  return <AppointmentDetails appointmentId={id} />;
}
