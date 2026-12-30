"use client";

import { useSyncExternalStore } from "react";

/** No-op subscription: hydration state only changes once, from server to client. */
function subscribe(): () => void {
  return () => {};
}

function getClientSnapshot(): boolean {
  return true;
}

function getServerSnapshot(): boolean {
  return false;
}

/**
 * Returns `false` while rendering on the server and during hydration, then
 * `true` once the client has taken over.
 *
 * Use this to defer pathname-dependent UI (such as active navigation items)
 * until after hydration. Static prerendering — notably the shared 404 page —
 * cannot know the URL the browser will hydrate on, so rendering an active item
 * on the client's first pass would cause a hydration mismatch.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}
