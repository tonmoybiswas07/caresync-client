import type { Metadata } from "next";
import {
  AppointmentCta,
  BenefitsSection,
  DoctorSearch,
  FeaturedDoctorsSection,
  HeroSection,
  HowItWorksSection,
  SpecialtySection,
} from "@/components/home";
import { siteConfig } from "@/config/site";

const HOME_TITLE = "CareSync — Find the Right Doctor, Anytime, Anywhere";
const HOME_DESCRIPTION =
  "Connect with trusted healthcare professionals and book appointments easily with CareSync. Search doctors by name or specialty and explore care areas.";

export const metadata: Metadata = {
  title: { absolute: HOME_TITLE },
  description: HOME_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    siteName: siteConfig.name,
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
  },
};

/**
 * CareSync public homepage (`/`).
 *
 * Mostly Server Components; only the doctor search form, specialty grid and
 * featured doctors list are Client Components because they need interactivity
 * or load public API data after the static shell renders.
 */
export default function HomePage() {
  return (
    <>
      <HeroSection />
      <DoctorSearch />
      <SpecialtySection />
      <FeaturedDoctorsSection />
      <HowItWorksSection />
      <BenefitsSection />
      <AppointmentCta />
    </>
  );
}
