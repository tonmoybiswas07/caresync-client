import { Languages, MapPin, Stethoscope } from "lucide-react";
import type { ReactNode } from "react";
import { ConsultationFee } from "@/components/healthcare/consultation-fee";
import { Badge } from "@/components/ui/badge";
import { TYPOGRAPHY } from "@/constants/typography";
import { cn } from "@/lib/utils";
import type { PublicDoctorSummary } from "@/types/doctor";
import { formatExperience } from "./doctor-profile-header";

export interface DoctorInformationProps {
  doctor: PublicDoctorSummary;
  className?: string;
}

function InformationRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[170px_minmax(0,1fr)] sm:gap-4">
      <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm leading-6 text-foreground">{children}</dd>
    </div>
  );
}

function SectionHeading({
  id,
  icon: Icon,
  title,
  caption,
}: {
  id: string;
  icon: typeof MapPin;
  title: string;
  caption: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span
        className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-primary-strong"
        aria-hidden="true"
      >
        <Icon className="size-4.5" />
      </span>
      <div className="min-w-0 space-y-0.5">
        <h2 id={id} className={TYPOGRAPHY.sectionTitle}>
          {title}
        </h2>
        <p className={TYPOGRAPHY.caption}>{caption}</p>
      </div>
    </div>
  );
}

/**
 * Presentational doctor information cards for the profile page.
 *
 * - "About <name>": medical background (languages and active clinic
 *   affiliations from `doctor.clinics`). The professional bio itself lives in
 *   `DoctorProfileHeader`, so it is not duplicated here.
 * - "Professional information": qualification, specialty, experience and
 *   consultation fee as a definition list.
 *
 * Missing optional data renders an explicit fallback instead of invented copy.
 */
export function DoctorInformation({ doctor, className }: DoctorInformationProps) {
  const name = doctor.name.trim() || "Doctor";
  const languages = doctor.languages
    .map((language) => language.trim())
    .filter((language) => language.length > 0);
  const qualifications = doctor.qualifications
    .map((qualification) => qualification.trim())
    .filter((qualification) => qualification.length > 0);
  const specialty = doctor.specialization.trim();
  const experienceLabel = formatExperience(doctor.experienceYears);

  return (
    <div className={cn("space-y-6", className)}>
      <section
        aria-labelledby="doctor-about-heading"
        className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6"
      >
        <SectionHeading
          id="doctor-about-heading"
          icon={Languages}
          title={`About ${name}`}
          caption="Languages and practice locations"
        />

        <div className="mt-5 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Languages</h3>
            {languages.length > 0 ? (
              <ul className="mt-2 flex flex-wrap gap-2">
                {languages.map((language) => (
                  <li key={language}>
                    <Badge variant="outline">{language}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                No languages listed.
              </p>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground">Practice locations</h3>
            {doctor.clinics.length > 0 ? (
              <ul className="mt-2 space-y-2.5">
                {doctor.clinics.map((clinic) => {
                  const addressLine = [clinic.address.trim(), clinic.city?.trim()]
                    .filter((part): part is string => Boolean(part))
                    .join(", ");

                  return (
                    <li
                      key={clinic.id}
                      className="rounded-xl border border-border bg-muted/30 p-3.5"
                    >
                      <p className="flex items-start gap-2 text-sm font-semibold text-foreground">
                        <MapPin
                          className="mt-0.5 size-4 shrink-0 text-primary-strong"
                          aria-hidden="true"
                        />
                        <span className="min-w-0">{clinic.name}</span>
                      </p>
                      {addressLine ? (
                        <p className="mt-1 pl-6 text-sm leading-6 text-muted-foreground">
                          {addressLine}
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                No active clinic affiliations are listed.
              </p>
            )}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="doctor-professional-heading"
        className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6"
      >
        <SectionHeading
          id="doctor-professional-heading"
          icon={Stethoscope}
          title="Professional information"
          caption="Credentials and consultation details"
        />

        <dl className="mt-5 divide-y divide-border">
          <InformationRow label="Qualification">
            {qualifications.length > 0 ? (
              <ul className="space-y-1">
                {qualifications.map((qualification) => (
                  <li key={qualification}>{qualification}</li>
                ))}
              </ul>
            ) : (
              <span className="text-muted-foreground">Not listed</span>
            )}
          </InformationRow>

          <InformationRow label="Specialty">
            {specialty || <span className="text-muted-foreground">Not listed</span>}
          </InformationRow>

          <InformationRow label="Experience">
            {experienceLabel ?? <span className="text-muted-foreground">Not listed</span>}
          </InformationRow>

          <InformationRow label="Consultation fee">
            <ConsultationFee amount={doctor.consultationFee} />
          </InformationRow>
        </dl>
      </section>
    </div>
  );
}
