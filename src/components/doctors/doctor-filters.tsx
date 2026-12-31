"use client";

import { ChevronDown, RotateCw, SlidersHorizontal } from "lucide-react";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AsyncResourceStatus } from "@/hooks/use-async-resource";
import {
  DOCTOR_SEARCH_LIMITS,
  countActiveDoctorFilters,
  type DoctorFilterValues,
  type DoctorsListingQuery,
} from "@/lib/doctor-search";
import { cn } from "@/lib/utils";

export interface DoctorFilterOption {
  value: string;
  label: string;
}

/** Async option list (specialties or clinics) passed from the directory. */
export interface DoctorFilterOptionsResource {
  status: AsyncResourceStatus;
  options: readonly DoctorFilterOption[];
  errorMessage: string | null;
  reload: () => void;
}

export interface DoctorFiltersProps {
  /** Current, URL-normalized directory query. Used as the initial form values. */
  query: DoctorsListingQuery;
  /** Active department names from `GET /departments`. */
  specialties: DoctorFilterOptionsResource;
  /** Active clinics from `GET /clinics` for the backend `clinicId` filter. */
  clinics: DoctorFilterOptionsResource;
  /** Called with validated filters; the parent resets pagination to page 1. */
  onApply: (filters: DoctorFilterValues) => void;
  /** Resets search, filters and sorting through the parent. */
  onClear: () => void;
  /** Disables "Clear filters" when nothing is applied. */
  clearDisabled?: boolean;
  className?: string;
}

interface FilterDraft {
  specialization: string;
  clinicId: string;
  available: "" | "true" | "false";
  minFee: string;
  maxFee: string;
  minExperience: string;
  maxExperience: string;
  minRating: string;
}

interface FilterErrors {
  fee?: string;
  experience?: string;
}

const NON_NEGATIVE_DECIMAL_PATTERN = /^\d+(?:\.\d+)?$/;

function toDraft(query: DoctorsListingQuery): FilterDraft {
  return {
    specialization: query.specialization ?? "",
    clinicId: query.clinicId ?? "",
    available:
      typeof query.available === "boolean" ? (query.available ? "true" : "false") : "",
    minFee: query.minFee !== undefined ? String(query.minFee) : "",
    maxFee: query.maxFee !== undefined ? String(query.maxFee) : "",
    minExperience: query.minExperience !== undefined ? String(query.minExperience) : "",
    maxExperience: query.maxExperience !== undefined ? String(query.maxExperience) : "",
    minRating: query.minRating !== undefined ? String(query.minRating) : "",
  };
}

interface ParsedNumber {
  value?: number;
  invalid: boolean;
}

function parseNonNegative(raw: string): ParsedNumber {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { invalid: false };
  }
  if (!NON_NEGATIVE_DECIMAL_PATTERN.test(trimmed)) {
    return { invalid: true };
  }
  const value = Number(trimmed);
  return Number.isFinite(value) && value >= 0 ? { value, invalid: false } : { invalid: true };
}

interface OptionsFeedbackProps {
  resource: DoctorFilterOptionsResource;
  loadingLabel: string;
  emptyLabel: string;
  describedById?: string;
}

/** Inline loading / error / empty feedback for a filter's option list. */
function OptionsFeedback({
  resource,
  loadingLabel,
  emptyLabel,
  describedById,
}: OptionsFeedbackProps) {
  if (resource.status === "loading") {
    return (
      <p id={describedById} className="text-xs leading-5 text-muted-foreground">
        {loadingLabel}
      </p>
    );
  }

  if (resource.status === "error") {
    return (
      <div
        id={describedById}
        role="alert"
        className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-5 text-destructive-subtle-foreground"
      >
        <span>{resource.errorMessage ?? "We couldn't load these options."}</span>
        <button
          type="button"
          onClick={resource.reload}
          className="inline-flex items-center gap-1 rounded-sm font-semibold text-primary-strong underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
        >
          <RotateCw className="size-3" aria-hidden="true" />
          Try again
        </button>
      </div>
    );
  }

  if (resource.options.length === 0) {
    return (
      <p id={describedById} className="text-xs leading-5 text-muted-foreground">
        {emptyLabel}
      </p>
    );
  }

  return null;
}

const selectClassName =
  "h-10 w-full appearance-none rounded-lg border border-input bg-card py-2 pr-9 pl-3 text-base text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 md:text-sm";

function SelectShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative">
      {children}
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
    </div>
  );
}

/**
 * Filter panel for the public doctor directory. Exposes only filters the
 * backend supports — specialty, clinic, availability, consultation fee range,
 * experience range and minimum rating — plus explicit Apply / Clear actions.
 * The panel is keyed by the normalized filter query in the parent, so browser
 * back/forward or chip removal resets the draft without effects.
 */
