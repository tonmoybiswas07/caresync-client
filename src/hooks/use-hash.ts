"use client";

import { useSyncExternalStore } from "react";

function subscribeToHash(onStoreChange: () => void): () => void {
  window.addEventListener("hashchange", onStoreChange);
  return () => window.removeEventListener("hashchange", onStoreChange);
}

function getHashSnapshot(): string {
  return window.location.hash;
}

function getServerHashSnapshot(): string {
  // The server cannot know the fragment; the client value is synced on hydration.
  return "";
}

/**
 * Reads `window.location.hash` (including the leading `#`) and re-renders when
 * it changes. Used by navigation to reflect the active homepage section.
 */
export function useHash(): string {
  return useSyncExternalStore(subscribeToHash, getHashSnapshot, getServerHashSnapshot);
}
