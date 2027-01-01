import {
  CalendarDays,
  Clock,
  FileText,
  MapPin,
  Stethoscope,
  Video,
} from "lucide-react";
import { AppointmentStatusBadge, PaymentStatusBadge } from "@/components/healthcare/appointment-status-badge";
import { ConsultationFee } from "@/components/healthcare/consultation-fee";
import { DoctorAvatar } from "@/components/healthcare/doctor-avatar";
import { SpecializationBadge } from "@/components/healthcare/specialization-badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CONSULTATION_MODE_LABELS } from "@/constants/appointment";
import { formatDate, formatTimeRange } from "@/lib/format";
import type { PatientAppointmentView } from "@/lib/patient-dashboard";

export interface AppointmentDetailsDialogProps {
  /** Appointment to show; `null` keeps the dialog closed. */
  view: PatientAppointmentView | null;
  onOpenChange: (open: boolean) => void;
}

/**
 * Read-only details dialog shared by the Upcoming and Recent appointment
 * sections. Viewing details does not require a separate route (none exists
 * yet) and never calls a mutation endpoint.
 */
export function AppointmentDetailsDialog({
  view,
  onOpenChange,
}: AppointmentDetailsDialogProps) {
  const appointment = view?.appointment ?? null;
  const doctor = view?.doctor ?? null;
  const doctorLabel = doctor?.name ?? "Doctor details unavailable";

  return (
    <Dialog open={view !== null} onOpenChange={onOpenChange}>
      {view && appointment ? (
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Appointment details</DialogTitle>
            <DialogDescription className="font-mono text-xs break-all">
              Reference #{appointment.id}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-4">
              <DoctorAvatar name={doctor?.name ?? "Doctor"} src={doctor?.profileImage} size="md" />
              <div className="min-w-0 space-y-1.5">
                <p className="font-heading text-base font-semibold tracking-tight text-foreground">
                  {doctorLabel}
                </p>
                {doctor ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <SpecializationBadge specialization={doctor.specialization} />
                    {doctor.professionalTitle ? (
                      <span className="text-xs text-muted-foreground">
                        {doctor.professionalTitle}
                      </span>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-sm leading-5 text-muted-foreground">
                    Public doctor information isn&apos;t available for this appointment right
                    now.
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <AppointmentStatusBadge status={appointment.status} />
              <PaymentStatusBadge status={appointment.paymentStatus} />
            </div>

            <dl className="grid gap-x-4 gap-y-3.5 rounded-xl border border-border p-4 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <CalendarDays
                  className="mt-0.5 size-4 shrink-0 text-primary-strong"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Date</dt>
                  <dd className="font-medium text-foreground">
                    {formatDate(appointment.appointmentDate) ?? "Date to be confirmed"}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock
                  className="mt-0.5 size-4 shrink-0 text-primary-strong"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Time</dt>
                  <dd className="font-medium text-foreground">
                    {formatTimeRange(appointment.startTime, appointment.endTime) ??
                      "Time to be confirmed"}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Video
                  className="mt-0.5 size-4 shrink-0 text-primary-strong"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Consultation</dt>
                  <dd className="font-medium text-foreground">
                    {CONSULTATION_MODE_LABELS[appointment.consultationMode] ??
                      appointment.consultationMode}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Stethoscope
                  className="mt-0.5 size-4 shrink-0 text-primary-strong"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Consultation fee</dt>
                  <dd>
                    <ConsultationFee amount={appointment.consultationFee} size="sm" />
                  </dd>
                </div>
              </div>

              {view.clinicName ? (
                <div className="flex items-start gap-2.5 sm:col-span-2">
                  <MapPin
                    className="mt-0.5 size-4 shrink-0 text-primary-strong"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">Clinic</dt>
                    <dd className="font-medium text-foreground">{view.clinicName}</dd>
                  </div>
                </div>
              ) : null}
            </dl>

            {appointment.reasonForVisit ? (
              <div className="flex items-start gap-2.5">
                <FileText
                  className="mt-0.5 size-4 shrink-0 text-primary-strong"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Reason for visit</p>
                  <p className="text-sm leading-6 break-words text-foreground">
                    {appointment.reasonForVisit}
                  </p>
                </div>
              </div>
            ) : null}

            {appointment.symptoms ? (
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Reported symptoms</p>
                <p className="text-sm leading-6 break-words text-foreground">
                  {appointment.symptoms}
                </p>
              </div>
            ) : null}

            {appointment.cancellationReason ? (
              <div className="rounded-lg border border-border bg-muted/40 p-3.5">
                <p className="text-xs text-muted-foreground">Cancellation reason</p>
                <p className="mt-0.5 text-sm leading-6 break-words text-foreground">
                  {appointment.cancellationReason}
                </p>
              </div>
            ) : null}
          </div>

          <DialogFooter showCloseButton />
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
