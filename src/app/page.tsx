import { Activity, HeartPulse } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

const apiBaseUrl = (
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000"
).replace(/\/+$/, "");
const healthCheckUrl = `${apiBaseUrl}/api/health`;

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center gap-2 px-6">
          <HeartPulse className="size-5" aria-hidden="true" />
          <span className="text-base font-semibold tracking-tight">CareSync</span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-start justify-center gap-6 px-6 py-24">
        <span className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground">
          <Activity className="size-3.5" aria-hidden="true" />
          Project foundation
        </span>

        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
          CareSync
        </h1>

        <p className="max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
          A clean starting point for the CareSync platform: a Next.js client and an Express API
          server, ready to grow one feature at a time.
        </p>

        <a
          className={buttonVariants({ variant: "outline", size: "lg" })}
          href={healthCheckUrl}
          target="_blank"
          rel="noreferrer"
        >
          <Activity data-icon="inline-start" aria-hidden="true" />
          Check API health
        </a>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-1 px-6 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>CareSync</span>
          <span>Next.js client · Express API</span>
        </div>
      </footer>
    </div>
  );
}
