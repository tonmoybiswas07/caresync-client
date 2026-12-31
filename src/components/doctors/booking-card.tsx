"use client";

import {
  CalendarCheck,
  CalendarClock,
  CircleAlert,
  LoaderCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { ConsultationFee } from "@/components/healthcare/consultation-fee";
import { SpecializationBadge } from "@/components/healthcare/specialization-badge";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { ROLE_META, isUserRole } from "@/constants/roles";
import { ROUTES } from "@/constants/routes";
import { TYPOGRAPHY } from "@/constants/typography";
import type { AsyncResourceStatus } from "@/hooks/use-async-resource";
import { buildDoctorLoginHref } from "@/lib/auth/redirect";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";

export interface BookingCardProps {
  doctorId: string;
  doctorName: string;
  specialization: string;
  consultationFee: number;
  isDoctorAvailable: boolean;
  availabilityStatus: AsyncResourceStatus;
  /** Short schedule summary derived from the public slots response. */
  scheduleSummary: string;
  className?: string;
}

type BookingNoticeTone = "info" | "warning";

interface BookingNotice {
  /** Session identity the notice belongs to; stale notices are hidden. */
  sessionKey: string;
  tone: BookingNoticeTone;
  title: string;
  message: string;
  actionHref?: string;
  actionLabel?: string;
}

const noticeToneClasses: Record<BookingNoticeTone, string> = {
  info: "border-secondary/25 bg-secondary-subtle text-secondary-subtle-foreground",
  warning: "border-warning/30 bg-warning-subtle text-warning-subtle-foreground",
};

/**
 * Booking sidebar card for the public doctor profile page.
 *
 * The button never creates an appointment, reserves a slot, or links to a
 * booking route that does not exist yet:
 * - Guests are sent to `/login?next=%2Fdoctors%2F<id>` (validated safe return
 *   path) so signing in as a patient brings them back to this profile.
 * - Signed-in patients and non-patient roles get an honest inline notice
 *   explaining that online booking is not enabled (or requires a patient
 *   account) and that no appointment has been created.
 * - While an in-memory session is being restored the button is disabled so a
 *   signed-in patient is never misclassified as a guest.
 */
export function BookingCard({
  doctorId,
  doctorName,
  specialization,
  consultationFee,
  isDoctorAvailable,
  availabilityStatus,
  scheduleSummary,
  className,
}: BookingCardProps) {
  const router = useRouter();
  const { status, user } = useAuth();
  const [notice, setNotice] = useState<BookingNotice | null>(null);
  const hintId = useId();

  const isCheckingSession = status === "loading";
  const sessionKey = `${status}:${user?.id ?? ""}:${user?.role ?? ""}`;
  const visibleNotice = notice !== null && notice.sessionKey === sessionKey ? notice : null;

  const handleBookAppointment = () => {
    if (isCheckingSession) {
      return;
    }

    if (status !== "authenticated" || !user) {
      router.push(buildDoctorLoginHref(`${ROUTES.doctors}/${doctorId}`));
      return;
    }

    if (user.role === "patient") {
      setNotice({
        sessionKey,
        tone: "info",
        title: "Online booking isn't available yet",
        message:
          "Your patient account is ready, but online appointment booking hasn't been enabled on CareSync yet. No appointment has been created or reserved.",
        actionHref: ROUTES.patient.home,
        actionLabel: "Go to patient dashboard",
      });
      return;
    }

    const roleMeta = isUserRole(user.role) ? ROLE_META[user.role] : null;
    const roleLabel = roleMeta ? roleMeta.label : "a non-patient account";

    setNotice({
      sessionKey,
      tone: "warning",
      title: "Patient account required",
      message: `You're signed in as ${roleLabel}. Only patient accounts can book appointments, so no appointment has been created.`,
      actionHref: roleMeta?.homePath,
      actionLabel: roleMeta ? `Go to ${roleMeta.portalName.toLowerCase()}` : undefined,
    });
  };

  const availabilityMessage =
    availabilityStatus === "loading"
      ? "Checking published availability…"
      : availabilityStatus === "error"
        ? "Availability couldn't be loaded. Use Try again in the Availability section."
        : scheduleSummary;

  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className={TYPOGRAPHY.eyebrow}>Consultation</p>
          <h2 id="booking-card-heading" className={TYPOGRAPHY.sectionTitle}>
            Book an appointment
          </h2>
        </div>
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary-strong"
          aria-hidden="true"
        >
          <CalendarCheck className="size-5" />
        </span>
      </div>

      <div className="mt-4 rounded-xl border border-border bg-muted/30 p-4">
        <p className="font-heading text-base font-semibold tracking-tight text-foreground">
          {doctorName}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <SpecializationBadge specialization={specialization} />
          <StatusBadge tone={isDoctorAvailable ? "success" : "neutral"} dot>
            {isDoctorAvailable ? "Available" : "Currently unavailable"}
          </StatusBadge>
        </div>
        <div className="mt-4 border-t border-border pt-3">
          <ConsultationFee amount={consultationFee} size="lg" showLabel />
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          <CalendarClock className="size-4 shrink-0 text-primary-strong" aria-hidden="true" />
          Availability
        </p>
        <p className="text-sm leading-6 text-muted-foreground">{availabilityMessage}</p>
        <p className={TYPOGRAPHY.caption}>
          Only published, available slots are shown. No booking is confirmed on this page.
        </p>
      </div>

      <div className="mt-5 space-y-3">
        <Button
          type="button"
          size="lg"
          className="w-full"
          onClick={handleBookAppointment}
          disabled={isCheckingSession}
          aria-label={`Book appointment with ${doctorName}`}
          aria-describedby={hintId}
        >
          {isCheckingSession ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <CalendarCheck className="size-4" aria-hidden="true" />
          )}
          {isCheckingSession ? "Checking your session…" : "Book Appointment"}
        </Button>
        <p id={hintId} className={cn(TYPOGRAPHY.caption, "text-center")}>
          Appointment booking requires a patient account.
        </p>
      </div>

      {/*
        Persistent live region so assistive technology announces the notice as
        soon as it appears after the booking button is pressed.
      */}
      <div role="status" aria-live="polite" aria-atomic="true">
        {visibleNotice ? (
          <div
            className={cn(
              "mt-4 flex gap-2.5 rounded-lg border px-3.5 py-3 text-sm",
              noticeToneClasses[visibleNotice.tone],
            )}
          >
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <div className="min-w-0 space-y-1">
              <p className="font-heading text-sm font-semibold">{visibleNotice.title}</p>
              <p className="leading-relaxed">{visibleNotice.message}</p>
              {visibleNotice.actionHref && visibleNotice.actionLabel ? (
                <Link
                  href={visibleNotice.actionHref}
                  className="inline-flex rounded-sm font-medium underline underline-offset-4 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                >
                  {visibleNotice.actionLabel}
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
