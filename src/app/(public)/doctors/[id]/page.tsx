import type { Metadata } from "next";
import { Suspense } from "react";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/dashboard/breadcrumbs";
import { DoctorDetails, DoctorDetailsSkeleton } from "@/components/doctors";
import { ResponsiveContainer } from "@/components/shared/responsive-container";
import { siteConfig } from "@/config/site";
import { ROUTES } from "@/constants/routes";
import { ApiError } from "@/lib/api/errors";
import { isValidDoctorId } from "@/lib/doctor-details";
import { buildDoctorProfileHref } from "@/lib/doctor-search";
import { formatCurrency } from "@/lib/format";
import { getPublicDoctorById } from "@/services/doctor.service";
import type { PublicDoctorSummary } from "@/types/doctor";

const DOCTOR_PAGE_TITLE = "Doctor details";
const DOCTOR_PAGE_DESCRIPTION =
  "View a doctor's professional background, qualifications, consultation fee and published availability on CareSync.";
const DOCTOR_NOT_FOUND_TITLE = "Doctor not found";
const DOCTOR_NOT_FOUND_DESCRIPTION =
  "The doctor profile you're looking for isn't available on CareSync. Browse verified specialists in the doctor directory instead.";

/** Upper bound for the server-side metadata lookup so slow APIs never stall a response. */
const METADATA_TIMEOUT_MS = 4_000;

const BREADCRUMB_ITEMS: readonly BreadcrumbItem[] = [
  { label: "Home", href: ROUTES.home },
  { label: "Find Doctors", href: ROUTES.doctors },
  { label: "Doctor Details" },
];

interface DoctorDetailsPageProps {
  params: Promise<{ id: string }>;
}

/** Builds a meta description using only public doctor fields. */
function buildDoctorDescription(doctor: PublicDoctorSummary): string {
  const name = doctor.name.trim() || "This doctor";
  const title = doctor.professionalTitle.trim();
  const specialization = doctor.specialization.trim();
  const role =
    title && specialization && !title.toLowerCase().includes(specialization.toLowerCase())
      ? `${title} (${specialization})`
      : title || specialization;

  const sentences: string[] = [
    role ? `${name} is a ${role} on CareSync.` : `${name} is listed on CareSync.`,
  ];

  if (
    typeof doctor.experienceYears === "number" &&
    Number.isFinite(doctor.experienceYears) &&
    doctor.experienceYears >= 0
  ) {
    const years = Math.round(doctor.experienceYears);
    sentences.push(`${years} ${years === 1 ? "year" : "years"} of experience.`);
  }

  const fee = formatCurrency(doctor.consultationFee);
  if (fee) {
    sentences.push(`Consultation fee: ${fee}.`);
  }

  sentences.push("View qualifications, background and availability.");
  return sentences.join(" ");
}

function notFoundMetadata(): Metadata {
  return {
    title: DOCTOR_NOT_FOUND_TITLE,
    description: DOCTOR_NOT_FOUND_DESCRIPTION,
    robots: { index: false, follow: true },
  };
}

/**
 * Doctor-specific metadata for `/doctors/[id]`.
 *
 * Reads the runtime `params` and resolves the public doctor with the existing
 * `getPublicDoctorById` service (short timeout). Failures never throw: missing
 * or invalid doctors get no-index "Doctor not found" metadata, and other
 * failures fall back to generic page metadata while the page itself shows a
 * friendly error with retry.
 */
export async function generateMetadata({
  params,
}: DoctorDetailsPageProps): Promise<Metadata> {
  const { id } = await params;

  if (!isValidDoctorId(id)) {
    return notFoundMetadata();
  }

  try {
    const doctor = await getPublicDoctorById(id, AbortSignal.timeout(METADATA_TIMEOUT_MS));
    const name = doctor.name.trim() || "Doctor";
    const specialization = doctor.specialization.trim();
    const title = specialization ? `${name} — ${specialization}` : name;
    const description = buildDoctorDescription(doctor);
    const fullTitle = `${title} · ${siteConfig.name}`;

    return {
      title,
      description,
      alternates: { canonical: buildDoctorProfileHref(doctor.id) },
      openGraph: {
        type: "website",
        locale: siteConfig.locale,
        siteName: siteConfig.name,
        title: fullTitle,
        description,
      },
      twitter: {
        card: "summary_large_image",
        title: fullTitle,
        description,
      },
    };
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
      return notFoundMetadata();
    }
    return {
      title: DOCTOR_PAGE_TITLE,
      description: DOCTOR_PAGE_DESCRIPTION,
    };
  }
}

/**
 * Public doctor profile page (`/doctors/[id]`).
 *
 * The breadcrumb is part of the static shell. Reading the runtime `id` param
 * happens inside the async child below a `Suspense` boundary (Next.js 16 with
 * Cache Components), with `DoctorDetailsSkeleton` as the fallback. The client
 * island validates the id, loads the doctor and availability from the public
 * API, and renders the responsive two-column profile with the booking card.
 */
export default function DoctorDetailsPage({ params }: DoctorDetailsPageProps) {
  return (
    <section className="bg-background py-6 sm:py-8 lg:py-10">
      <ResponsiveContainer size="wide" className="space-y-6">
        <Breadcrumbs items={BREADCRUMB_ITEMS} />

        <Suspense fallback={<DoctorDetailsSkeleton />}>
          <DoctorDetailsRoute params={params} />
        </Suspense>
      </ResponsiveContainer>
    </section>
  );
}

async function DoctorDetailsRoute({ params }: DoctorDetailsPageProps) {
  const { id } = await params;
  return <DoctorDetails doctorId={id} />;
}
