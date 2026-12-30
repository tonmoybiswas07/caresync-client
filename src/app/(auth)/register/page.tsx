import { CalendarCheck, ClipboardList, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { AuthBrandPanel, type AuthBrandHighlight } from "../_components/auth-brand-panel";
import { RegisterForm } from "./_components/register-form";

export const metadata: Metadata = {
  title: "Create patient account",
  description:
    "Register for a CareSync patient account to book telehealth appointments with verified specialists.",
};

const highlights: readonly AuthBrandHighlight[] = [
  {
    icon: ShieldCheck,
    title: "Private by design",
    description: "Passwords are securely hashed on the server and never stored in plain text.",
  },
  {
    icon: CalendarCheck,
    title: "Care that fits your schedule",
    description: "Book telehealth visits with verified specialists when it suits you.",
  },
  {
    icon: ClipboardList,
    title: "Your care in one place",
    description: "Keep appointments, prescriptions, and follow-ups organized in your patient portal.",
  },
];

export default function RegisterPage() {
  return (
    <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-border lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)]">
      <AuthBrandPanel
        heading="Your health, in sync from the first visit."
        description="Create a patient account to book consultations with verified specialists and keep track of your care in one secure place."
        highlights={highlights}
      />

      <section
        aria-label="Create patient account"
        className="flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-12 lg:px-12"
      >
        <RegisterForm />
      </section>
    </div>
  );
}
