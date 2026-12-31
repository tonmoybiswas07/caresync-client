import { ArrowLeft, FileQuestion, UserRoundX } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { TYPOGRAPHY } from "@/constants/typography";
import { cn } from "@/lib/utils";

export type DoctorNotFoundReason = "invalid" | "not-found";

export interface DoctorNotFoundProps {
  reason: DoctorNotFoundReason;
  className?: string;
}

const NOT_FOUND_COPY: Record<
  DoctorNotFoundReason,
  { title: string; description: string; icon: typeof UserRoundX }
> = {
  invalid: {
    title: "This doctor link isn't valid",
    description:
      "The address doesn't include a valid doctor ID. Check the link, or browse the directory to find the specialist you're looking for.",
    icon: FileQuestion,
  },
  "not-found": {
    title: "Doctor not found",
    description:
      "We couldn't find this doctor's profile. It may have been removed, or it isn't published publicly on CareSync.",
    icon: UserRoundX,
  },
};

/**
 * Friendly page-level state for malformed doctor links and doctors that are
 * missing or not publicly visible. The backend's reason (missing, pending
 * verification, inactive account) is intentionally not disclosed; both cases
 * offer a clear way back to the doctor directory.
 */
export function DoctorNotFound({ reason, className }: DoctorNotFoundProps) {
  const copy = NOT_FOUND_COPY[reason];
  const Icon = copy.icon;

  return (
    <section
      aria-labelledby="doctor-not-found-heading"
      className={cn(
        "mx-auto flex max-w-xl flex-col items-center gap-5 rounded-2xl border border-border bg-card px-5 py-10 text-center shadow-card sm:px-8 sm:py-12",
        className,
      )}
    >
      <span
        className="flex size-12 items-center justify-center rounded-full bg-primary-subtle text-primary-strong"
        aria-hidden="true"
      >
        <Icon className="size-6" />
      </span>

      <div className="space-y-2">
        <h1 id="doctor-not-found-heading" className={TYPOGRAPHY.pageTitle}>
          {copy.title}
        </h1>
        <p className="mx-auto max-w-md text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
          {copy.description}
        </p>
      </div>

      <Link href={ROUTES.doctors} className={cn(buttonVariants({ size: "lg" }))}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Doctors
      </Link>
    </section>
  );
}
