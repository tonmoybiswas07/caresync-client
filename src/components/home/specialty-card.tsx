import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { TYPOGRAPHY } from "@/constants/typography";
import { buildDoctorsHref } from "@/lib/doctor-search";
import { cn } from "@/lib/utils";
import type { Department } from "@/types/department";
import { SpecialtyIcon } from "./specialty-icon";

export interface SpecialtyCardProps {
  /** Live department record from `GET /api/v1/departments`. */
  department: Department;
  className?: string;
}

/**
 * Specialty (department) card: icon, name, description and a "View doctors"
 * action that opens the doctor directory filtered by this specialty name
 * (`/doctors?specialization=<name>`). The action link is stretched over the
 * card so the whole surface is clickable with a single keyboard stop.
 */
export function SpecialtyCard({ department, className }: SpecialtyCardProps) {
  const description = department.description?.trim();
  const href = buildDoctorsHref({ specialization: department.name });

  return (
    <Card
      className={cn(
        "group relative h-full gap-0 py-0 transition-shadow hover:shadow-card-hover focus-within:shadow-card-hover",
        className,
      )}
    >
      <div className="flex h-full flex-col gap-4 p-5">
        <span
          className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary-strong transition-colors group-hover:bg-primary-strong group-hover:text-primary-foreground"
          aria-hidden="true"
        >
          <SpecialtyIcon name={department.name} icon={department.icon} className="size-6" />
        </span>

        <div className="flex-1 space-y-1.5">
          <h3 className={cn(TYPOGRAPHY.cardTitle, "text-lg")}>{department.name}</h3>
          <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">
            {description || "Explore doctors in this care area on CareSync."}
          </p>
        </div>

        <Link
          href={href}
          aria-label={`View doctors in ${department.name}`}
          className="inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-primary-strong underline-offset-4 after:absolute after:inset-0 after:rounded-xl hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          View doctors
          <ArrowRight
            className="size-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      </div>
    </Card>
  );
}
