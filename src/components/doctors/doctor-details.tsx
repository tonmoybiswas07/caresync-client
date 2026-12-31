"use client";

import { ArrowLeft, RotateCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo } from "react";
import { ErrorState } from "@/components/feedback/error-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { ApiError } from "@/lib/api/errors";
import {
  groupAvailableSlotsByDay,
  isValidDoctorId,
  summarizeAvailability,
} from "@/lib/doctor-details";
import { cn } from "@/lib/utils";
import { DOCTOR_SLOT_LIMITS, getPublicDoctorById, listPublicDoctorSlots } from "@/services/doctor.service";
import type { PublicDoctorSummary } from "@/types/doctor";
import { BookingCard } from "./booking-card";
import { DoctorAvailability } from "./doctor-availability";
import { DoctorDetailsSkeleton } from "./doctor-details-skeleton";
import { DoctorInformation } from "./doctor-information";
import { DoctorNotFound } from "./doctor-not-found";
import { DoctorProfileHeader } from "./doctor-profile-header";

/** Loader result that separates "invalid link" and "not found" from API failures. */
type DoctorLoadResult =
  | { kind: "found"; doctor: PublicDoctorSummary }
  | { kind: "invalid" }
  | { kind: "not-found" };

/**
 * Fetches the public doctor. A 400/404 is an expected page state, so it is
 * returned as data; network, timeout, cancellation and server failures are
 * rethrown so `useAsyncResource` turns them into a friendly retryable error.
 */
async function loadDoctorProfile(
  doctorId: string,
  signal: AbortSignal,
): Promise<DoctorLoadResult> {
  try {
    const doctor = await getPublicDoctorById(doctorId, signal);
    return { kind: "found", doctor };
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 404) {
        return { kind: "not-found" };
      }
      if (error.status === 400) {
        return { kind: "invalid" };
      }
    }
    throw error;
  }
}

export interface DoctorDetailsProps {
  /** Raw dynamic route segment from `/doctors/[id]`. */
  doctorId: string;
}

/**
 * Client island for the public doctor profile page (`/doctors/[id]`).
 *
 * The route shell renders the breadcrumb and a Suspense fallback; this island
 * validates the id, loads the doctor from `GET /api/v1/doctors/:id`, and only
 * after the doctor is confirmed loads `GET /api/v1/doctors/:doctorId/slots`
 * for the availability section and booking summary. Malformed ids never reach
 * the API. No appointment is created and no unavailable slot is shown as
 * bookable.
 */
export function DoctorDetails({ doctorId }: DoctorDetailsProps) {
  if (!isValidDoctorId(doctorId)) {
    return <DoctorNotFound reason="invalid" />;
  }

  return <ValidDoctorDetails doctorId={doctorId.toLowerCase()} />;
}

function ValidDoctorDetails({ doctorId }: { doctorId: string }) {
  const doctorLoader = useCallback(
    (signal: AbortSignal) => loadDoctorProfile(doctorId, signal),
    [doctorId],
  );
  const doctorResource = useAsyncResource(doctorLoader, { resetKey: doctorId });

  if (doctorResource.status === "loading") {
    return <DoctorDetailsSkeleton />;
  }

  if (doctorResource.status === "error") {
    return (
      <DoctorLoadError
        message={doctorResource.errorMessage}
        onRetry={doctorResource.reload}
      />
    );
  }

  const result = doctorResource.data;
  if (!result || result.kind === "invalid") {
    return <DoctorNotFound reason="invalid" />;
  }
  if (result.kind === "not-found") {
    return <DoctorNotFound reason="not-found" />;
  }

  return <DoctorProfile doctor={result.doctor} />;
}

function DoctorLoadError({
  message,
  onRetry,
}: {
  message: string | null;
  onRetry: () => void;
}) {
  return (
    <section
      aria-labelledby="doctor-load-error-heading"
      className="mx-auto w-full max-w-xl rounded-2xl border border-border bg-card px-4 py-8 shadow-card sm:px-8"
    >
      <h1 id="doctor-load-error-heading" className="sr-only">
        Doctor profile unavailable
      </h1>
      <ErrorState
        title="We couldn't load this doctor's profile"
        description={
          message ?? "Something went wrong while loading this profile. Please try again."
        }
        action={
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button type="button" size="lg" onClick={onRetry}>
              <RotateCw className="size-4" aria-hidden="true" />
              Try again
            </Button>
            <Link
              href={ROUTES.doctors}
              className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to Doctors
            </Link>
          </div>
        }
      />
    </section>
  );
}

function DoctorProfile({ doctor }: { doctor: PublicDoctorSummary }) {
  const slotsLoader = useCallback(
    (signal: AbortSignal) =>
      listPublicDoctorSlots(doctor.id, { limit: DOCTOR_SLOT_LIMITS.maxLimit }, signal),
    [doctor.id],
  );
  const slotsResource = useAsyncResource(slotsLoader, { resetKey: doctor.id });

  const days = useMemo(
    () =>
      slotsResource.data
        ? groupAvailableSlotsByDay(slotsResource.data.slots, doctor.id)
        : [],
    [doctor.id, slotsResource.data],
  );
  const totalAvailable = slotsResource.data?.meta.total ?? 0;

  const scheduleSummary =
    slotsResource.status === "success"
      ? summarizeAvailability(days, totalAvailable)
      : "No upcoming availability";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-1">
        <DoctorProfileHeader doctor={doctor} />
        <DoctorInformation doctor={doctor} />
      </div>

      <aside
        aria-labelledby="booking-card-heading"
        className="min-w-0 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 lg:row-span-2"
      >
        <BookingCard
          doctorId={doctor.id}
          doctorName={doctor.name.trim() || "Doctor"}
          specialization={doctor.specialization}
          consultationFee={doctor.consultationFee}
          isDoctorAvailable={doctor.isAvailable}
          availabilityStatus={slotsResource.status}
          scheduleSummary={scheduleSummary}
        />
      </aside>

      <div className="min-w-0 lg:col-start-1 lg:row-start-2">
        <DoctorAvailability
          status={slotsResource.status}
          days={days}
          totalAvailable={totalAvailable}
          clinics={doctor.clinics}
          errorMessage={slotsResource.errorMessage}
          onRetry={slotsResource.reload}
        />
      </div>
    </div>
  );
}
