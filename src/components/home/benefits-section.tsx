import {
  ArrowRight,
  CalendarPlus,
  ClipboardList,
  LockKeyhole,
  MonitorSmartphone,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { ResponsiveContainer } from "@/components/shared/responsive-container";
import { SectionHeading } from "@/components/shared/section-heading";
import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { TYPOGRAPHY } from "@/constants/typography";
import { cn } from "@/lib/utils";

interface Benefit {
  title: string;
  description: string;
  icon: LucideIcon;
}

/** Benefit copy describes only implemented platform capabilities. */
const benefits: readonly Benefit[] = [
  {
    title: "Easy Appointment Booking",
    description:
      "Search for a doctor and book an available consultation slot in a few straightforward steps.",
    icon: CalendarPlus,
  },
  {
    title: "Convenient Healthcare Access",
    description:
      "Find specialists across care areas and connect with them from wherever you are.",
    icon: MonitorSmartphone,
  },
  {
    title: "Simple Booking Management",
    description:
      "Keep upcoming appointments, prescriptions, and follow-ups organised in one patient portal.",
    icon: ClipboardList,
  },
  {
    title: "Secure Account Access",
    description:
      "Your bookings and care details sit behind your own password-protected CareSync account.",
    icon: LockKeyhole,
  },
];

/** Homepage "Why choose CareSync" section: intro column beside four benefits. */
export function BenefitsSection() {
  return (
    <section
      aria-labelledby="benefits-heading"
      className="border-y border-border bg-card py-14 sm:py-16"
    >
      <ResponsiveContainer className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-start lg:gap-12">
        <div className="space-y-6">
          <SectionHeading
            id="benefits-heading"
            size="lg"
            eyebrow="Why choose CareSync"
            title="A calmer way to manage your care"
            description="CareSync brings doctor discovery, appointment booking, and your care details together in one place, so less time goes into coordinating your health."
          />
          <Link
            href={ROUTES.doctors}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            Find Doctors
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2">
          {benefits.map((benefit) => {
            const Icon = benefit.icon;

            return (
              <li
                key={benefit.title}
                className="rounded-2xl bg-background p-5 ring-1 ring-border"
              >
                <span
                  className="flex size-11 items-center justify-center rounded-xl bg-card text-primary-strong shadow-xs ring-1 ring-border"
                  aria-hidden="true"
                >
                  <Icon className="size-5" />
                </span>
                <h3 className={cn(TYPOGRAPHY.cardTitle, "mt-4")}>{benefit.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                  {benefit.description}
                </p>
              </li>
            );
          })}
        </ul>
      </ResponsiveContainer>
    </section>
  );
}
