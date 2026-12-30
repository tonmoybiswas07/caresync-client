"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, getApiErrorMessage } from "@/lib/api/errors";

export type AsyncResourceStatus = "loading" | "success" | "error";

interface AsyncResourceState<T> {
  status: AsyncResourceStatus;
  data: T | null;
  errorMessage: string | null;
}

export interface UseAsyncResourceResult<T> {
  status: AsyncResourceStatus;
  data: T | null;
  errorMessage: string | null;
  /** Re-runs the loader, returning to the loading state first (retry action). */
  reload: () => void;
}

const DEFAULT_ERROR_MESSAGE =
  "Something went wrong while loading this section. Please try again.";

/**
 * Runs a public, abortable data loader on mount and exposes a retry action.
 *
 * - Starts in `loading` and only calls `setState` asynchronously, so it is safe
 *   for statically prerendered pages and does not fetch during the server build.
 * - Aborts the in-flight request on unmount or before a new run, and ignores
 *   stale responses so a slow earlier request can never overwrite a newer one.
 * - `loader` must be a stable function (e.g. declared at module scope);
 *   changing its identity starts a new request.
 *
 * Used for homepage sections that depend on the public doctor and department
 * APIs, keeping each section's loading, empty and error states independent.
 */
export function useAsyncResource<T>(
  loader: (signal: AbortSignal) => Promise<T>,
): UseAsyncResourceResult<T> {
  const [state, setState] = useState<AsyncResourceState<T>>({
    status: "loading",
    data: null,
    errorMessage: null,
  });
  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback(
    (showLoading: boolean) => {
      abortRef.current?.abort();

      const controller = new AbortController();
      abortRef.current = controller;
      requestIdRef.current += 1;
      const requestId = requestIdRef.current;

      if (showLoading) {
        setState({ status: "loading", data: null, errorMessage: null });
      }

      loader(controller.signal).then(
        (data) => {
          if (controller.signal.aborted || requestIdRef.current !== requestId) {
            return;
          }
          setState({ status: "success", data, errorMessage: null });
        },
        (error: unknown) => {
          if (controller.signal.aborted || requestIdRef.current !== requestId) {
            return;
          }
          // Canceled requests (unmount or superseded by a reload) are not errors.
          if (error instanceof ApiError && error.kind === "canceled") {
            return;
          }
          setState({
            status: "error",
            data: null,
            errorMessage: getApiErrorMessage(error, DEFAULT_ERROR_MESSAGE),
          });
        },
      );
    },
    [loader],
  );

  useEffect(() => {
    // Initial load: state already starts as `loading`, so no synchronous update.
    load(false);
    return () => {
      abortRef.current?.abort();
    };
  }, [load]);

  const reload = useCallback(() => {
    load(true);
  }, [load]);

  return { ...state, reload };
}
