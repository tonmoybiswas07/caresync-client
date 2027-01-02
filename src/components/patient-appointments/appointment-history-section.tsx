import { CalendarX2, FileQuestion, RefreshCw, Stethoscope } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingSkeleton } from "@/components/feedback/loading-skeleton";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { APPOINTMENT_STATUS_META } from "@/constants/appointment";
import { ROUTES } from "@/constants/routes";
import { TYPOGRAPHY } from "@/constants/typography";
import type { AsyncResourceStatus } from "@/hooks/use-async-resource";
import {
  APPOINTMENT_STATUS_FILTER_OPTIONS,
  buildPatientAppointmentsHref,
  getSuggestedHistoryPage,
  isHistoryPageOutOfRange,
} from "@/lib/patient-appointments";
import { cn } from "@/lib/utils";
import type { AppointmentHistoryResult } from "@/services/patient-appointments.service";
import type { AppointmentStatus } from "@/types/appointment";
import { AppointmentHistoryRow } from "./appointment-history-row";
import { AppointmentPagination } from "./appointment-pagination";

export interface AppointmentHistorySectionProps {
  status: AsyncResourceStatus;
  result: AppointmentHistoryResult | null;
  errorMessage: string | null;
  onRetry: () => void;
  /** Validated status filter parsed from the URL (`null` = all statuses). */
  activeStatus: AppointmentStatus | null;
  /** Page requested in the URL (may be out of range). */
  requestedPage: number;
  className?: string;
}

/**
 * Filterable, paginated history section of `/patient/appointments`.
 *
 * The backend supports a single `status` filter and 1-based `page`; both live
 * in the URL (`?status=…&page=…`) as Next.js `<Link>` navigations so the
 * memory-only auth session is preserved. The filter row, empty states,
 * out-of-range state and pagination all reflect only real backend responses.
 */
export function AppointmentHistorySection({
  status,
  result,
  errorMessage,
  onRetry,
  activeStatus,
  requestedPage,
  className,
}: AppointmentHistorySectionProps) {
  const activeFilterLabel = activeStatus ? APPOINTMENT_STATUS_META[activeStatus].label : null;

  const isOutOfRange =
    status === "success" &&
    result !== null &&
    isHistoryPageOutOfRange({
      page: requestedPage,
      total: result.total,
      totalPages: result.totalPages,
      count: result.views.length,
    });

  const suggestedPage =
    result !== null
      ? getSuggestedHistoryPage({ page: result.page, totalPages: result.totalPages })
      : 1;

  const summaryStart =
    result && result.views.length > 0 ? (result.page - 1) * result.limit + 1 : 0;
  const summaryEnd = result ? summaryStart + result.views.length - 1 : 0;

  return (
    <section
      aria-labelledby="appointment-history-heading"
      className={cn("flex flex-col gap-4", className)}
    >
      <div className="space-y-1">
        <h2 id="appointment-history-heading" className={TYPOGRAPHY.sectionTitle}>
          Appointment history
        </h2>
        <p className={TYPOGRAPHY.sectionDescription}>
          Every appointment on your account, soonest first. Filter by status or browse page by
          page.
        </p>
      </div>

      <nav aria-label="Filter appointment history by status">
        <ul className="flex flex-wrap gap-2">
          {APPOINTMENT_STATUS_FILTER_OPTIONS.map((option) => {
            const isActive = option.value === activeStatus;

            return (
              <li key={option.value ?? "all"}>
                <Link
                  href={buildPatientAppointmentsHref({ status: option.value })}
                  scroll={false}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    buttonVariants({
                      variant: isActive ? "default" : "outline",
                      size: "sm",
                    }),
                    "rounded-full",
                  )}
                >
                  {option.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {status === "loading" ? (
        <Card className="gap-0 py-5">
          <div role="status" aria-live="polite" className="px-5">
            <span className="sr-only">Loading appointment history…</span>
            <LoadingSkeleton variant="list" count={5} decorative />
          </div>
        </Card>
      ) : null}

      {status === "error" ? (
        <Card className="gap-0 py-2">
          <ErrorState
            title="We couldn't load your appointment history"
            description={
              errorMessage ??
              "Something went wrong while loading your appointment history. Please try again."
            }
            action={
              <Button type="button" variant="outline" onClick={onRetry}>
                <RefreshCw className="size-4" aria-hidden="true" />
                Try again
              </Button>
            }
          />
        </Card>
      ) : null}

      {status === "success" && result && isOutOfRange ? (
        <Card className="gap-0 py-4">
          <EmptyState
            icon={FileQuestion}
            title="This page has no appointments"
            description={`You asked for page ${requestedPage}, but your ${
              activeFilterLabel ? `${activeFilterLabel.toLowerCase()} ` : ""
            }appointment history has ${
              Math.max(1, result.totalPages)
            } ${result.totalPages === 1 ? "page" : "pages"} in total.`}
            action={
              <Link
                href={buildPatientAppointmentsHref({
                  status: activeStatus,
                  page: suggestedPage,
                })}
                scroll={false}
                className={cn(buttonVariants())}
              >
                Go to page {suggestedPage}
              </Link>
            }
          />
        </Card>
      ) : null}

      {status === "success" && result && !isOutOfRange && result.total === 0 ? (
        <Card className="gap-0 py-4">
          {activeStatus ? (
            <EmptyState
              icon={CalendarX2}
              title="No matching results"
              description={`You don't have any appointments with the "${activeFilterLabel}" status. Try another status or clear the filter to see all appointments.`}
              action={
                <Link
                  href={buildPatientAppointmentsHref({})}
                  scroll={false}
                  className={cn(buttonVariants())}
                >
                  Clear status filter
                </Link>
              }
            />
          ) : (
            <EmptyState
              icon={CalendarX2}
              title="No appointments yet"
              description="When you book an appointment with a verified specialist, it will appear here with its status and payment details."
              action={
                <Link href={ROUTES.doctors} className={cn(buttonVariants())}>
                  <Stethoscope className="size-4" aria-hidden="true" />
                  Find Doctors
                </Link>
              }
            />
          )}
        </Card>
      ) : null}

      {status === "success" && result && !isOutOfRange && result.total > 0 ? (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            Showing{" "}
            <span className="font-medium text-foreground tabular-nums">
              {summaryStart}–{summaryEnd}
            </span>{" "}
            of <span className="font-medium text-foreground tabular-nums">{result.total}</span>{" "}
            {activeFilterLabel
              ? `matching ${result.total === 1 ? "appointment" : "appointments"}`
              : "appointments"}
            {activeFilterLabel ? (
              <span className="text-muted-foreground"> · Filtered by {activeFilterLabel}</span>
            ) : null}
          </p>

          <Card className="gap-0 py-5">
            <ul className="divide-y divide-border px-5">
              {result.views.map((view) => (
                <AppointmentHistoryRow key={view.appointment.id} view={view} />
              ))}
            </ul>
          </Card>

          <AppointmentPagination
            page={result.page}
            totalPages={result.totalPages}
            status={activeStatus}
          />
        </div>
      ) : null}
    </section>
  );
}
