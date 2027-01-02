"use client";

import { CalendarHeart, Stethoscope } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { TYPOGRAPHY } from "@/constants/typography";
import { useAsyncResource } from "@/hooks/use-async-resource";
import {
  APPOINTMENT_HISTORY_PAGE_SIZE,
  parsePatientAppointmentsQuery,
} from "@/lib/patient-appointments";
import { cn } from "@/lib/utils";
import {
  createPublicDoctorResolver,
  loadAppointmentHistory,
  loadUpcomingAppointments,
} from "@/services/patient-appointments.service";
import { AppointmentHistorySection } from "./appointment-history-section";
import { UpcomingAppointmentsSection } from "./upcoming-appointments-section";

/**
 * Patient "My Appointments" page (`/patient/appointments`).
 *
 * Only mounts inside the patient workspace (`RoleGuard(["patient"])` in
 * `app/(patient)/layout.tsx`), so a patient session is always present when
 * the loaders run. Every value comes from authenticated backend responses:
 * - Upcoming: every active-status appointment (`pending`, `confirmed`,
 *   `in_progress`), fetched per status so older pending records on later pages
 *   are never missed.
 * - History: one paginated page of `GET /api/v1/appointments/me` with the
 *   optional single `status` filter parsed from `?status=…&page=…`.
 * - Doctor names/specialties: public `GET /api/v1/doctors/:id` via a shared
 *   page-session resolver (failures fall back to "Doctor details unavailable").
 *
 * No patient id is ever sent: the backend scopes both requests to the bearer
 * token. Filter and pagination links use Next.js `<Link>` so the memory-only
 * session survives navigation.
 */
export function MyAppointments() {
  const searchParams = useSearchParams();
  const { status: statusFilter, page } = parsePatientAppointmentsQuery(searchParams);
  const [resolver] = useState(createPublicDoctorResolver);

  const upcomingLoader = useCallback(
    (signal: AbortSignal) => loadUpcomingAppointments(signal, resolver),
    [resolver],
  );
  const upcoming = useAsyncResource(upcomingLoader);

  const historyLoader = useCallback(
    (signal: AbortSignal) =>
      loadAppointmentHistory(
        { page, limit: APPOINTMENT_HISTORY_PAGE_SIZE, status: statusFilter },
        signal,
        resolver,
      ),
    [page, statusFilter, resolver],
  );
  const history = useAsyncResource(historyLoader, {
    resetKey: `${statusFilter ?? "all"}:${page}`,
  });

  return (
    <div className="flex flex-col gap-6 sm:gap-7">
      <section
        aria-labelledby="my-appointments-heading"
        className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card sm:p-7"
      >
        <div
          aria-hidden="true"
          className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60"
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-primary-strong uppercase">
              <CalendarHeart className="size-4 shrink-0" aria-hidden="true" />
              Patient workspace
            </p>
            <h1 id="my-appointments-heading" className={TYPOGRAPHY.pageTitle}>
              My Appointments
            </h1>
            <p className={TYPOGRAPHY.pageDescription}>
              Review your upcoming visits, browse your full appointment history, and open any
              appointment to see its details or cancel it.
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
            <Link href={ROUTES.doctors} className={cn(buttonVariants({ size: "lg" }))}>
              <Stethoscope className="size-5" aria-hidden="true" />
              Find Doctors
            </Link>
            <p className="text-xs leading-5 text-muted-foreground">
              Book a visit with a verified specialist.
            </p>
          </div>
        </div>
      </section>

      <UpcomingAppointmentsSection
        status={upcoming.status}
        appointments={upcoming.data ?? []}
        errorMessage={upcoming.errorMessage}
        onRetry={upcoming.reload}
      />

      <AppointmentHistorySection
        status={history.status}
        result={history.data}
        errorMessage={history.errorMessage}
        onRetry={history.reload}
        activeStatus={statusFilter}
        requestedPage={page}
      />
    </div>
  );
}
