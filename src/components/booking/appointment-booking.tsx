"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CircleAlert, RotateCw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { DoctorNotFound } from "@/components/doctors/doctor-not-found";
import { ErrorState } from "@/components/feedback/error-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { TYPOGRAPHY } from "@/constants/typography";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { ApiError } from "@/lib/api/errors";
import {
  EMPTY_PATIENT_INFORMATION,
  buildAvailableDates,
  buildBookAppointmentPayload,
  buildBookingPatient,
  classifyBookingError,
  patientInformationSchema,
  selectSlotsForDate,
  type BookingErrorInfo,
  type BookingErrorKind,
  type PatientInformationFormValues,
} from "@/lib/booking";
import { isValidDoctorId } from "@/lib/doctor-details";
import { buildDoctorProfileHref } from "@/lib/doctor-search";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { bookAppointment } from "@/services/appointment.service";
import {
  fetchAllPublicDoctorSlots,
  getPublicDoctorById,
  type AllPublicDoctorSlotsResult,
} from "@/services/doctor.service";
import type { AppointmentRecord } from "@/types/appointment";
import type { PublicDoctorSummary } from "@/types/doctor";
import type { PublicDoctorSlot } from "@/types/slot";
import { AppointmentDatePicker } from "./appointment-date-picker";
import { BookingConfirmation } from "./booking-confirmation";
import { BookingSkeleton } from "./booking-skeleton";
import { BookingSummary } from "./booking-summary";
import { DoctorBookingSummary } from "./doctor-booking-summary";
import { PatientInformationForm } from "./patient-information-form";
import { TimeSlotSelector } from "./time-slot-selector";

const BOOKING_FORM_ID = "booking-form";

/** Result of loading the public doctor, with invalid/not-found split from failures. */
type DoctorLoadResult =
  | { kind: "found"; doctor: PublicDoctorSummary }
  | { kind: "invalid" }
  | { kind: "not-found" };

/** No date selected: nothing to fetch, so the slot resource settles empty. */
const EMPTY_SLOTS: AllPublicDoctorSlotsResult = { slots: [], total: 0, complete: true };

/**
 * Loads the public doctor. A 400/404 is an expected page state and becomes
 * data; network, timeout, cancellation and server failures are rethrown so
 * `useAsyncResource` turns them into a friendly retryable error.
 */
