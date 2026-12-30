"use client";

import { ArrowRight, Layers, RotateCw } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingSkeleton } from "@/components/feedback/loading-skeleton";
import { SpecialtyCard } from "@/components/home/specialty-card";
import { ResponsiveContainer } from "@/components/shared/responsive-container";
import { SectionHeading } from "@/components/shared/section-heading";
import { Button, buttonVariants } from "@/components/ui/button";
import { HOME_SECTION_IDS } from "@/constants/navigation";
import { ROUTES } from "@/constants/routes";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { cn } from "@/lib/utils";
import { listDepartments } from "@/services/department.service";

/** Number of specialty cards shown on the homepage. */
const SPECIALTY_PREVIEW_LIMIT = 6;

/** Module-level loader so the resource hook keeps a stable identity. */
function loadSpecialties(signal: AbortSignal) {
  return listDepartments({ limit: SPECIALTY_PREVIEW_LIMIT }, signal);
}

/**
 * Medical specialties grid backed by the live `GET /api/v1/departments` catalog
 * (active departments only). Departments are the admin-managed care catalog and
 * the closest public data source to "specialties" in the current backend.
 * Handles loading, empty and error (with retry) states independently of the
 * rest of the homepage.
 */
export function SpecialtySection() {
  const { status, data, errorMessage, reload } = useAsyncResource(loadSpecialties);
  const specialties = status === "success" ? (data?.departments ?? []) : [];

  return (
    <section
      id={HOME_SECTION_IDS.specialties}
      aria-labelledby="specialties-heading"
      className="scroll-mt-20 bg-background py-14 sm:py-16"
    >
      <ResponsiveContainer>
        <SectionHeading
          id="specialties-heading"
          size="lg"
          eyebrow="Medical specialties"
          title="Browse care by specialty"
          description="Explore active care areas at CareSync and jump straight to the doctors who practise in them."
          actions={
            <Link href={ROUTES.doctors} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
              Find Doctors
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          }
        />

        <div className="mt-8">
          {status === "loading" ? (
            <div
              role="status"
              aria-live="polite"
              aria-busy="true"
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              <span className="sr-only">Loading medical specialties</span>
              {Array.from({ length: SPECIALTY_PREVIEW_LIMIT }).map((_, index) => (
                <LoadingSkeleton key={index} variant="card" decorative />
              ))}
            </div>
          ) : null}

          {status === "error" ? (
            <ErrorState
              title="We couldn't load medical specialties"
              description={errorMessage ?? undefined}
              className="rounded-2xl border border-dashed border-border bg-card/60 py-10"
              action={
                <Button type="button" variant="outline" size="sm" onClick={reload}>
                  <RotateCw className="size-4" aria-hidden="true" />
                  Try again
                </Button>
              }
            />
          ) : null}

          {status === "success" && specialties.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No specialties listed yet"
              description="Active care areas will appear here as soon as they are added to CareSync. In the meantime, you can search doctors directly."
              className="rounded-2xl border border-dashed border-border bg-card/60 py-12"
              action={
                <Link
                  href={ROUTES.doctors}
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  Find Doctors
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              }
            />
          ) : null}

          {status === "success" && specialties.length > 0 ? (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {specialties.map((department) => (
                <li key={department.id} className="h-full">
                  <SpecialtyCard department={department} />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </ResponsiveContainer>
    </section>
  );
}
