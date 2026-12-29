import { HeartPulse } from "lucide-react";
import { Spinner } from "@/components/feedback/spinner";
import { Skeleton } from "@/components/ui/skeleton";

/** Global route loading UI (shown while a route segment streams in). */
export default function Loading() {
  return (
    <main
      id="main-content"
      className="flex min-h-dvh items-center justify-center bg-background px-5 py-16"
    >
      <div className="flex w-full max-w-sm flex-col items-center gap-6 text-center">
        <div
          className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm shadow-primary/25"
          aria-hidden="true"
        >
          <HeartPulse className="size-6" />
        </div>

        <div className="space-y-1.5">
          <p className="font-heading text-lg font-semibold tracking-tight text-foreground">
            Preparing your CareSync experience…
          </p>
          <p className="text-sm text-muted-foreground">Loading the page. This only takes a moment.</p>
        </div>

        <Spinner className="size-6" label="Loading page" />

        <div className="w-full space-y-2.5 pt-1" aria-hidden="true">
          <Skeleton className="mx-auto h-3.5 w-3/4 rounded-full" />
          <Skeleton className="mx-auto h-3.5 w-1/2 rounded-full" />
          <Skeleton className="mx-auto h-3.5 w-2/3 rounded-full" />
        </div>
      </div>
    </main>
  );
}
