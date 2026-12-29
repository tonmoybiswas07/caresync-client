"use client";

import { House, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { ErrorState } from "@/components/feedback/error-state";
import { ResponsiveContainer } from "@/components/shared/responsive-container";
import { Button, buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

/**
 * Global route error boundary. In Next.js 16 the recovery callback is `retry`,
 * which re-fetches and re-renders the failed segment.
 */
export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Only the opaque digest is logged: server error messages can contain sensitive details.
    if (error && typeof error === "object" && "digest" in error) {
      const digest = (error as { digest?: unknown }).digest;
      if (typeof digest === "string" && digest.length > 0) {
        console.error(`[caresync] Route error digest: ${digest}`);
      }
    }
  }, [error]);

  return (
    <main
      id="main-content"
      className="flex min-h-dvh items-center justify-center bg-background px-4 py-16"
    >
      <ResponsiveContainer size="narrow" className="rounded-xl bg-card px-4 py-6 shadow-card ring-1 ring-border sm:px-8">
        <ErrorState
          title="Something went wrong"
          description="An unexpected error interrupted this page. Try again, or head back to the CareSync home page if the problem continues."
          action={
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button type="button" size="lg" onClick={() => retry()}>
                <RefreshCw className="size-4" aria-hidden="true" />
                Try again
              </Button>
              <Link href={ROUTES.home} className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
                <House className="size-4" aria-hidden="true" />
                Back to home
              </Link>
            </div>
          }
        />
      </ResponsiveContainer>
    </main>
  );
}
