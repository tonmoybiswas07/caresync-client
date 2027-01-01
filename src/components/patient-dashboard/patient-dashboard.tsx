"use client";

import {
  CalendarClock,
  CalendarPlus,
  CalendarRange,
  CircleCheck,
  CircleX,
  HeartPulse,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  DashboardStatCard,
  type DashboardStatTone,
} from "@/components/healthcare/dashboard-stat-card";
import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { TYPOGRAPHY } from "@/constants/typography";
import { useAsyncResource, type AsyncResourceStatus } from "@/hooks/use-async-resource";
import {
  buildPatientDashboardData,
  type AppointmentStats,
  type PatientAppointmentView,
  type PatientDashboardData,
} from "@/lib/patient-dashboard";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { fetchPatientAppointmentRecords } from "@/services/patient-dashboard.service";
import { AppointmentDetailsDialog } from "./appointment-details-dialog";
import { DashboardSkeleton } from "./dashboard-skeleton";
import { PatientProfileSummary } from "./patient-profile-summary";
import { QuickActions } from "./quick-actions";
import { RecentAppointments } from "./recent-appointments";
import { UpcomingAppointments } from "./upcoming-appointments";

interface StatDefinition {
  key: keyof AppointmentStats;
  label: string;
  description: string;
  icon: LucideIcon;
  tone: DashboardStatTone;
}

const STAT_DEFINITIONS: readonly StatDefinition[] = [
  {
    key: "total",
    label: "Total Appointments",
    description: "All appointments on your account",
    icon: CalendarRange,
    tone: "primary",
  },
  {
    key: "upcoming",
    label: "Upcoming Appointments",
    description: "Pending, confirmed, or in progress",
    icon: CalendarClock,
    tone: "secondary",
  },
  {
    key: "completed",
    label: "Completed Appointments",
    description: "Finished consultations",
    icon: CircleCheck,
    tone: "success",
  },
  {
    key: "cancelled",
    label: "Cancelled Appointments",
    description: "Cancelled visits",
    icon: CircleX,
    tone: "danger",
  },
];

async function loadPatientDashboard(signal: AbortSignal): Promise<PatientDashboardData> {
  const records = await fetchPatientAppointmentRecords(signal);
  return buildPatientDashboardData(records);
}

function AppointmentStatsGrid({
  stats,
  status,
}: {
  stats: AppointmentStats | null;
  status: AsyncResourceStatus;
}) {
  return (
    <section aria-labelledby="appointment-overview-heading" className="space-y-3">
      <div>
        <h2 id="appointment-overview-heading" className={TYPOGRAPHY.sectionTitle}>
          Appointment overview
        </h2>
        <p className={TYPOGRAPHY.sectionDescription}>
          Calculated from your complete CareSync appointment history.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STAT_DEFINITIONS.map((stat) => {
          const value = status === "success" && stats ? stats[stat.key] : null;
          const isUnavailable = value === null;

          return (
            <DashboardStatCard
              key={stat.key}
              label={stat.label}
              value={value}
              icon={stat.icon}
              tone={stat.tone}
              description={isUnavailable ? "Unavailable right now" : stat.description}
            />
          );
        })}
      </div>
    </section>
  );
}

/**
 * Authenticated patient dashboard. Only mounts inside the patient workspace
 * (`RoleGuard` in `app/(patient)/layout.tsx`), so the auth token is present
 * when the data loader runs. All records come from the authenticated
 * `GET /api/v1/appointments/me` endpoint; doctor details are resolved from the
 * public doctor profile endpoint.
 */
export function PatientDashboard() {
  const { user } = useAuth();
  const { status, data, errorMessage, reload } = useAsyncResource(loadPatientDashboard);
  const [selectedAppointment, setSelectedAppointment] = useState<PatientAppointmentView | null>(
    null,
  );

  const patientName = user?.name?.trim() || "Patient";

  return (
    <div className="flex flex-col gap-6 sm:gap-7">
      <section
        aria-labelledby="patient-welcome-heading"
        className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card sm:p-7"
      >
        <div
          aria-hidden="true"
          className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60"
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-primary-strong uppercase">
              <HeartPulse className="size-4 shrink-0" aria-hidden="true" />
              CareSync patient dashboard
            </p>
            <h1 id="patient-welcome-heading" className={TYPOGRAPHY.pageTitle}>
              Welcome back, {patientName}
            </h1>
            <p className={TYPOGRAPHY.pageDescription}>
              Review your appointments, keep track of your care, and find a verified specialist
              for your next visit.
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
            <Link href={ROUTES.doctors} className={cn(buttonVariants({ size: "lg" }))}>
              <CalendarPlus className="size-5" aria-hidden="true" />
              Book Appointment
            </Link>
            <p className="text-xs leading-5 text-muted-foreground">
              Choose a verified doctor to get started.
            </p>
          </div>
        </div>
      </section>

      {status === "loading" ? (
        <DashboardSkeleton />
      ) : (
        <>
          <AppointmentStatsGrid stats={data?.stats ?? null} status={status} />

          <QuickActions />

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="flex min-w-0 flex-col gap-6">
              <UpcomingAppointments
                status={status}
                appointments={data?.upcoming ?? []}
                errorMessage={errorMessage}
                onRetry={reload}
                onViewDetails={setSelectedAppointment}
              />
              <RecentAppointments
                status={status}
                appointments={data?.recent ?? []}
                errorMessage={errorMessage}
                onRetry={reload}
                onViewDetails={setSelectedAppointment}
              />
            </div>

            <aside className="min-w-0" aria-label="Patient account summary">
              <PatientProfileSummary user={user} />
            </aside>
          </div>
        </>
      )}

      <AppointmentDetailsDialog
        view={selectedAppointment}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedAppointment(null);
          }
        }}
      />
    </div>
  );
}
