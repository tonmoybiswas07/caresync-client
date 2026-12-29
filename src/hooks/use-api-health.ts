"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getApiErrorMessage } from "@/lib/api/errors";
import { getHealth, type HealthReport } from "@/services/health.service";

export type ApiHealthStatus = "idle" | "loading" | "success" | "error";

export interface UseApiHealthResult {
  status: ApiHealthStatus;
  data: HealthReport | null;
  errorMessage: string | null;
  /** Runs an on-demand health check, canceling any in-flight one first. */
  checkHealth: () => Promise<void>;
  /** Cancels any in-flight check and returns to the idle state. */
  reset: () => void;
}

/**
 * On-demand API health check. Nothing is fetched on mount, so it is safe for
 * statically prerendered pages and only runs when the user asks for it.
 */
export function useApiHealth(): UseApiHealthResult {
  const [status, setStatus] = useState<ApiHealthStatus>("idle");
  const [data, setData] = useState<HealthReport | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const checkHealth = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus("loading");
    setErrorMessage(null);

    try {
      const report = await getHealth(controller.signal);
      if (controller.signal.aborted) {
        return;
      }
      setData(report);
      setStatus("success");
    } catch (error) {
      if (controller.signal.aborted) {
        return;
      }
      setData(null);
      setErrorMessage(
        getApiErrorMessage(error, "Unable to reach the CareSync API. Please try again."),
      );
      setStatus("error");
    }
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStatus("idle");
    setData(null);
    setErrorMessage(null);
  }, []);

  return { status, data, errorMessage, checkHealth, reset };
}
