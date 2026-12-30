"use client";

import { Search, Stethoscope, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, type ChangeEvent, type FormEvent } from "react";
import { ResponsiveContainer } from "@/components/shared/responsive-container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAsyncResource } from "@/hooks/use-async-resource";
import { DOCTOR_SEARCH_LIMITS, buildDoctorsHref } from "@/lib/doctor-search";
import { listDepartments } from "@/services/department.service";

/** Active departments suggested in the specialty field (backend max is 100). */
const SPECIALTY_SUGGESTION_LIMIT = 100;

/** Module-level loader so the resource hook keeps a stable identity. */
function loadSpecialtyOptions(signal: AbortSignal) {
  return listDepartments({ limit: SPECIALTY_SUGGESTION_LIMIT }, signal);
}

/**
 * Homepage doctor search. Only the two filters supported by the public
 * `GET /api/v1/doctors` endpoint are offered — `search` (doctor name, title or
 * specialization) and `specialization` — and submitting navigates to the
 * agreed `/doctors` listing route with those query parameters.
 *
 * Specialty suggestions come from live `GET /api/v1/departments` data. If that
 * request fails, the field still accepts free text, so search keeps working.
 */
export function DoctorSearch() {
  const router = useRouter();
  const nameInputId = useId();
  const specialtyInputId = useId();
  const specialtyListId = useId();

  const [nameQuery, setNameQuery] = useState("");
  const [specialization, setSpecialization] = useState("");

  const { status, data } = useAsyncResource(loadSpecialtyOptions);
  const specialtyOptions = status === "success" ? (data?.departments ?? []) : [];

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    router.push(buildDoctorsHref({ search: nameQuery, specialization }));
  };

  return (
    <section aria-labelledby="doctor-search-heading" className="bg-background pt-10 pb-4 sm:pt-12">
      <ResponsiveContainer>
        <div className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6 lg:p-7">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
            <div>
              <p className="text-xs font-semibold tracking-wider text-primary-strong uppercase">
                Find a doctor
              </p>
              <h2
                id="doctor-search-heading"
                className="mt-1.5 font-heading text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
              >
                Search by doctor name or specialty
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-6 text-muted-foreground sm:text-right">
              Start with a name, a specialty, or both. You can refine the results on the doctors
              page.
            </p>
          </div>

          <form
            role="search"
            aria-label="Find a doctor"
            onSubmit={handleSubmit}
            className="mt-6 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end"
          >
            <div className="space-y-2">
              <Label htmlFor={nameInputId}>Doctor name</Label>
              <div className="relative">
                <UserRound
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id={nameInputId}
                  name="search"
                  type="search"
                  value={nameQuery}
                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                    setNameQuery(event.target.value)
                  }
                  placeholder="e.g. Dr. Rahman"
                  maxLength={DOCTOR_SEARCH_LIMITS.search}
                  autoComplete="off"
                  className="h-11 pl-9"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor={specialtyInputId}>Specialty</Label>
              <div className="relative">
                <Stethoscope
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id={specialtyInputId}
                  name="specialization"
                  type="text"
                  value={specialization}
                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                    setSpecialization(event.target.value)
                  }
                  placeholder="e.g. Cardiology"
                  list={specialtyOptions.length > 0 ? specialtyListId : undefined}
                  maxLength={DOCTOR_SEARCH_LIMITS.specialization}
                  autoComplete="off"
                  className="h-11 pl-9"
                />
                {specialtyOptions.length > 0 ? (
                  <datalist id={specialtyListId}>
                    {specialtyOptions.map((department) => (
                      <option key={department.id} value={department.name} />
                    ))}
                  </datalist>
                ) : null}
              </div>
            </div>

            <Button type="submit" size="lg" className="h-11 w-full md:w-auto md:px-6">
              <Search className="size-4" aria-hidden="true" />
              Search
            </Button>
          </form>

          <p className="mt-4 text-xs leading-5 text-muted-foreground">
            Specialty suggestions come from active CareSync departments. Search opens the doctor
            directory with your filters applied.
          </p>
        </div>
      </ResponsiveContainer>
    </section>
  );
}
