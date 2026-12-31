/**
 * Public clinic shapes mirrored from the CareSync API.
 * Source of truth: `server/src/modules/clinic/clinic.service.ts`
 * (`SafeClinic`, `PaginatedClinicsResult`).
 */

export type ClinicWeekday =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export interface ClinicOpeningHoursRange {
  open: string;
  close: string;
}

export type ClinicOpeningHours = Partial<
  Record<ClinicWeekday, ClinicOpeningHoursRange | null>
>;

export interface ClinicGeoPoint {
  type: "Point";
  /** GeoJSON coordinates: [longitude, latitude]. */
  coordinates: [number, number];
}

export interface Clinic {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo: string | null;
  images: string[];
  email: string | null;
  phone: string | null;
  address: string;
  city: string | null;
  state: string | null;
  country: string | null;
  postalCode: string | null;
  location: ClinicGeoPoint | null;
  facilities: string[];
  openingHours: ClinicOpeningHours;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** `data` payload of `GET /api/v1/clinics`. */
export interface ClinicListResponse {
  clinics: Clinic[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
