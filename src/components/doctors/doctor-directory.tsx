"use client";

import {
  CalendarX2,
  ChevronDown,
  RotateCw,
  Search,
  SearchX,
  SlidersHorizontal,
  Stethoscope,
  X,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { DoctorCard } from "@/components/healthcare/doctor-card";
import { DoctorCardActions } from "@/components/healthcare/doctor-card-actions";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROUTES } from "@/constants/routes";
import { TYPOGRAPHY } from "@/constants/typography";
import { useAsyncResource } from "@/hooks/use-async-resource";
import {
  DEFAULT_DOCTOR_ORDER,
  DEFAULT_DOCTOR_SORT,
  DOCTOR_SEARCH_DEBOUNCE_MS,
  DOCTOR_SEARCH_LIMITS,
  DOCTORS_PAGE_SIZE,
  buildDoctorProfileHref,
  buildDoctorsHref,
  countActiveDoctorFilters,
  getDoctorFilterValues,
  hasDoctorSearchCriteria,
  parseDoctorsSearchParams,
  type DoctorFilterValues,
  type DoctorSearchCriteria,
} from "@/lib/doctor-search";
import { cn } from "@/lib/utils";
import { listPublicClinics } from "@/services/clinic.service";
import { listDepartments } from "@/services/department.service";
import {
  listPublicDoctors,
  type DoctorSortField,
  type DoctorSortOrder,
} from "@/services/doctor.service";
import { DoctorResultsSkeleton } from "./doctor-card-skeleton";
import {
  DoctorFilters,
  type DoctorFilterOption,
  type DoctorFilterOptionsResource,
} from "./doctor-filters";

/** Backend maximum for `GET /departments` and `GET /clinics` page size. */
const FILTER_OPTION_LIMIT = 100;

const RESULTS_ELEMENT_ID = "doctor-results";
const FILTERS_PANEL_ID = "doctor-filters-panel";
const SEARCH_INPUT_ID = "doctor-search-input";
const SEARCH_HINT_ID = "doctor-search-hint";
const SORT_SELECT_ID = "doctor-sort-select";

type HistoryMode = "push" | "replace";

interface SortOption {
  value: string;
  label: string;
  sortBy: DoctorSortField;
  order: DoctorSortOrder;
}

/** Every ordering the backend accepts (`sortBy` × `order`). */
const SORT_OPTIONS: readonly SortOption[] = [
  { value: "rating:desc", label: "Highest rated", sortBy: "rating", order: "desc" },
  { value: "rating:asc", label: "Lowest rated", sortBy: "rating", order: "asc" },
  { value: "experience:desc", label: "Most experienced", sortBy: "experience", order: "desc" },
  { value: "experience:asc", label: "Least experienced", sortBy: "experience", order: "asc" },
  { value: "fee:asc", label: "Fee: low to high", sortBy: "fee", order: "asc" },
  { value: "fee:desc", label: "Fee: high to low", sortBy: "fee", order: "desc" },
  { value: "name:asc", label: "Name: A to Z", sortBy: "name", order: "asc" },
  { value: "name:desc", label: "Name: Z to A", sortBy: "name", order: "desc" },
];

const selectClassName =
  "h-10 w-full appearance-none rounded-lg border border-input bg-card py-2 pr-9 pl-3 text-base text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 md:text-sm";

const chipClassName =
  "group inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-card py-1 pr-2 pl-3 text-xs font-medium text-foreground shadow-xs transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** Module-level loaders so the resource hook keeps a stable identity. */
function loadSpecialtyOptions(signal: AbortSignal) {
  return listDepartments({ page: 1, limit: FILTER_OPTION_LIMIT }, signal);
}

function loadClinicOptions(signal: AbortSignal) {
  return listPublicClinics({ page: 1, limit: FILTER_OPTION_LIMIT }, signal);
}

