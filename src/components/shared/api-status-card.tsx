"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CircleAlert, CircleCheck, Database, RefreshCw, Server } from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Spinner } from "@/components/feedback/spinner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { env } from "@/config/env";
import { useApiHealth } from "@/hooks/use-api-health";
import { cn } from "@/lib/utils";

/** Subtle state-change transition; Framer Motion strips transforms when reduced motion is preferred. */
const stateMotion = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: 0.18, ease: "easeOut" as const },
};

function formatUptime(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds));
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `${minutes}m ${seconds % 60}s`;
  }
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}

/**
 * Demonstrates the centralized API client with an on-demand call to
 * `GET /health`. It never runs automatically during prerendering or on mount.
 */
export function ApiStatusCard({ className }: { className?: string }) {
  const { status, data, errorMessage, checkHealth } = useApiHealth();
  const isLoading = status === "loading";

  return (
    <Card
      className={cn(
        "gap-5 rounded-2xl border-0 py-5 shadow-lg shadow-primary/5 ring-1 ring-border/80 backdrop-blur",
        className,
      )}
    >
      <CardHeader className="gap-1.5">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <span
            className="flex size-7 items-center justify-center rounded-lg bg-accent text-primary"
            aria-hidden="true"
          >
            <Server className="size-4" />
          </span>
          Backend connection
        </CardTitle>
        <CardDescription>On-demand check of the CareSync API health endpoint.</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/70 px-3 py-2">
          <span className="text-xs font-semibold tracking-wide text-muted-foreground">GET</span>
          <code className="min-w-0 break-all font-mono text-xs text-foreground/80">
            {env.apiBaseUrl}/health
          </code>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            onClick={() => void checkHealth()}
            disabled={isLoading}
            className="h-9 rounded-lg px-3.5"
          >
            {isLoading ? (
              <Spinner label="" className="size-4 text-current" />
            ) : (
              <RefreshCw className="size-4" aria-hidden="true" />
            )}
            {isLoading ? "Checking…" : status === "idle" ? "Check connection" : "Check again"}
          </Button>
          <p className="text-xs text-muted-foreground" role="status" aria-live="polite">
            {status === "idle" && "No request sent yet."}
            {status === "loading" && "Contacting the API…"}
            {status === "success" && "API responded successfully."}
            {status === "error" && "The check did not succeed."}
          </p>
        </div>

        <div className="min-h-36">
          <AnimatePresence mode="wait" initial={false}>
            {status === "idle" ? (
              <motion.div key="idle" {...stateMotion}>
                <div className="rounded-xl border border-dashed border-border bg-muted/30">
                  <EmptyState
                    icon={Server}
                    title="No check run yet"
                    description="Start the Express server on port 5001, then check the connection. Nothing is requested until you press the button."
                  />
                </div>
              </motion.div>
            ) : null}

            {status === "loading" ? (
              <motion.div
                key="loading"
                {...stateMotion}
                className="space-y-3 rounded-xl border border-border/70 bg-muted/30 p-4"
                aria-hidden="true"
              >
                <Skeleton className="h-4 w-2/5 rounded-full" />
                <Skeleton className="h-4 w-4/5 rounded-full" />
                <Skeleton className="h-4 w-3/5 rounded-full" />
              </motion.div>
            ) : null}

            {status === "success" && data ? (
              <motion.div
                key="success"
                {...stateMotion}
                className="rounded-xl border border-primary/15 bg-accent/35 p-4"
              >
                <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                  <CircleCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  CareSync API is {data.status === "ok" ? "healthy" : "degraded"}
                </p>
                <dl className="grid gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-muted-foreground">Service</dt>
                    <dd className="mt-0.5 font-medium text-foreground">{data.service}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Database</dt>
                    <dd className="mt-0.5 inline-flex items-center gap-1.5 font-medium capitalize text-foreground">
                      <Database className="size-3.5 text-primary" aria-hidden="true" />
                      {data.database}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Uptime</dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {formatUptime(data.uptimeSeconds)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Status</dt>
                    <dd className="mt-0.5 font-medium capitalize text-foreground">{data.status}</dd>
                  </div>
                </dl>
              </motion.div>
            ) : null}

            {status === "error" && errorMessage ? (
              <motion.div
                key="error"
                {...stateMotion}
                className="rounded-xl border border-destructive/20 bg-destructive/5"
              >
                <ErrorState
                  icon={CircleAlert}
                  title="Could not reach the API"
                  description={errorMessage}
                  className="py-6"
                />
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </CardContent>
    </Card>
  );
}
