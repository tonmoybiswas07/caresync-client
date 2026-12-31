import { ConsultationFee } from "@/components/healthcare/consultation-fee";
import { DoctorAvatar } from "@/components/healthcare/doctor-avatar";
import { DoctorRating } from "@/components/healthcare/doctor-rating";
import { SpecializationBadge } from "@/components/healthcare/specialization-badge";
import { StatusBadge } from "@/components/shared/status-badge";
import { TYPOGRAPHY } from "@/constants/typography";
import { cn } from "@/lib/utils";
import type { PublicDoctorSummary } from "@/types/doctor";

export interface DoctorProfileHeaderProps {
  doctor: PublicDoctorSummary;
  className?: string;
}

/** "14 years" / "1 year" from the backend `experienceYears` value. */
export function formatExperience(experienceYears: number | null | undefined): string | null {
  if (
    typeof experienceYears !== "number" ||
    !Number.isFinite(experienceYears) ||
    experienceYears < 0
  ) {
    return null;
  }
  const years = Math.round(experienceYears);
  return `${years} ${years === 1 ? "year" : "years"}`;
}

/**
 * Public doctor profile header card: avatar, name, professional title,
 * specialization, availability flag, real rating and key facts (qualification,
 * experience, consultation fee) plus the professional bio. Every value comes
 * from `GET /api/v1/doctors/:id`; nothing is invented when data is missing.
 */
export function DoctorProfileHeader({ doctor, className }: DoctorProfileHeaderProps) {
  const name = doctor.name.trim() || "Doctor";
  const title = doctor.professionalTitle.trim();
  const bio = doctor.bio.trim();
  const qualifications = doctor.qualifications
    .map((qualification) => qualification.trim())
    .filter((qualification) => qualification.length > 0);
  const experienceLabel = formatExperience(doctor.experienceYears);

  return (
    <section
      aria-labelledby="doctor-profile-heading"
      className={cn(
        "rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6 lg:p-7",
        className,
      )}
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
        <DoctorAvatar
          name={name}
          src={doctor.profileImage}
          size="xl"
          available={doctor.isAvailable}
          className="sm:mt-0.5"
        />

        <div className="min-w-0 flex-1 space-y-3">
          <div className="space-y-1.5">
            <h1 id="doctor-profile-heading" className={TYPOGRAPHY.pageTitle}>
              {name}
            </h1>
            {title ? (
              <p className="text-base leading-6 font-medium text-primary-strong">{title}</p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SpecializationBadge specialization={doctor.specialization} />
            <StatusBadge tone={doctor.isAvailable ? "success" : "neutral"} dot>
              {doctor.isAvailable ? "Available" : "Currently unavailable"}
            </StatusBadge>
          </div>

          <DoctorRating rating={doctor.averageRating} totalReviews={doctor.totalReviews} size="md" />
        </div>
      </div>

      <dl className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-3 sm:gap-5">
        <div className="min-w-0 space-y-1">
          <dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Qualification
          </dt>
          <dd className="text-sm leading-6 font-medium text-foreground">
            {qualifications.length > 0 ? qualifications.join(", ") : "Not listed"}
          </dd>
        </div>

        <div className="min-w-0 space-y-1">
          <dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Experience
          </dt>
          <dd className="text-sm leading-6 font-medium text-foreground">
            {experienceLabel ?? "Not listed"}
          </dd>
        </div>

        <div className="min-w-0 space-y-1">
          <dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Consultation fee
          </dt>
          <dd className="text-sm leading-6 font-medium text-foreground">
            <ConsultationFee amount={doctor.consultationFee} />
          </dd>
        </div>
      </dl>

      <div className="mt-6 space-y-2 border-t border-border pt-5">
        <h2 className={TYPOGRAPHY.cardTitle}>Professional bio</h2>
        {bio ? (
          <p className={cn(TYPOGRAPHY.body, "whitespace-pre-line text-muted-foreground")}>{bio}</p>
        ) : (
          <p className={TYPOGRAPHY.supporting}>
            No professional bio has been provided yet.
          </p>
        )}
      </div>
    </section>
  );
}
