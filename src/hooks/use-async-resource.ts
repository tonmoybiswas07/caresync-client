"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api/errors";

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

const INITIAL_STATE: AsyncResourceState<never> = {
  status: "loading",
  data: null,
  errorMessage: null,
};

const DEFAULT_ERROR_MESSAGE =
  "Something went wrong while loading this section. Please try again.";
const NETWORK_ERROR_MESSAGE =
  "We couldn't reach CareSync. Check your internet connection and try again.";
const SERVER_ERROR_MESSAGE =
  "CareSync is having trouble loading this right now. Please try again in a moment.";

/**
 * Visitor-friendly message for public sections. Low-level API copy (which
 * mentions servers and request codes) is only appropriate for internal tools,
 * so network/timeout and server failures are translated here.
 */
function getSectionErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.kind === "network" || error.kind === "timeout") {
      return NETWORK_ERROR_MESSAGE;
    }
    if (error.kind === "server") {
      return SERVER_ERROR_MESSAGE;
    }
  }
  return DEFAULT_ERROR_MESSAGE;
}

/**
 * Runs a public, abortable data loader on mount and exposes a retry action.
 *
 * - Starts in `loading` and only calls `setState` asynchronously from the
 *   request callbacks, so it is safe for statically prerendered pages and does
 *   not fetch during the server build.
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
  const [state, setState] = useState<AsyncResourceState<T>>(INITIAL_STATE);
  const [reloadToken, setReloadToken] = useState(0);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    requestIdRef.current += 1;
    const requestId = requestIdRef.current;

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
          errorMessage: getSectionErrorMessage(error),
        });
      },
    );

    return () => {
      controller.abort();
    };
  }, [loader, reloadToken]);

  const reload = useCallback(() => {
    setState(INITIAL_STATE);
    setReloadToken((token) => token + 1);
  }, []);

  return { ...state, reload };
}
