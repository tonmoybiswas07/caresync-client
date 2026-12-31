"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api/errors";

export type AsyncResourceStatus = "loading" | "success" | "error";

interface AsyncResourceData<T> {
  status: AsyncResourceStatus;
  data: T | null;
  errorMessage: string | null;
}

interface AsyncResourceState<T> extends AsyncResourceData<T> {
  /** `resetKey` of the request that produced this state (`null` when unused). */
  key: string | null;
}

export interface UseAsyncResourceResult<T> {
  status: AsyncResourceStatus;
  data: T | null;
  errorMessage: string | null;
  /** Re-runs the loader, returning to the loading state first (retry action). */
  reload: () => void;
}

export interface UseAsyncResourceOptions {
  /**
   * Identifies the current request parameters (for example a serialized
   * filter query). When it changes, the hook immediately reports `loading`
   * instead of exposing data fetched for the previous key, and responses from
   * earlier keys can never overwrite the current one.
   *
   * Provide a new key whenever `loader` starts representing a different
   * resource. Omit it for one-off sections whose loader never changes.
   */
  resetKey?: string | number;
}

const INITIAL_DATA: AsyncResourceData<never> = {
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
 *   request callbacks (or from the event-handler retry), so it is safe for
 *   statically prerendered pages and does not fetch during the server build.
 * - Aborts the in-flight request on unmount or before a new run, and ignores
 *   stale responses so a slow earlier request can never overwrite a newer one.
 * - `loader` must be a stable function (e.g. declared at module scope or
 *   wrapped in `useCallback`); changing its identity starts a new request.
 * - Pass `resetKey` when the loader depends on changing parameters: a new key
 *   presents the loading state in the same render and drops earlier results.
 */
export function useAsyncResource<T>(
  loader: (signal: AbortSignal) => Promise<T>,
  options: UseAsyncResourceOptions = {},
): UseAsyncResourceResult<T> {
  const resourceKey = options.resetKey === undefined ? null : String(options.resetKey);
  const [state, setState] = useState<AsyncResourceState<T>>(() => ({
    key: resourceKey,
    ...INITIAL_DATA,
  }));
  const [reloadToken, setReloadToken] = useState(0);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    requestIdRef.current += 1;
    const requestId = requestIdRef.current;
    const requestKey = resourceKey;

    loader(controller.signal).then(
      (data) => {
        if (controller.signal.aborted || requestIdRef.current !== requestId) {
          return;
        }
        setState({ key: requestKey, status: "success", data, errorMessage: null });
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
          key: requestKey,
          status: "error",
          data: null,
          errorMessage: getSectionErrorMessage(error),
        });
      },
    );

    return () => {
      controller.abort();
    };
  }, [loader, reloadToken, resourceKey]);

  const reload = useCallback(() => {
    setState((previous) => ({
      key: previous.key,
      status: "loading",
      data: null,
      errorMessage: null,
    }));
    setReloadToken((token) => token + 1);
  }, []);

  // A new resetKey derived during render presents loading immediately, before
  // the effect that starts the new request runs.
  const isCurrentResource = resourceKey === null || state.key === resourceKey;
  const visibleState: AsyncResourceData<T> = isCurrentResource
    ? {
        status: state.status,
        data: state.data,
        errorMessage: state.errorMessage,
      }
    : INITIAL_DATA;

  return { ...visibleState, reload };
}
