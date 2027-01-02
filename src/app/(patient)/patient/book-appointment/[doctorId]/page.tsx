import type { Metadata } from "next";
import { Suspense } from "react";
import { AppointmentBooking, BookingSkeleton } from "@/components/booking";

export const metadata: Metadata = {
  title: "Book Appointment",
  description:
    "Choose an available date and time, add your visit details, and book an appointment with a verified CareSync doctor.",
  robots: { index: false, follow: false },
};

interface BookAppointmentPageProps {
  params: Promise<{ doctorId: string }>;
}

/**
 * Patient appointment booking page (`/patient/book-appointment/[doctorId]`).
 *
 * Lives under the `(patient)` route group, so `RoleGuard(["patient"])` and the
 * patient `DashboardLayout` wrap it: guests are sent to
 * `/login?next=/patient/book-appointment/<doctorId>` (preserving the selected
 * doctor), non-patient roles go to `/unauthorized`, and only authenticated
 * patients can reach the form.
 *
 * Next.js 16 conventions: `params` is a Promise. The runtime `doctorId` is
 * read inside an async child below a `Suspense` boundary (Cache Components),
 * with `BookingSkeleton` as the static fallback. The client island validates
 * the id, loads the doctor and availability from the public API, and calls
 * `POST /api/v1/appointments` only when the patient confirms.
 */
export default function BookAppointmentPage({ params }: BookAppointmentPageProps) {
  return (
    <Suspense fallback={<BookingSkeleton />}>
      <BookAppointmentRoute params={params} />
    </Suspense>
  );
}

async function BookAppointmentRoute({ params }: BookAppointmentPageProps) {
  const { doctorId } = await params;
  return <AppointmentBooking doctorId={doctorId} />;
}
