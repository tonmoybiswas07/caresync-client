import type { Metadata } from "next";
import { Suspense } from "react";
import {
  DoctorDirectory,
  DoctorDirectorySkeleton,
} from "@/components/doctors";
import { PageHeader } from "@/components/shared/page-header";
import { ResponsiveContainer } from "@/components/shared/responsive-container";
import { siteConfig } from "@/config/site";
import { ROUTES } from "@/constants/routes";

const DOCTORS_TITLE = "Find Doctors";
const DOCTORS_DESCRIPTION =
  "Search verified doctors and specialists by name, specialty or clinic, and filter by consultation fee, experience, rating and availability on CareSync.";

export const metadata: Metadata = {
  title: DOCTORS_TITLE,
  description: DOCTORS_DESCRIPTION,
  alternates: { canonical: ROUTES.doctors },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    siteName: siteConfig.name,
    title: `${DOCTORS_TITLE} · ${siteConfig.name}`,
    description: DOCTORS_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: `${DOCTORS_TITLE} · ${siteConfig.name}`,
    description: DOCTORS_DESCRIPTION,
  },
};

/**
 * Public doctor directory (`/doctors`).
 *
 * The page shell (heading, description) is statically prerendered; the
 * `DoctorDirectory` Client Component reads the URL query with
 * `useSearchParams`, so it is wrapped in the same `Suspense` boundary as the
 * shared `DoctorDirectorySkeleton` fallback.
 */
export default function DoctorsPage() {
  return (
    <>
      <section className="border-b border-border bg-card">
        <ResponsiveContainer size="wide" className="py-10 sm:py-12">
          <PageHeader
            eyebrow="Doctor directory"
            title="Find a doctor who fits your needs"
            description="Search verified CareSync specialists by name, specialty or clinic, and narrow results by consultation fee, experience, rating and availability."
          />
        </ResponsiveContainer>
      </section>

      <section className="bg-background py-8 sm:py-10">
        <ResponsiveContainer size="wide">
          <Suspense fallback={<DoctorDirectorySkeleton />}>
            <DoctorDirectory />
          </Suspense>
        </ResponsiveContainer>
      </section>
    </>
  );
}
