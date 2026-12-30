"use client";

import { useSyncExternalStore } from "react";
import { HASH_CHANGE_EVENT } from "@/lib/home-navigation";

function subscribeToHash(onStoreChange: () => void): () => void {
  // `hashchange` covers native anchor clicks and back/forward; `popstate`
  // covers history traversal; `HASH_CHANGE_EVENT` covers in-place fragment
  // resets performed with `history.pushState`.
  window.addEventListener("hashchange", onStoreChange);
  window.addEventListener("popstate", onStoreChange);
  window.addEventListener(HASH_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("hashchange", onStoreChange);
    window.removeEventListener("popstate", onStoreChange);
    window.removeEventListener(HASH_CHANGE_EVENT, onStoreChange);
  };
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
