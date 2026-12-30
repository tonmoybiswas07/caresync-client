import { BriefcaseMedical, GraduationCap, MapPin } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ConsultationFee } from "@/components/healthcare/consultation-fee";
import { DoctorAvatar } from "@/components/healthcare/doctor-avatar";
import { DoctorRating } from "@/components/healthcare/doctor-rating";
import { SpecializationBadge } from "@/components/healthcare/specialization-badge";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card } from "@/components/ui/card";
import { TYPOGRAPHY } from "@/constants/typography";
import { cn } from "@/lib/utils";

export interface DoctorCardClinic {
  name: string;
  city?: string | null;
}

/**
 * Presentational doctor data for `DoctorCard`.
 * `PublicDoctorSummary` from the API is assignable to this type.
 */
export interface DoctorCardDoctor {
  id?: string;
  name: string;
  profileImage?: string | null;
  professionalTitle?: string | null;
  specialization?: string | null;
  qualifications?: readonly string[] | null;
  experienceYears?: number | null;
  consultationFee?: number | null;
  bio?: string | null;
  clinics?: readonly DoctorCardClinic[] | null;
  averageRating?: number | null;
  totalReviews?: number | null;
  isAvailable?: boolean | null;
}

export interface DoctorCardProps {
  doctor: DoctorCardDoctor;
  /** Link to the doctor's public profile. The card is unlinked when omitted. */
  href?: string;
  /** Optional actions rendered in the footer (e.g. a "View profile" link). */
  actions?: ReactNode;
  /** ISO 4217 currency code for the fee. Defaults to BDT. */
  currency?: string;
  className?: string;
}

/**
 * Presentational doctor summary card. It never fetches data and renders
 * gracefully when optional fields (fee, rating, clinics, title) are missing.
 */
export function DoctorCard({
  doctor,
  href,
  actions,
  currency,
  className,
}: DoctorCardProps) {
  const name = doctor.name.trim() || "Doctor";
  const title = doctor.professionalTitle?.trim();
  const bio = doctor.bio?.trim();
  const primaryClinic = doctor.clinics?.[0];
  const experienceYears =
    typeof doctor.experienceYears === "number" && Number.isFinite(doctor.experienceYears)
      ? Math.max(0, Math.round(doctor.experienceYears))
      : null;
  const qualifications = (doctor.qualifications ?? [])
    .map((qualification) => qualification.trim())
    .filter((qualification) => qualification.length > 0);

  return (
    <Card
      className={cn(
        "h-full gap-0 overflow-hidden py-0 transition-shadow hover:shadow-card-hover",
        className,
      )}
    >
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-start gap-3.5">
          <DoctorAvatar
            name={name}
            src={doctor.profileImage}
            size="lg"
            available={typeof doctor.isAvailable === "boolean" ? doctor.isAvailable : undefined}
          />
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className={cn(TYPOGRAPHY.cardTitle, "text-lg leading-snug")}>
              {href ? (
                <Link
                  href={href}
                  className="rounded-sm underline-offset-4 hover:text-primary-strong hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  {name}
                </Link>
              ) : (
                name
              )}
            </h3>
            {title ? <p className="text-sm text-muted-foreground">{title}</p> : null}
            <div className="flex flex-wrap items-center gap-2 pt-1.5">
              <SpecializationBadge specialization={doctor.specialization} />
              {typeof doctor.isAvailable === "boolean" ? (
                <StatusBadge tone={doctor.isAvailable ? "success" : "neutral"} dot>
                  {doctor.isAvailable ? "Available" : "Unavailable"}
                </StatusBadge>
              ) : null}
            </div>
          </div>
        </div>

        {qualifications.length > 0 ? (
          <p className="flex items-start gap-1.5 text-sm leading-relaxed text-muted-foreground">
            <GraduationCap
              className="mt-0.5 size-4 shrink-0 text-primary-strong"
              aria-hidden="true"
            />
            <span className="line-clamp-2">{qualifications.join(", ")}</span>
          </p>
        ) : null}

        {bio ? (
          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{bio}</p>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
          {experienceYears !== null ? (
            <span className="inline-flex items-center gap-1.5">
              <BriefcaseMedical className="size-4 shrink-0 text-primary-strong" aria-hidden="true" />
              {experienceYears} {experienceYears === 1 ? "year" : "years"} experience
            </span>
          ) : null}

          <DoctorRating rating={doctor.averageRating} totalReviews={doctor.totalReviews} />

          {primaryClinic?.name ? (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <MapPin className="size-4 shrink-0 text-primary-strong" aria-hidden="true" />
              <span className="truncate">
                {primaryClinic.name}
                {primaryClinic.city ? `, ${primaryClinic.city}` : ""}
              </span>
            </span>
          ) : null}
        </div>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/30 px-5 py-4">
        <ConsultationFee amount={doctor.consultationFee} currency={currency} showLabel />
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </Card>
  );
}
