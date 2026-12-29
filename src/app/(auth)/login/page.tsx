import {
  CalendarCheck,
  HeartPulse,
  ShieldCheck,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import { LoginForm } from "./_components/login-form";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to your CareSync account to access your patient, operator, or administrator workspace.",
};

const highlights: readonly {
  icon: LucideIcon;
  title: string;
  description: string;
}[] = [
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

export default function LoginPage() {
  return (
    <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-border lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)]">
      <aside
        aria-label="About CareSync"
        className="relative isolate overflow-hidden bg-linear-to-br from-primary-strong via-primary-strong to-secondary px-6 py-5 text-primary-foreground sm:px-8 lg:flex lg:flex-col lg:justify-between lg:px-10 lg:py-12"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-20 -z-10 size-64 rounded-full bg-white/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-24 -z-10 size-72 rounded-full bg-secondary/30 blur-3xl"
        />

        <p className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25"
          >
            <HeartPulse className="size-5" />
          </span>
          <span className="font-heading text-xl font-bold tracking-tight">CareSync</span>
        </p>

        <div className="hidden lg:block">
          <p className="mt-10 max-w-sm font-heading text-3xl leading-tight font-bold tracking-tight text-balance">
            Telehealth and specialist care, all in sync.
          </p>
          <p className="mt-4 max-w-sm text-sm leading-6">
            Book consultations, keep track of appointments, and manage your care in one secure
            place.
          </p>
        </div>

        <ul className="mt-8 hidden gap-5 lg:grid">
          {highlights.map(({ icon: Icon, title, description }) => (
            <li key={title} className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/20"
              >
                <Icon className="size-4.5" />
              </span>
              <span>
                <span className="block text-sm font-semibold">{title}</span>
                <span className="mt-0.5 block text-sm leading-5">{description}</span>
              </span>
            </li>
          ))}
        </ul>
      </aside>

      <section
        aria-label="Sign in"
        className="flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-12 lg:px-12"
      >
        <LoginForm />
      </section>
    </div>
  );
}
