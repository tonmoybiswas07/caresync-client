import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface DoctorCardActionsProps {
  /** Doctor name used for descriptive accessible labels. */
  doctorName: string;
  /** Public profile URL (`/doctors/:id`). */
  profileHref: string;
  /**
   * Booking destination. Defaults to the profile page (`/doctors/[id]`), whose
   * booking card handles sign-in and booking state honestly — no fake booking
   * is created here.
   */
  bookingHref?: string;
}

/**
 * Shared profile and booking actions for `DoctorCard`. Used by the homepage's
 * featured doctors and the public `/doctors` directory so both surfaces follow
 * the same navigation contract.
 */
export function DoctorCardActions({
  doctorName,
  profileHref,
  bookingHref = profileHref,
}: DoctorCardActionsProps) {
  return (
    <>
      <Link
        href={profileHref}
        aria-label={`View profile: ${doctorName}`}
        className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
      >
        View Profile
      </Link>
      <Link
        href={bookingHref}
        aria-label={`Book appointment with ${doctorName}`}
        className={cn(buttonVariants({ size: "sm" }))}
      >
        Book Appointment
      </Link>
    </>
  );
}
