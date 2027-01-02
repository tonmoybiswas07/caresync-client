"use client";

import { ArrowLeft, CircleCheck, RotateCw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ErrorState } from "@/components/feedback/error-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { useAsyncResource } from "@/hooks/use-async-resource";
import {
  isValidAppointmentId,
  type CancellationErrorInfo,
} from "@/lib/patient-appointments";
import { cn } from "@/lib/utils";
import {
  createPublicDoctorResolver,
  loadAppointmentDetail,
} from "@/services/patient-appointments.service";
import { AppointmentDetailsSkeleton } from "./appointment-details-skeleton";
import { AppointmentDetailsView } from "./appointment-details-view";
import { AppointmentUnavailableState } from "./appointment-unavailable-state";
import { CancelAppointmentDialog } from "./cancel-appointment-dialog";

interface DetailNoticeState {
  variant: "success" | "warning";
  title: string;
  message: string;
}

export interface AppointmentDetailsProps {
  /** Raw dynamic route segment from `/patient/appointments/[id]`. */
  appointmentId: string;
}

/**
 * Patient appointment details page (`/patient/appointments/[id]`).
 *
 * Mounted only inside the patient workspace (`RoleGuard(["patient"])`). A
 * malformed id never reaches the API. A valid id is loaded from
 * `GET /api/v1/appointments/:id` (backend-enforced ownership) with the public
 * doctor profile resolved separately, so a missing doctor never hides the
 * appointment. Cancellation is available only through the confirmation dialog
 * on active statuses; success is shown only after the backend confirms.
 */
export function AppointmentDetails({ appointmentId }: AppointmentDetailsProps) {
  if (!isValidAppointmentId(appointmentId)) {
    return <AppointmentUnavailableState reason="invalid" />;
  }

  return <ValidAppointmentDetails key={appointmentId} appointmentId={appointmentId} />;
}

function DetailNotice({ notice }: { notice: DetailNoticeState }) {
  const isSuccess = notice.variant === "success";

  return (
    <Alert variant={notice.variant} role={isSuccess ? "status" : "alert"}>
      {isSuccess ? <CircleCheck aria-hidden="true" /> : <TriangleAlert aria-hidden="true" />}
      <AlertTitle>{notice.title}</AlertTitle>
      <AlertDescription>{notice.message}</AlertDescription>
    </Alert>
  );
}

function DetailsLoadError({ message, onRetry }: { message: string | null; onRetry: () => void }) {
  return (
    <section
      aria-labelledby="appointment-details-error-heading"
      className="mx-auto w-full max-w-xl rounded-2xl border border-border bg-card px-4 py-8 shadow-card sm:px-8"
    >
      <h1 id="appointment-details-error-heading" className="sr-only">
        Appointment details unavailable
      </h1>
      <ErrorState
        title="We couldn't load this appointment"
        description={
          message ?? "Something went wrong while loading this appointment. Please try again."
        }
        action={
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button type="button" size="lg" onClick={onRetry}>
              <RotateCw className="size-4" aria-hidden="true" />
              Try again
            </Button>
            <Link
              href={ROUTES.patient.appointments}
              className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to My Appointments
            </Link>
          </div>
        }
      />
    </section>
  );
}

function ValidAppointmentDetails({ appointmentId: rawAppointmentId }: { appointmentId: string }) {
  const appointmentId = rawAppointmentId.toLowerCase();
  const [resolver] = useState(createPublicDoctorResolver);
  const [notice, setNotice] = useState<DetailNoticeState | null>(null);
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);

  const loader = useCallback(
    (signal: AbortSignal) => loadAppointmentDetail(appointmentId, signal, resolver),
    [appointmentId, resolver],
  );
  const resource = useAsyncResource(loader, { resetKey: appointmentId });
  const { reload } = resource;

  // Next.js keeps previously visited route segments mounted but hidden, and
  // unmounts their effects while hidden. Clear per-visit notices and dialog
  // state in that cleanup so returning to this page always starts clean and
  // re-fetches the latest appointment status.
  useEffect(() => {
    return () => {
      setNotice(null);
      setIsCancelDialogOpen(false);
    };
  }, []);

  const handleCancelled = useCallback(() => {
    setIsCancelDialogOpen(false);
    setNotice({
      variant: "success",
      title: "Appointment cancelled",
      message:
        "CareSync confirmed your cancellation. Your slot has been released, and the appointment below shows its latest status.",
    });
    reload();
  }, [reload]);

  const handleCancelFailure = useCallback(
    (info: CancellationErrorInfo) => {
      setIsCancelDialogOpen(false);
      // 401 is handled by the shared API client (session cleared + redirect to
      // login); no local notice or refresh should compete with that redirect.
      if (info.kind === "session-expired") {
        return;
      }
      setNotice({
        variant: "warning",
        title: info.title,
        message: info.message,
      });
      if (info.refreshAppointment) {
        reload();
      }
    },
    [reload],
  );

  const result = resource.status === "success" ? resource.data : null;
  const loaded = result?.state === "loaded" ? result : null;

  let content: ReactNode;
  if (resource.status === "loading") {
    content = <AppointmentDetailsSkeleton />;
  } else if (resource.status === "error") {
    content = <DetailsLoadError message={resource.errorMessage} onRetry={reload} />;
  } else if (result?.state === "loaded") {
    content = (
      <AppointmentDetailsView
        appointment={result.appointment}
        doctor={result.doctor}
        clinicName={result.clinicName}
        onCancelRequest={() => setIsCancelDialogOpen(true)}
      />
    );
  } else if (result?.state === "forbidden") {
    content = <AppointmentUnavailableState reason="forbidden" />;
  } else if (result?.state === "not-found") {
    content = <AppointmentUnavailableState reason="not-found" />;
  } else {
    content = <AppointmentUnavailableState reason="invalid" />;
  }

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {notice ? <DetailNotice notice={notice} /> : null}
      {content}
      {loaded && isCancelDialogOpen ? (
        <CancelAppointmentDialog
          open
          onOpenChange={setIsCancelDialogOpen}
          appointment={loaded.appointment}
          doctorName={loaded.doctor?.name ?? null}
          onCancelled={handleCancelled}
          onCancelFailure={handleCancelFailure}
        />
      ) : null}
    </div>
  );
}
