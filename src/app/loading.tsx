import { LoadingSkeleton } from "@/components/feedback/loading-skeleton";
import { LoadingSpinner } from "@/components/feedback/loading-spinner";
import { HeartPulse } from "lucide-react";

/** Global route loading UI (shown while a route segment streams in). */
export default function Loading() {
  return (
    <main
      id="main-content"
      className="flex min-h-dvh items-center justify-center bg-background px-4 py-16"
    >
      <div className="flex w-full max-w-sm flex-col items-center gap-6 text-center">
        <div
          className="flex size-12 items-center justify-center rounded-2xl bg-primary-strong text-primary-foreground shadow-sm"
          aria-hidden="true"
        >
          <HeartPulse className="size-6" />
        </div>

        <div className="space-y-1.5">
          <p className="font-heading text-lg font-semibold tracking-tight text-foreground">
            Preparing your CareSync experience…
          </p>
          <p className="text-sm text-muted-foreground">
            Loading the page. This only takes a moment.
          </p>
        </div>

        <LoadingSpinner label="Loading page" />

        <LoadingSkeleton variant="text" count={3} label="Loading page content" className="pt-1" />
      </div>
    </main>
  );
}
