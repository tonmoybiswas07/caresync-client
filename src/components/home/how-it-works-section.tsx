import { CalendarCheck, Search, Video, type LucideIcon } from "lucide-react";
import { ResponsiveContainer } from "@/components/shared/responsive-container";
import { SectionHeading } from "@/components/shared/section-heading";
import { Card } from "@/components/ui/card";
import { HOME_SECTION_IDS } from "@/constants/navigation";
import { TYPOGRAPHY } from "@/constants/typography";
import { cn } from "@/lib/utils";

interface HowItWorksStep {
  step: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

const steps: readonly HowItWorksStep[] = [
  {
    step: "Step 1",
    title: "Find a Doctor",
    description:
      "Search by doctor name or specialty, then compare qualifications, experience, and consultation fees.",
    icon: Search,
  },
  {
    step: "Step 2",
    title: "Book an Appointment",
    description:
      "Choose an available consultation slot that suits your schedule and confirm your booking.",
    icon: CalendarCheck,
  },
  {
    step: "Step 3",
    title: "Connect with Your Doctor",
    description:
      "Meet your doctor at the scheduled time and keep track of prescriptions and follow-ups in your portal.",
    icon: Video,
  },
];

/** Homepage "How It Works" section: three consistent, numbered steps. */
export function HowItWorksSection() {
  return (
    <section
      id={HOME_SECTION_IDS.howItWorks}
      aria-labelledby="how-it-works-heading"
      className="scroll-mt-20 bg-background py-14 sm:py-16"
    >
      <ResponsiveContainer>
        <SectionHeading
          id="how-it-works-heading"
          size="lg"
          eyebrow="How it works"
          title="Care in three simple steps"
          description="From finding a specialist to meeting them, CareSync keeps every step clear and straightforward."
          className="max-w-2xl"
        />

        <ol className="mt-8 grid gap-4 md:grid-cols-3 lg:gap-6">
          {steps.map((step, index) => {
            const Icon = step.icon;

            return (
              <li key={step.title} className="h-full">
                <Card className="h-full gap-0 py-0">
                  <div className="flex h-full flex-col gap-4 p-6">
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary-strong"
                        aria-hidden="true"
                      >
                        <Icon className="size-6" />
                      </span>
                      <span
                        aria-hidden="true"
                        className="rounded-full bg-secondary-subtle px-2.5 py-1 text-xs font-semibold text-secondary-subtle-foreground"
                      >
                        {step.step}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <h3 className={cn(TYPOGRAPHY.cardTitle, "text-lg")}>
                        <span className="sr-only">{`Step ${index + 1}: `}</span>
                        {step.title}
                      </h3>
                      <p className="text-sm leading-6 text-muted-foreground">{step.description}</p>
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ol>
      </ResponsiveContainer>
    </section>
  );
}
