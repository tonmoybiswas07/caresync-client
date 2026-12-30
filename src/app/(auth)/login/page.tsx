import { CalendarCheck, ShieldCheck, Stethoscope } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { AUTH_QUERY_PARAMS } from "@/constants/routes";
import { AuthBrandPanel, type AuthBrandHighlight } from "../_components/auth-brand-panel";
import { LoginForm } from "./_components/login-form";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to your CareSync account to access your patient, operator, or administrator workspace.",
};

const highlights: readonly AuthBrandHighlight[] = [
  {
    icon: Stethoscope,
    title: "Verified specialists",
    description: "Connect with credentialed doctors across care specialties.",
  },
  {
    icon: CalendarCheck,
    title: "One place for your care",
    description: "Book visits and keep appointments and prescriptions organized.",
  },
  {
    icon: ShieldCheck,
    title: "Role-based access",
    description: "Patients, operators, and administrators each get a tailored workspace.",
  },
];

interface LoginPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

/**
 * Reads the post-registration flag at request time. Kept inside a Suspense
 * boundary because `searchParams` is runtime data under Cache Components.
 */
async function LoginFormWithNotice({ searchParams }: Pick<LoginPageProps, "searchParams">) {
  const params = await searchParams;
  const registered = params[AUTH_QUERY_PARAMS.registered];
  const nextParam = params[AUTH_QUERY_PARAMS.next];

  return (
    <LoginForm
      registrationSuccess={registered === AUTH_QUERY_PARAMS.registeredValue}
      returnTo={typeof nextParam === "string" ? nextParam : null}
    />
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-border lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)]">
      <AuthBrandPanel
        heading="Telehealth and specialist care, all in sync."
        description="Book consultations, keep track of appointments, and manage your care in one secure place."
        highlights={highlights}
      />

      <section
        aria-label="Sign in"
        className="flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-12 lg:px-12"
      >
        <Suspense fallback={<LoginForm />}>
          <LoginFormWithNotice searchParams={searchParams} />
        </Suspense>
      </section>
    </div>
  );
}