export function DoctorFilters({
  query,
  specialties,
  clinics,
  onApply,
  onClear,
  clearDisabled = false,
  className,
}: DoctorFiltersProps) {
  const idPrefix = useId();
  const [draft, setDraft] = useState<FilterDraft>(() => toDraft(query));
  const [errors, setErrors] = useState<FilterErrors>({});

  const activeCount = countActiveDoctorFilters(query);

  const updateDraft = <K extends keyof FilterDraft>(key: K, value: FilterDraft[K]) => {
    setDraft((previous) => ({ ...previous, [key]: value }));
    if (key === "minFee" || key === "maxFee") {
      setErrors((previous) => (previous.fee ? { ...previous, fee: undefined } : previous));
    }
    if (key === "minExperience" || key === "maxExperience") {
      setErrors((previous) =>
        previous.experience ? { ...previous, experience: undefined } : previous,
      );
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const minFee = parseNonNegative(draft.minFee);
    const maxFee = parseNonNegative(draft.maxFee);
    const minExperience = parseNonNegative(draft.minExperience);
    const maxExperience = parseNonNegative(draft.maxExperience);
    const nextErrors: FilterErrors = {};

    if (minFee.invalid || maxFee.invalid) {
      nextErrors.fee = "Enter consultation fees as non-negative numbers.";
    } else if (
      minFee.value !== undefined &&
      maxFee.value !== undefined &&
      minFee.value > maxFee.value
    ) {
      nextErrors.fee = "Minimum fee cannot be greater than maximum fee.";
    }

    const maxYears = DOCTOR_SEARCH_LIMITS.maxExperienceYears;
    if (
      minExperience.invalid ||
      maxExperience.invalid ||
      (minExperience.value !== undefined && minExperience.value > maxYears) ||
      (maxExperience.value !== undefined && maxExperience.value > maxYears)
    ) {
      nextErrors.experience = `Enter experience between 0 and ${maxYears} years.`;
    } else if (
      minExperience.value !== undefined &&
      maxExperience.value !== undefined &&
      minExperience.value > maxExperience.value
    ) {
      nextErrors.experience = "Minimum experience cannot be greater than maximum experience.";
    }

    if (nextErrors.fee || nextErrors.experience) {
      setErrors(nextErrors);
      const firstInvalidId = nextErrors.fee
        ? `${idPrefix}-min-fee`
        : `${idPrefix}-min-experience`;
      document.getElementById(firstInvalidId)?.focus();
      return;
    }

    setErrors({});
    const filters: DoctorFilterValues = {};
    const specialization = draft.specialization.trim();
    if (specialization) filters.specialization = specialization;
    if (draft.clinicId) filters.clinicId = draft.clinicId;
    if (draft.available === "true") filters.available = true;
    if (draft.available === "false") filters.available = false;
    if (minFee.value !== undefined) filters.minFee = minFee.value;
    if (maxFee.value !== undefined) filters.maxFee = maxFee.value;
    if (minExperience.value !== undefined) filters.minExperience = minExperience.value;
    if (maxExperience.value !== undefined) filters.maxExperience = maxExperience.value;
    if (draft.minRating) {
      const rating = Number(draft.minRating);
      if (Number.isFinite(rating) && rating > 0) {
        filters.minRating = rating;
      }
    }
    onApply(filters);
  };

  const feeDescribedBy = errors.fee ? `${idPrefix}-fee-error` : undefined;
  const experienceDescribedBy = errors.experience ? `${idPrefix}-experience-error` : undefined;

  const hasCurrentSpecialty =
    draft.specialization.length > 0 &&
    !specialties.options.some((option) => option.value === draft.specialization);
  const hasCurrentClinic =
    draft.clinicId.length > 0 && !clinics.options.some((option) => option.value === draft.clinicId);

  return (
    <form
      aria-label="Filter doctors"
      noValidate
      onSubmit={handleSubmit}
      className={cn(
        "rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6 lg:p-5",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-lg font-semibold tracking-tight text-foreground">
          Filters
        </h2>
        {activeCount > 0 ? (
          <Badge variant="secondary">
            {activeCount} active
          </Badge>
        ) : null}
      </div>

      <div className="mt-5 space-y-6">
        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-specialty`}>Specialty</Label>
          <SelectShell>
            <select
              id={`${idPrefix}-specialty`}
              name="specialization"
              value={draft.specialization}
              onChange={(event) => updateDraft("specialization", event.target.value)}
              disabled={specialties.status === "loading"}
              aria-describedby={
                specialties.status === "error" ? `${idPrefix}-specialty-feedback` : undefined
              }
              className={selectClassName}
            >
              <option value="">All specialties</option>
              {specialties.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
              {hasCurrentSpecialty ? (
                <option value={draft.specialization}>{draft.specialization}</option>
              ) : null}
            </select>
          </SelectShell>
          <OptionsFeedback
            resource={specialties}
            loadingLabel="Loading specialties…"
            emptyLabel="No specialties listed yet."
            describedById={`${idPrefix}-specialty-feedback`}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-clinic`}>Clinic</Label>
          <SelectShell>
            <select
              id={`${idPrefix}-clinic`}
              name="clinicId"
              value={draft.clinicId}
              onChange={(event) => updateDraft("clinicId", event.target.value)}
              disabled={clinics.status === "loading"}
              aria-describedby={
                clinics.status === "error" ? `${idPrefix}-clinic-feedback` : undefined
              }
              className={selectClassName}
            >
              <option value="">All clinics</option>
              {clinics.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
              {hasCurrentClinic ? (
                <option value={draft.clinicId}>Selected clinic</option>
              ) : null}
            </select>
          </SelectShell>
          <OptionsFeedback
            resource={clinics}
            loadingLabel="Loading clinics…"
            emptyLabel="No clinics listed yet."
            describedById={`${idPrefix}-clinic-feedback`}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-availability`}>Availability</Label>
          <SelectShell>
            <select
              id={`${idPrefix}-availability`}
              name="available"
              value={draft.available}
              onChange={(event) =>
                updateDraft("available", event.target.value as FilterDraft["available"])
              }
              className={selectClassName}
            >
              <option value="">Any availability</option>
              <option value="true">Available now</option>
              <option value="false">Currently unavailable</option>
            </select>
          </SelectShell>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm leading-none font-medium text-foreground">
            Consultation fee (BDT)
          </legend>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label
                htmlFor={`${idPrefix}-min-fee`}
                className="text-xs font-normal text-muted-foreground"
              >
                Minimum
              </Label>
              <Input
                id={`${idPrefix}-min-fee`}
                name="minFee"
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                placeholder="e.g. 500"
                value={draft.minFee}
                onChange={(event) => updateDraft("minFee", event.target.value)}
                aria-invalid={errors.fee ? true : undefined}
                aria-describedby={feeDescribedBy}
              />
            </div>
            <div className="space-y-1.5">
              <Label
                htmlFor={`${idPrefix}-max-fee`}
                className="text-xs font-normal text-muted-foreground"
              >
                Maximum
              </Label>
              <Input
                id={`${idPrefix}-max-fee`}
                name="maxFee"
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                placeholder="e.g. 1500"
                value={draft.maxFee}
                onChange={(event) => updateDraft("maxFee", event.target.value)}
                aria-invalid={errors.fee ? true : undefined}
                aria-describedby={feeDescribedBy}
              />
            </div>
          </div>
          {errors.fee ? (
            <p
              id={`${idPrefix}-fee-error`}
              role="alert"
              className="text-xs leading-5 font-medium text-destructive"
            >
              {errors.fee}
            </p>
          ) : null}
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-sm leading-none font-medium text-foreground">
            Experience (years)
          </legend>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label
                htmlFor={`${idPrefix}-min-experience`}
                className="text-xs font-normal text-muted-foreground"
              >
                Minimum
              </Label>
              <Input
                id={`${idPrefix}-min-experience`}
                name="minExperience"
                type="number"
                inputMode="numeric"
                min={0}
                max={DOCTOR_SEARCH_LIMITS.maxExperienceYears}
                step={1}
                placeholder="e.g. 5"
                value={draft.minExperience}
                onChange={(event) => updateDraft("minExperience", event.target.value)}
                aria-invalid={errors.experience ? true : undefined}
                aria-describedby={experienceDescribedBy}
              />
            </div>
            <div className="space-y-1.5">
              <Label
                htmlFor={`${idPrefix}-max-experience`}
                className="text-xs font-normal text-muted-foreground"
              >
                Maximum
              </Label>
              <Input
                id={`${idPrefix}-max-experience`}
                name="maxExperience"
                type="number"
                inputMode="numeric"
                min={0}
                max={DOCTOR_SEARCH_LIMITS.maxExperienceYears}
                step={1}
                placeholder="e.g. 20"
                value={draft.maxExperience}
                onChange={(event) => updateDraft("maxExperience", event.target.value)}
                aria-invalid={errors.experience ? true : undefined}
                aria-describedby={experienceDescribedBy}
              />
            </div>
          </div>
          {errors.experience ? (
            <p
              id={`${idPrefix}-experience-error`}
              role="alert"
              className="text-xs leading-5 font-medium text-destructive"
            >
              {errors.experience}
            </p>
          ) : null}
        </fieldset>

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-rating`}>Minimum rating</Label>
          <SelectShell>
            <select
              id={`${idPrefix}-rating`}
              name="minRating"
              value={draft.minRating}
              onChange={(event) => updateDraft("minRating", event.target.value)}
              className={selectClassName}
            >
              <option value="">Any rating</option>
              <option value="3">3.0 &amp; above</option>
              <option value="4">4.0 &amp; above</option>
              <option value="4.5">4.5 &amp; above</option>
            </select>
          </SelectShell>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-2 border-t border-border pt-5 sm:flex-row lg:flex-col">
        <Button type="submit" className="flex-1 lg:w-full lg:flex-none">
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          Apply filters
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onClear}
          disabled={clearDisabled}
          className="flex-1 lg:w-full lg:flex-none"
        >
          Clear filters
        </Button>
      </div>
    </form>
  );
}