async function loadBookingDoctor(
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

function resolveClinicName(
  doctor: PublicDoctorSummary,
  clinicId: string | null | undefined,
): string | null {
  if (!clinicId) {
    return null;
  }
  return doctor.clinics.find((clinic) => clinic.id === clinicId)?.name ?? null;
}

function alertVariantForBookingError(kind: BookingErrorKind): "warning" | "destructive" {
  switch (kind) {
    case "slot-conflict":
    case "session-expired":
    case "forbidden":
    case "unavailable":
    case "rate-limited":
      return "warning";
    default:
      return "destructive";
  }
}

export interface AppointmentBookingProps {
  /** Raw dynamic route segment from `/patient/book-appointment/[doctorId]`. */
  doctorId: string;
}

/**
 * Patient appointment booking flow (`/patient/book-appointment/[doctorId]`).
 *
 * Mounted only inside the patient workspace (`RoleGuard(["patient"])`).
 * Malformed doctor ids never reach the API. The doctor is loaded from
 * `GET /api/v1/doctors/:id`; only after that succeeds do availability and
 * slots load from the public slot endpoint. A booking is considered complete
 * only when `POST /api/v1/appointments` returns a real created appointment.
 */
export function AppointmentBooking({ doctorId }: AppointmentBookingProps) {
  if (!isValidDoctorId(doctorId)) {
    return <DoctorNotFound reason="invalid" />;
  }

  return <ValidDoctorBooking doctorId={doctorId.toLowerCase()} />;
}

function ValidDoctorBooking({ doctorId }: { doctorId: string }) {
  const doctorLoader = useCallback(
    (signal: AbortSignal) => loadBookingDoctor(doctorId, signal),
    [doctorId],
  );
  const doctorResource = useAsyncResource(doctorLoader, { resetKey: doctorId });

  if (doctorResource.status === "loading") {
    return <BookingSkeleton />;
  }

  if (doctorResource.status === "error") {
    return (
      <BookingLoadError message={doctorResource.errorMessage} onRetry={doctorResource.reload} />
    );
  }

  const result = doctorResource.data;
  if (!result || result.kind === "invalid") {
    return <DoctorNotFound reason="invalid" />;
  }
  if (result.kind === "not-found") {
    return <DoctorNotFound reason="not-found" />;
  }

  return <BookingWorkspace key={result.doctor.id} doctor={result.doctor} />;
}

function BookingLoadError({
  message,
  onRetry,
}: {
  message: string | null;
  onRetry: () => void;
}) {
  return (
    <section
      aria-labelledby="booking-load-error-heading"
      className="mx-auto w-full max-w-xl rounded-2xl border border-border bg-card px-4 py-8 shadow-card sm:px-8"
    >
      <h1 id="booking-load-error-heading" className="sr-only">
        Appointment booking unavailable
      </h1>
      <ErrorState
        title="We couldn't load this doctor's booking page"
        description={
          message ?? "Something went wrong while loading this page. Please try again."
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

/**
 * The loaded booking form (doctor confirmed). Owns slot selection, form state
 * and the single booking request. The chosen slot is always derived from the
 * latest date-specific slots response, so a slot that disappeared after a
 * refresh can never be submitted.
 */
function BookingWorkspace({ doctor }: { doctor: PublicDoctorSummary }) {
  const { user } = useAuth();
  const patient = useMemo(() => buildBookingPatient(user), [user]);
  const doctorId = doctor.id;
  const doctorName = doctor.name.trim() || "Doctor";

  /* ----------------------------- availability ----------------------------- */

  // All upcoming published slots for the doctor, swept across pages to derive
  // the selectable dates. The backend has no separate "available dates"
  // endpoint, so this is the only source of truth for the date picker.
  const availabilityLoader = useCallback(
    (signal: AbortSignal) => fetchAllPublicDoctorSlots(doctorId, {}, signal),
    [doctorId],
  );
  const availabilityResource = useAsyncResource(availabilityLoader, { resetKey: doctorId });
  const reloadAvailability = availabilityResource.reload;

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [slotsRefreshToken, setSlotsRefreshToken] = useState(0);
  const [bookingError, setBookingError] = useState<BookingErrorInfo | null>(null);
  const [bookedAppointment, setBookedAppointment] = useState<AppointmentRecord | null>(null);
  const submitLockRef = useRef(false);

  const availableDates = useMemo(
    () =>
      availabilityResource.status === "success" && availabilityResource.data
        ? buildAvailableDates(availabilityResource.data.slots, doctorId)
        : [],
    [availabilityResource.data, availabilityResource.status, doctorId],
  );

  /* ------------------------- slots for chosen date ------------------------ */

  const slotsLoader = useCallback(
    (signal: AbortSignal): Promise<AllPublicDoctorSlotsResult> => {
      if (!selectedDate) {
        return Promise.resolve(EMPTY_SLOTS);
      }
      return fetchAllPublicDoctorSlots(doctorId, { date: selectedDate }, signal);
    },
    [doctorId, selectedDate],
  );
  const slotsResource = useAsyncResource(slotsLoader, {
    resetKey: `${doctorId}:${selectedDate ?? "none"}:${slotsRefreshToken}`,
  });
  const reloadDateSlots = slotsResource.reload;

  const dateSlots = useMemo(() => {
    if (!selectedDate || slotsResource.status !== "success" || !slotsResource.data) {
      return [];
    }
    return selectSlotsForDate(slotsResource.data.slots, doctorId, selectedDate);
  }, [doctorId, selectedDate, slotsResource.data, slotsResource.status]);

  // Derived, never trusted from stale state: only a slot present in the latest
  // backend response for the selected date with status "available" can submit.
  const selectedSlot = useMemo(() => {
    if (!selectedSlotId) {
      return null;
    }
    return (
      dateSlots.find((slot) => slot.id === selectedSlotId && slot.status === "available") ?? null
    );
  }, [dateSlots, selectedSlotId]);

  const selectedClinicName = useMemo(
    () => resolveClinicName(doctor, selectedSlot?.clinicId),
    [doctor, selectedSlot],
  );

  /* ------------------------------ visit form ------------------------------ */

  const {
    control,
    handleSubmit,
    setError,
    clearErrors,
    reset,
    formState: { isSubmitting },
  } = useForm<PatientInformationFormValues>({
    resolver: zodResolver(patientInformationSchema),
    defaultValues: { ...EMPTY_PATIENT_INFORMATION },
    mode: "onTouched",
  });

  // Next.js keeps previously visited route segments mounted but hidden, and
  // unmounts their effects while hidden. Reset every piece of per-visit state
  // in that cleanup so returning to this page (for example confirming a
  // booking, visiting the doctor profile, then booking again) always starts a
  // brand-new booking instead of reusing the previous selection, confirmation,
  // or typed medical notes.
  useEffect(() => {
    return () => {
      reset(EMPTY_PATIENT_INFORMATION);
      setBookedAppointment(null);
      setSelectedDate(null);
      setSelectedSlotId(null);
      setBookingError(null);
      submitLockRef.current = false;
    };
  }, [reset]);

  const watchedValues = useWatch({ control });
  const isFormValid = patientInformationSchema.safeParse({
    reasonForVisit: watchedValues.reasonForVisit ?? "",
    symptoms: watchedValues.symptoms ?? "",
  }).success;

  const canConfirm = selectedSlot !== null && isFormValid && !isSubmitting;

  let confirmDisabledReason: string | null = null;
  if (!selectedDate) {
    confirmDisabledReason = "Choose an available date to continue.";
  } else if (!selectedSlot) {
    if (slotsResource.status === "loading") {
      confirmDisabledReason = "Loading available times for the selected date…";
    } else if (slotsResource.status === "error") {
      confirmDisabledReason = "Time slots couldn't be loaded. Use Try again to reload them.";
    } else if (dateSlots.length === 0) {
      confirmDisabledReason = "No times are available on the selected date. Choose another date.";
    } else {
      confirmDisabledReason = "Choose an available time slot to continue.";
    }
  } else if (!isFormValid) {
    confirmDisabledReason = "Review the highlighted fields to continue.";
  }

  /* -------------------------------- actions ------------------------------- */

  const handleSelectDate = (date: string) => {
    if (date === selectedDate) {
      return;
    }
    setSelectedDate(date);
    setSelectedSlotId(null);
    setBookingError(null);
  };

  const handleSelectSlot = (slot: PublicDoctorSlot) => {
    if (slot.status !== "available") {
      return;
    }
    setSelectedSlotId(slot.id);
    setBookingError(null);
  };

  const handleRetrySlots = () => {
    reloadDateSlots();
  };

  const submitBooking = async (values: PatientInformationFormValues) => {
    // Hard guard against duplicate submission even if the button is triggered
    // twice before React re-renders the loading state.
    if (submitLockRef.current) {
      return;
    }

    const slot = selectedSlot;
    if (!selectedDate || !slot) {
      setBookingError({
        kind: "validation",
        title: "Choose an available time",
        message: "Select a date and an available time slot before confirming your appointment.",
        fieldErrors: {},
        refreshAvailability: false,
      });
      return;
    }

    submitLockRef.current = true;
    setBookingError(null);
    clearErrors();

    try {
      // Only `slotId` + optional reasonForVisit/symptoms are sent. Identity,
      // doctor, date/time and fee are derived by the backend from the token and
      // the slot; nothing client-trusted is included.
      const payload = buildBookAppointmentPayload(slot.id, values);
      const appointment = await bookAppointment(payload);
      // Confirmation renders only with the real appointment returned by the API.
      setBookedAppointment(appointment);
    } catch (error) {
      const info = classifyBookingError(error);
      setBookingError(info);

      for (const [field, message] of Object.entries(info.fieldErrors)) {
        if (!message) {
          continue;
        }
        if (field === "reasonForVisit" || field === "symptoms") {
          setError(field, { type: "server", message });
        }
      }

      if (info.refreshAvailability) {
        // 409 / slot conflicts: drop the unusable selection, refresh the
        // doctor's availability and the selected day, and ask for another slot.
        setSelectedDate(null);
        setSelectedSlotId(null);
        setSlotsRefreshToken((token) => token + 1);
        reloadAvailability();
      }
    } finally {
      submitLockRef.current = false;
    }
  };

  // `handleSubmit(submitBooking)` is invoked inside the event handler rather
  // than during render so reading the submission lock ref stays an event-time
  // operation.
  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    void handleSubmit(submitBooking)(event);
  };

  /* ------------------------------- rendering ------------------------------ */

  if (bookedAppointment) {
    return <BookingConfirmation appointment={bookedAppointment} doctor={doctor} />;
  }

  const alertVariant = bookingError ? alertVariantForBookingError(bookingError.kind) : null;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <p className={TYPOGRAPHY.eyebrow}>Appointment booking</p>
          <h1 id="booking-page-heading" className={TYPOGRAPHY.pageTitle}>
            Book an appointment
          </h1>
          <p className={TYPOGRAPHY.pageDescription}>
            Choose a published date and time with {doctorName}, add a few details, and confirm
            your booking.
          </p>
        </div>
        <Link
          href={buildDoctorProfileHref(doctor.id)}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "shrink-0 self-start sm:self-auto",
          )}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          View doctor profile
        </Link>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          <DoctorBookingSummary doctor={doctor} />

          <AppointmentDatePicker
            dates={availableDates}
            selectedDate={selectedDate}
            onSelectDate={handleSelectDate}
            status={availabilityResource.status}
            errorMessage={availabilityResource.errorMessage}
            onRetry={reloadAvailability}
          />

          <TimeSlotSelector
            selectedDate={selectedDate}
            status={slotsResource.status}
            slots={dateSlots}
            selectedSlotId={selectedSlot?.id ?? null}
            onSelectSlot={handleSelectSlot}
            onRetry={handleRetrySlots}
            errorMessage={slotsResource.errorMessage}
            clinics={doctor.clinics}
            complete={slotsResource.data?.complete ?? true}
          />

          {bookingError && alertVariant ? (
            <Alert variant={alertVariant}>
              {alertVariant === "warning" ? (
                <TriangleAlert aria-hidden="true" />
              ) : (
                <CircleAlert aria-hidden="true" />
              )}
              <AlertTitle>{bookingError.title}</AlertTitle>
              <AlertDescription>{bookingError.message}</AlertDescription>
            </Alert>
          ) : null}

          <PatientInformationForm
            id={BOOKING_FORM_ID}
            control={control}
            onSubmit={handleFormSubmit}
            patient={patient}
            disabled={isSubmitting}
          />
        </div>

        <aside
          aria-label="Booking summary"
          className="min-w-0 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1"
        >
          <BookingSummary
            doctor={doctor}
            selectedDate={selectedDate}
            selectedSlot={selectedSlot}
            clinicName={selectedClinicName}
            patient={patient}
            formId={BOOKING_FORM_ID}
            canConfirm={canConfirm}
            isSubmitting={isSubmitting}
            disabledReason={confirmDisabledReason}
          />
        </aside>
      </div>
    </div>
  );
}
