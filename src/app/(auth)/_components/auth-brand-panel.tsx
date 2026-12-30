import { HeartPulse, type LucideIcon } from "lucide-react";

export interface AuthBrandHighlight {
  icon: LucideIcon;
  title: string;
  description: string;
}

export interface AuthBrandPanelProps {
  heading: string;
  description: string;
  highlights: readonly AuthBrandHighlight[];
}

/**
 * CareSync brand panel shared by the login and registration cards.
 * Renders as a compact branded strip on mobile and a full gradient aside on
 * large screens, where the heading and highlights become visible.
 */
export function AuthBrandPanel({ heading, description, highlights }: AuthBrandPanelProps) {
  return (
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
          {heading}
        </p>
        <p className="mt-4 max-w-sm text-sm leading-6">{description}</p>
      </div>

      <ul className="mt-8 hidden gap-5 lg:grid">
        {highlights.map(({ icon: Icon, title, description: itemDescription }) => (
          <li key={title} className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/20"
            >
              <Icon className="size-4.5" />
            </span>
            <span>
              <span className="block text-sm font-semibold">{title}</span>
              <span className="mt-0.5 block text-sm leading-5">{itemDescription}</span>
            </span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
