import { ConsultationFee } from "@/components/healthcare/consultation-fee";
import { DoctorAvatar } from "@/components/healthcare/doctor-avatar";
import { SpecializationBadge } from "@/components/healthcare/specialization-badge";
import { StatusBadge } from "@/components/shared/status-badge";
import { TYPOGRAPHY } from "@/constants/typography";
import { cn } from "@/lib/utils";
import type { PublicDoctorSummary } from "@/types/doctor";

export interface DoctorBookingSummaryProps {
  /** Public doctor profile loaded from `GET /api/v1/doctors/:id`. */
  doctor: PublicDoctorSummary;
  className?: string;
}

/**
 * Compact doctor card shown at the top of the booking flow.
 *
 * Displays only verified fields from `PublicDoctorSummary`: profile image,
 * name, professional title, specialty, qualification and the doctor's listed
 * consultation fee. Missing qualifications render an explicit fallback.
 */
export function DoctorBookingSummary({ doctor, className }: DoctorBookingSummaryProps) {
  const name = doctor.name.trim() || "Doctor";
  const title = doctor.professionalTitle.trim();
  const specialty = doctor.specialization.trim();
  const qualifications = doctor.qualifications
    .map((qualification) => qualification.trim())
    .filter((qualification) => qualification.length > 0);

  return (
    <section
      aria-labelledby="booking-doctor-heading"
      className={cn(
        "rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6",
        className,
      )}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
        <DoctorAvatar
          name={name}
          src={doctor.profileImage}
          size="lg"
          available={doctor.isAvailable}
        />

        <div className="min-w-0 flex-1 space-y-2">
          <p className={TYPOGRAPHY.eyebrow}>Booking with</p>
          <div className="space-y-1">
            <h2 id="booking-doctor-heading" className={TYPOGRAPHY.sectionTitle}>
              {name}
            </h2>
            {title ? (
              <p className="text-sm leading-6 font-medium text-primary-strong">{title}</p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {specialty ? <SpecializationBadge specialization={specialty} /> : null}
            <StatusBadge tone={doctor.isAvailable ? "success" : "neutral"} dot>
              {doctor.isAvailable ? "Available" : "Currently unavailable"}
            </StatusBadge>
          </div>
        </div>
      </div>

      <dl className="mt-5 grid gap-x-6 gap-y-4 border-t border-border pt-5 sm:grid-cols-2">
        <div className="min-w-0 space-y-1">
          <dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Qualification
          </dt>
          <dd className="text-sm leading-6 font-medium text-foreground">
            {qualifications.length > 0 ? (
              qualifications.join(", ")
            ) : (
              <span className="font-normal text-muted-foreground">Not listed</span>
            )}
          </dd>
        </div>

        <div className="min-w-0 space-y-1">
          <dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Consultation fee
          </dt>
          <dd>
            <ConsultationFee amount={doctor.consultationFee} size="md" />
          </dd>
        </div>
      </dl>
    </section>
  );
}
