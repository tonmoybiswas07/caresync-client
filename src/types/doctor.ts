/**
 * Public doctor shapes mirrored from the CareSync API.
 * Source of truth: `server/src/modules/doctor/doctor.service.ts`
 * (`PublicDoctorSummary`, `PublicDoctorClinicSummary`).
 */

export interface PublicDoctorClinicSummary {
  id: string;
  name: string;
  slug: string;
  city: string | null;
  address: string;
}

export interface PublicDoctorSummary {
  id: string;
  name: string;
  profileImage: string | null;
  professionalTitle: string;
  specialization: string;
  qualifications: string[];
  experienceYears: number;
  consultationFee: number;
  bio: string;
  languages: string[];
  clinics: PublicDoctorClinicSummary[];
  averageRating: number;
  totalReviews: number;
  isAvailable: boolean;
}
