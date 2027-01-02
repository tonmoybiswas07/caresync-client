import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  buildAppointmentPaginationItems,
  buildPatientAppointmentsHref,
} from "@/lib/patient-appointments";
import { cn } from "@/lib/utils";
import type { AppointmentStatus } from "@/types/appointment";

export interface AppointmentPaginationProps {
  /** Current 1-based page. */
  page: number;
  /** Total pages reported by the backend (`meta.totalPages`). */
  totalPages: number;
  /** Active status filter, preserved in every page link. */
  status: AppointmentStatus | null;
  className?: string;
}

/**
 * Pagination for the appointment history list.
 *
 * Uses Next.js `<Link>` (never plain anchors) because the auth token lives in
 * memory only: a full page reload would drop the session. `scroll={false}`
 * keeps the reading position while the list refreshes.
 */
export function AppointmentPagination({
  page,
  totalPages,
  status,
  className,
}: AppointmentPaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const currentPage = Math.min(Math.max(1, page), totalPages);
  const items = buildAppointmentPaginationItems(currentPage, totalPages);
  const hasPrevious = currentPage > 1;
  const hasNext = currentPage < totalPages;

  return (
    <nav
      aria-label="Appointment history pagination"
      className={cn(
        "flex flex-col items-center justify-between gap-3 sm:flex-row",
        className,
      )}
    >
      <p className="text-sm text-muted-foreground">
        Page <span className="font-medium text-foreground tabular-nums">{currentPage}</span> of{" "}
        <span className="font-medium text-foreground tabular-nums">{totalPages}</span>
      </p>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {hasPrevious ? (
          <Link
            href={buildPatientAppointmentsHref({ status, page: currentPage - 1 })}
            scroll={false}
            rel="prev"
            aria-label="Previous page"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "px-2.5")}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            Previous
          </Link>
        ) : (
          <Button type="button" variant="outline" size="sm" disabled className="px-2.5">
            <ChevronLeft className="size-4" aria-hidden="true" />
            Previous
          </Button>
        )}

        <ul className="flex flex-wrap items-center justify-center gap-1.5">
          {items.map((item, index) =>
            item === "ellipsis" ? (
              <li key={`ellipsis-${index}`} aria-hidden="true" className="px-0.5 text-muted-foreground">
                …
              </li>
            ) : (
              <li key={item}>
                <Link
                  href={buildPatientAppointmentsHref({ status, page: item })}
                  scroll={false}
                  aria-label={`Page ${item}`}
                  aria-current={item === currentPage ? "page" : undefined}
                  className={cn(
                    buttonVariants({
                      variant: item === currentPage ? "default" : "outline",
                      size: "sm",
                    }),
                    "min-w-9 px-2.5 tabular-nums",
                  )}
                >
                  {item}
                </Link>
              </li>
            ),
          )}
        </ul>

        {hasNext ? (
          <Link
            href={buildPatientAppointmentsHref({ status, page: currentPage + 1 })}
            scroll={false}
            rel="next"
            aria-label="Next page"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "px-2.5")}
          >
            Next
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        ) : (
          <Button type="button" variant="outline" size="sm" disabled className="px-2.5">
            Next
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        )}
      </div>
    </nav>
  );
}
