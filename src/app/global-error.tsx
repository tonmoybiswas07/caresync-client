"use client";

import { HeartPulse, RefreshCw } from "lucide-react";
import { fontHeading, fontSans } from "@/config/fonts";
import "./globals.css";

/**
 * Last-resort error boundary for failures in the root layout. It replaces the
 * root layout, so it renders its own <html>/<body> and loads global styles.
 */
export default function GlobalError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="en" className={`${fontSans.variable} ${fontHeading.variable}`}>
      <body className="flex min-h-dvh items-center justify-center bg-background px-5 py-16 font-sans text-foreground antialiased">
        <main
          id="main-content"
          className="flex w-full max-w-md flex-col items-center gap-4 text-center"
        >
          <span
            className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm shadow-primary/25"
            aria-hidden="true"
          >
            <HeartPulse className="size-6" />
          </span>
          <h1 className="font-heading text-2xl font-bold tracking-tight">
            CareSync hit an unexpected error
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            The application shell could not finish loading. Please try again — if the problem
            continues, reload the page.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            className="mt-2 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/25 transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