function normalizeSearchInput(value: string): string {
  return value.trim().slice(0, DOCTOR_SEARCH_LIMITS.search);
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value);
}

function formatYearUnit(value: number): string {
  return value === 1 ? "year" : "years";
}

/**
 * Moves keyboard focus to the results region and scrolls it into view after
 * pagination. The region is programmatically focusable (`tabIndex={-1}`) so
 * focus is not lost when the pagination buttons re-render.
 */
function focusResults(): void {
  const target = document.getElementById(RESULTS_ELEMENT_ID);
  if (!target) {
    return;
  }
  target.focus({ preventScroll: true });
  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({
    behavior: prefersReducedMotion ? "auto" : "smooth",
    block: "start",
  });
}

interface ActiveChip {
  key: keyof DoctorFilterValues | "search";
  label: string;
  onRemove: () => void;
}

/**
 * Public doctor directory (`/doctors`).
 *
 * All state lives in the URL using the exact query parameters accepted by
 * `GET /api/v1/doctors`, so links are shareable, refresh-safe and browser
 * back/forward works. The URL is always normalized through
 * `parseDoctorsSearchParams` / `buildDoctorsHref` before it reaches the API.
 */
export function DoctorDirectory() {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const query = useMemo(
    () => parseDoctorsSearchParams(new URLSearchParams(queryString)),
    [queryString],
  );
  const queryKey = buildDoctorsHref(query);
  const filterKey = JSON.stringify(getDoctorFilterValues(query));
  const urlSearch = query.search ?? "";

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [previousUrlSearch, setPreviousUrlSearch] = useState(urlSearch);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersToggleRef = useRef<HTMLButtonElement>(null);

  // Keep the search field in sync with external URL changes (browser
  // back/forward, chip removal, "Clear search") without overwriting what the
  // user is typing when the URL changes because of the debounced search.
  if (urlSearch !== previousUrlSearch) {
    setPreviousUrlSearch(urlSearch);
    if (normalizeSearchInput(searchInput) !== urlSearch) {
      setSearchInput(urlSearch);
    }
  }

  const navigateTo = useCallback(
    (criteria: DoctorSearchCriteria, mode: HistoryMode = "push"): boolean => {
      const href = buildDoctorsHref(criteria);
      const current = `${window.location.pathname}${window.location.search}`;
      if (href === current) {
        return false;
      }
      if (mode === "replace") {
        window.history.replaceState(null, "", href);
      } else {
        window.history.pushState(null, "", href);
      }
      return true;
    },
    [],
  );

  const normalizedInput = normalizeSearchInput(searchInput);

  // Typing updates the URL quietly (replaceState) once the visitor pauses, so
  // the back button is not flooded with one entry per keystroke.
  useEffect(() => {
    if (normalizedInput === urlSearch) {
      return;
    }
    const timer = window.setTimeout(() => {
      navigateTo({ ...query, search: normalizedInput || undefined, page: 1 }, "replace");
    }, DOCTOR_SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [navigateTo, normalizedInput, query, urlSearch]);

  const loadDoctors = useCallback(
    (signal: AbortSignal) =>
      listPublicDoctors({ ...query, limit: DOCTORS_PAGE_SIZE }, signal),
    [query],
  );

  const {
    status: doctorsStatus,
    data: doctorsData,
    errorMessage: doctorsError,
    reload: reloadDoctors,
  } = useAsyncResource(loadDoctors, { resetKey: queryKey });

  const {
    status: specialtyStatus,
    data: specialtyData,
    errorMessage: specialtyError,
    reload: reloadSpecialties,
  } = useAsyncResource(loadSpecialtyOptions);

  const {
    status: clinicStatus,
    data: clinicData,
    errorMessage: clinicError,
    reload: reloadClinics,
  } = useAsyncResource(loadClinicOptions);

  const specialtyOptions = useMemo<DoctorFilterOption[]>(() => {
    if (specialtyStatus !== "success") {
      return [];
    }
    const seen = new Set<string>();
    const options: DoctorFilterOption[] = [];
    for (const department of specialtyData?.departments ?? []) {
      const name = department.name.trim();
      if (name && !seen.has(name)) {
        seen.add(name);
        options.push({ value: name, label: name });
      }
    }
    return options;
  }, [specialtyData, specialtyStatus]);

  const clinicOptions = useMemo<DoctorFilterOption[]>(() => {
    if (clinicStatus !== "success") {
      return [];
    }
    const options: DoctorFilterOption[] = [];
    for (const clinic of clinicData?.clinics ?? []) {
      if (!clinic.id) {
        continue;
      }
      const city = clinic.city?.trim();
      options.push({
        value: clinic.id,
        label: city ? `${clinic.name} — ${city}` : clinic.name,
      });
    }
    return options;
  }, [clinicData, clinicStatus]);

  const specialties: DoctorFilterOptionsResource = {
    status: specialtyStatus,
    options: specialtyOptions,
    errorMessage: specialtyError,
    reload: reloadSpecialties,
  };

  const clinics: DoctorFilterOptionsResource = {
    status: clinicStatus,
    options: clinicOptions,
    errorMessage: clinicError,
    reload: reloadClinics,
  };

  const doctors = doctorsStatus === "success" ? (doctorsData?.results ?? []) : [];
  const totalResults = doctorsData?.totalResults ?? 0;
  const totalPages = Math.max(1, doctorsData?.totalPages ?? 1);
  const activeFilterCount = countActiveDoctorFilters(query);
  const hasCriteria = hasDoctorSearchCriteria(query);
  const isDefaultQuery = queryKey === ROUTES.doctors;
  const canClearSearch = searchInput.length > 0 || query.search !== undefined;
  const canClearAll = !isDefaultQuery || searchInput.trim().length > 0;
  const hasNonSearchChanges =
    activeFilterCount > 0 ||
    query.sortBy !== DEFAULT_DOCTOR_SORT ||
    query.order !== DEFAULT_DOCTOR_ORDER;

  const isPageOutOfRange =
    doctorsStatus === "success" &&
    doctors.length === 0 &&
    totalResults > 0 &&
    query.page > totalPages;

  let resultSummary = "Loading doctors…";
  if (doctorsStatus === "success") {
    if (totalResults === 0) {
      resultSummary = "No doctors found";
    } else {
      const countLabel = `${totalResults.toLocaleString("en-US")} ${
        totalResults === 1 ? "doctor" : "doctors"
      } found`;
      resultSummary = query.search ? `${countLabel} for “${query.search}”` : countLabel;
    }
  } else if (doctorsStatus === "error") {
    resultSummary = "Results unavailable";
  }

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigateTo({ ...query, search: normalizedInput || undefined, page: 1 }, "push");
  };

  const handleClearSearch = () => {
    setSearchInput("");
    navigateTo({ ...query, search: undefined, page: 1 }, "push");
  };

  /**
   * Collapses the mobile filter disclosure. On mobile the panel is a
   * collapsible region, so when applying or clearing hides it, focus returns
   * to the Filters toggle instead of being dropped on the document. On desktop
   * the panel is always visible and `filtersOpen` stays false, so focus is
   * never moved.
   */
  const closeFiltersPanel = () => {
    if (!filtersOpen) {
      return;
    }
    setFiltersOpen(false);
    filtersToggleRef.current?.focus({ preventScroll: true });
  };

  const handleClearAll = () => {
    setSearchInput("");
    closeFiltersPanel();
    navigateTo({}, "push");
  };

  const handleApplyFilters = (filters: DoctorFilterValues) => {
    closeFiltersPanel();
    navigateTo(
      {
        search: normalizedInput || undefined,
        specialization: filters.specialization,
        clinicId: filters.clinicId,
        minFee: filters.minFee,
        maxFee: filters.maxFee,
        minExperience: filters.minExperience,
        maxExperience: filters.maxExperience,
        minRating: filters.minRating,
        available: filters.available,
        sortBy: query.sortBy,
        order: query.order,
        page: 1,
      },
      "push",
    );
  };

  const handleRemoveFilter = (key: keyof DoctorFilterValues) => {
    const next: DoctorSearchCriteria = {
      ...query,
      search: normalizedInput || undefined,
      page: 1,
    };
    switch (key) {
      case "specialization":
        next.specialization = undefined;
        break;
      case "clinicId":
        next.clinicId = undefined;
        break;
      case "minFee":
      case "maxFee":
        next.minFee = undefined;
        next.maxFee = undefined;
        break;
      case "minExperience":
      case "maxExperience":
        next.minExperience = undefined;
        next.maxExperience = undefined;
        break;
      case "minRating":
        next.minRating = undefined;
        break;
      case "available":
        next.available = undefined;
        break;
    }
    navigateTo(next, "push");
  };

  const handleSortChange = (value: string) => {
    const option = SORT_OPTIONS.find((item) => item.value === value);
    if (!option) {
      return;
    }
    navigateTo(
      {
        ...query,
        search: normalizedInput || undefined,
        sortBy: option.sortBy,
        order: option.order,
        page: 1,
      },
      "push",
    );
  };

  const goToPage = (page: number) => {
    const nextPage = Math.max(1, Math.floor(page));
    const didNavigate = navigateTo(
      { ...query, search: normalizedInput || undefined, page: nextPage },
      "push",
    );
    if (didNavigate) {
      focusResults();
    }
  };

  const activeChips: ActiveChip[] = [];

  if (query.search) {
    activeChips.push({
      key: "search",
      label: `Search: “${query.search}”`,
      onRemove: handleClearSearch,
    });
  }

  if (query.specialization) {
    activeChips.push({
      key: "specialization",
      label: `Specialty: ${query.specialization}`,
      onRemove: () => handleRemoveFilter("specialization"),
    });
  }

  if (query.clinicId) {
    const clinicLabel =
      clinicOptions.find((option) => option.value === query.clinicId)?.label ??
      "Selected clinic";
    activeChips.push({
      key: "clinicId",
      label: `Clinic: ${clinicLabel}`,
      onRemove: () => handleRemoveFilter("clinicId"),
    });
  }

  if (query.minFee !== undefined || query.maxFee !== undefined) {
    let feeLabel = "";
    if (query.minFee !== undefined && query.maxFee !== undefined) {
      feeLabel = `Fee: BDT ${formatNumber(query.minFee)} – ${formatNumber(query.maxFee)}`;
    } else if (query.minFee !== undefined) {
      feeLabel = `Fee: BDT ${formatNumber(query.minFee)}+`;
    } else if (query.maxFee !== undefined) {
      feeLabel = `Fee: up to BDT ${formatNumber(query.maxFee)}`;
    }
    activeChips.push({
      key: "minFee",
      label: feeLabel,
      onRemove: () => handleRemoveFilter("minFee"),
    });
  }

  if (query.minExperience !== undefined || query.maxExperience !== undefined) {
    let experienceLabel = "";
    if (query.minExperience !== undefined && query.maxExperience !== undefined) {
      experienceLabel = `Experience: ${formatNumber(query.minExperience)}–${formatNumber(
        query.maxExperience,
      )} years`;
    } else if (query.minExperience !== undefined) {
      experienceLabel = `Experience: ${formatNumber(query.minExperience)}+ ${formatYearUnit(
        query.minExperience,
      )}`;
    } else if (query.maxExperience !== undefined) {
      experienceLabel = `Experience: up to ${formatNumber(
        query.maxExperience,
      )} ${formatYearUnit(query.maxExperience)}`;
    }
    activeChips.push({
      key: "minExperience",
      label: experienceLabel,
      onRemove: () => handleRemoveFilter("minExperience"),
    });
  }

  if (query.minRating !== undefined) {
    activeChips.push({
      key: "minRating",
      label: `Rating: ${formatNumber(query.minRating)}+`,
      onRemove: () => handleRemoveFilter("minRating"),
    });
  }

  if (typeof query.available === "boolean") {
    activeChips.push({
      key: "available",
      label: `Availability: ${query.available ? "Available now" : "Currently unavailable"}`,
      onRemove: () => handleRemoveFilter("available"),
    });
  }

  const sortValue = `${query.sortBy}:${query.order}`;

  const emptyActions = (
    <div className="flex flex-wrap justify-center gap-2">
      {query.search ? (
        <Button type="button" variant="outline" size="sm" onClick={handleClearSearch}>
          Clear search
        </Button>
      ) : null}
      {hasNonSearchChanges ? (
        <Button type="button" variant="outline" size="sm" onClick={handleClearAll}>
          Clear filters
        </Button>
      ) : null}
    </div>
  );

  return (
    <div>
      <form
        role="search"
        aria-label="Search doctors"
        noValidate
        onSubmit={handleSearchSubmit}
        className="rounded-2xl border border-border bg-card p-4 shadow-card sm:p-6"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
          <div className="min-w-0 flex-1">
            <Label htmlFor={SEARCH_INPUT_ID}>Search doctors</Label>
            <div className="relative mt-2">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id={SEARCH_INPUT_ID}
                type="search"
                name="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                maxLength={DOCTOR_SEARCH_LIMITS.search}
                placeholder="Doctor name, title or specialty"
                autoComplete="off"
                enterKeyHint="search"
                aria-describedby={SEARCH_HINT_ID}
                className="h-11 pr-3 pl-9 [&::-webkit-search-cancel-button]:appearance-none"
              />
            </div>
            <p id={SEARCH_HINT_ID} className="mt-2 text-xs leading-5 text-muted-foreground">
              Search by doctor name, professional title or specialty. Results update as you
              type.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row lg:shrink-0">
            <Button type="submit" size="lg" className="w-full sm:w-auto">
              <Search className="size-4" aria-hidden="true" />
              Search
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={handleClearSearch}
              disabled={!canClearSearch}
              className="w-full sm:w-auto"
            >
              <X className="size-4" aria-hidden="true" />
              Clear search
            </Button>
          </div>
        </div>
      </form>

      <div className="mt-6 grid gap-6 lg:mt-8 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-8">
        <aside aria-label="Doctor filters" className="min-w-0">
          <Button
            ref={filtersToggleRef}
            type="button"
            variant="outline"
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
            aria-controls={FILTERS_PANEL_ID}
            className="mb-3 w-full justify-between lg:hidden"
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              Filters
              {activeFilterCount > 0 ? (
                <Badge variant="secondary">{activeFilterCount} active</Badge>
              ) : null}
            </span>
            <ChevronDown
              className={cn("size-4 transition-transform", filtersOpen && "rotate-180")}
              aria-hidden="true"
            />
          </Button>

          <div
            id={FILTERS_PANEL_ID}
            className={cn("lg:block", filtersOpen ? "block" : "hidden")}
          >
            <DoctorFilters
              key={filterKey}
              query={query}
              specialties={specialties}
              clinics={clinics}
              onApply={handleApplyFilters}
              onClear={handleClearAll}
              clearDisabled={!canClearAll}
            />
          </div>
        </aside>

        <section
          id={RESULTS_ELEMENT_ID}
          aria-labelledby="doctor-results-heading"
          aria-busy={doctorsStatus === "loading"}
          tabIndex={-1}
          className="min-w-0 scroll-mt-24 outline-none"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 id="doctor-results-heading" className={TYPOGRAPHY.sectionTitle}>
                Doctors
              </h2>
              <p
                role="status"
                aria-live="polite"
                className="mt-1 text-sm leading-6 text-muted-foreground"
              >
                {resultSummary}
              </p>
            </div>

            <div className="flex min-w-0 items-center gap-2 sm:shrink-0">
              <Label
                htmlFor={SORT_SELECT_ID}
                className="shrink-0 font-normal text-muted-foreground"
              >
                Sort by
              </Label>
              <div className="relative min-w-0 flex-1 sm:w-52 sm:flex-none">
                <select
                  id={SORT_SELECT_ID}
                  name="sort"
                  value={sortValue}
                  onChange={(event) => handleSortChange(event.target.value)}
                  className={selectClassName}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          {activeChips.length > 0 ? (
            <div
              role="group"
              aria-label="Active filters"
              className="mt-4 flex flex-wrap items-center gap-2"
            >
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  aria-label={`Remove filter: ${chip.label}`}
                  className={chipClassName}
                >
                  <span className="max-w-[16rem] truncate">{chip.label}</span>
                  <X className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={handleClearAll}
                className="rounded-md px-2 py-1 text-xs font-semibold text-primary-strong underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Clear all
              </button>
            </div>
          ) : null}

          <div className="mt-6">
            {doctorsStatus === "loading" ? (
              <DoctorResultsSkeleton count={DOCTORS_PAGE_SIZE} />
            ) : null}

            {doctorsStatus === "error" ? (
              <div className="rounded-2xl border border-dashed border-border bg-card py-10">
                <ErrorState
                  title="We couldn't load doctors"
                  description={doctorsError ?? "Please try again in a moment."}
                  action={
                    <Button type="button" variant="outline" size="sm" onClick={reloadDoctors}>
                      <RotateCw className="size-4" aria-hidden="true" />
                      Try again
                    </Button>
                  }
                />
              </div>
            ) : null}

            {doctorsStatus === "success" && doctors.length === 0 && isPageOutOfRange ? (
              <EmptyState
                icon={CalendarX2}
                title="No doctors on this page"
                description={`There ${totalPages === 1 ? "is" : "are"} only ${totalPages} ${
                  totalPages === 1 ? "page" : "pages"
                } of results for the current search.`}
                className="rounded-2xl border border-dashed border-border bg-card py-12"
                action={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => goToPage(Math.min(query.page, totalPages))}
                  >
                    Go to page {totalPages}
                  </Button>
                }
              />
            ) : null}

            {doctorsStatus === "success" &&
            doctors.length === 0 &&
            !isPageOutOfRange ? (
              <EmptyState
                icon={hasCriteria ? SearchX : Stethoscope}
                title={hasCriteria ? "No doctors match your search" : "No doctors listed yet"}
                description={
                  hasCriteria
                    ? "Try a different doctor name or specialty, or remove a filter to widen your results."
                    : "Approved doctors will appear here as soon as their profiles are verified and active on CareSync."
                }
                className="rounded-2xl border border-dashed border-border bg-card py-12"
                action={hasCriteria ? emptyActions : undefined}
              />
            ) : null}

            {doctorsStatus === "success" && doctors.length > 0 ? (
              <>
                <ul id="doctor-list" className="grid gap-5 sm:grid-cols-2">
                  {doctors.map((doctor) => {
                    const profileHref = buildDoctorProfileHref(doctor.id);

                    return (
                      <li key={doctor.id} className="h-full">
                        <DoctorCard
                          doctor={doctor}
                          href={profileHref}
                          actions={
                            <DoctorCardActions
                              doctorName={doctor.name}
                              profileHref={profileHref}
                            />
                          }
                        />
                      </li>
                    );
                  })}
                </ul>

                <PaginationControls
                  className="mt-8 border-t border-border pt-6"
                  page={doctorsData?.currentPage ?? query.page}
                  totalPages={totalPages}
                  totalItems={totalResults}
                  pageSize={doctorsData?.limit ?? DOCTORS_PAGE_SIZE}
                  onPageChange={goToPage}
                />
              </>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
