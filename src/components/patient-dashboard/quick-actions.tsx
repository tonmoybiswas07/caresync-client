import {
  CalendarCheck,
  CalendarPlus,
  Stethoscope,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { TYPOGRAPHY } from "@/constants/typography";
import { BOOK_APPOINTMENT_NAV } from "@/constants/navigation";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

interface QuickAction {
  label: string;
  description: string;
  icon: LucideIcon;
  /** Present only when the destination route exists. */
  href?: string;
  comingSoon?: boolean;
}

const QUICK_ACTIONS: readonly QuickAction[] = [
  {
    label: "Find a Doctor",
    description: "Browse verified specialists and their public profiles.",
    icon: Stethoscope,
    href: ROUTES.doctors,
  },
  {
    label: "Book Appointment",
    description: "Choose a doctor and review their published availability.",
    icon: CalendarPlus,
    href: BOOK_APPOINTMENT_NAV.authenticatedHref,
  },
  {
    label: "My Appointments",
    description: "Review upcoming visits, browse history, and cancel appointments.",
    icon: CalendarCheck,
    href: ROUTES.patient.appointments,
  },
  {
    label: "My Profile",
    description: "Update your personal account details.",
    icon: UserRound,
    comingSoon: true,
  },
];

/**
 * Quick actions for the patient dashboard. Links only point to routes that
 * exist; features without a page yet render an explicit disabled "Coming soon"
 * card instead of a broken link.
 */
export function QuickActions({ className }: { className?: string }) {
  return (
    <section aria-labelledby="quick-actions-heading" className={cn("space-y-3", className)}>
      <div>
        <h2 id="quick-actions-heading" className={TYPOGRAPHY.sectionTitle}>
          Quick Actions
        </h2>
        <p className={TYPOGRAPHY.sectionDescription}>
          Jump straight to the parts of CareSync you use most.
        </p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon;
          const cardClasses =
            "flex h-full items-start gap-3 rounded-xl p-4 text-left ring-1 ring-border";

          if (!action.href || action.comingSoon) {
            return (
              <li key={action.label} className="min-w-0">
                <div
                  aria-disabled="true"
                  title="Coming soon"
                  className={cn(
                    cardClasses,
                    "cursor-not-allowed bg-card/60 opacity-80",
                  )}
                >
                  <span
                    className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
                    aria-hidden="true"
                  >
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-heading text-sm font-semibold tracking-tight text-foreground">
                        {action.label}
                      </span>
                      <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[0.6875rem] font-medium text-muted-foreground">
                        Coming soon
                      </span>
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                      {action.description}
                    </span>
                  </span>
                </div>
              </li>
            );
          }

          return (
            <li key={action.label} className="min-w-0">
              <Link
                href={action.href}
                className={cn(
                  cardClasses,
                  "bg-card shadow-card transition-shadow hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background hover:ring-primary/30",
                )}
              >
                <span
                  className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-primary-strong"
                  aria-hidden="true"
                >
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-heading text-sm font-semibold tracking-tight text-foreground">
                    {action.label}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                    {action.description}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
