import { ROUTES } from "@/constants/routes";

/**
 * Custom event dispatched after an in-place change to the homepage fragment.
 * `history.pushState` does not fire `hashchange`, so `useHash` listens to this
 * event as well.
 */
export const HASH_CHANGE_EVENT = "caresync:hashchange";

/** True for homepage section links such as `/#specialties` or `#specialties`. */
export function isHashHref(href: string): boolean {
  return href.startsWith("#") || href.startsWith(`${ROUTES.home}#`);
}

/**
 * Returns the visitor to the top of the homepage without a page reload when a
 * section fragment is active or the page is scrolled.
 *
 * - Clears an active `/#section` fragment with `history.pushState` and notifies
 *   hash subscribers, keeping the URL, scroll position, and active navigation
 *   item in sync.
 * - Smoothly scrolls back to the top when the visitor is already on `/`.
 *
 * Returns `true` when the click was handled (the caller should prevent the
 * default link navigation). On any other page it returns `false` so the link
 * navigates normally.
 */
export function returnHomeFromCurrentPage(pathname: string | null, hash: string): boolean {
  if (pathname !== ROUTES.home) {
    return false;
  }

  const hasFragment = hash.length > 0;
  if (!hasFragment && window.scrollY <= 0) {
    return false;
  }

  if (hasFragment) {
    const { pathname: currentPath, search } = window.location;
    window.history.pushState(null, "", `${currentPath}${search}`);
    window.dispatchEvent(new Event(HASH_CHANGE_EVENT));
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
  return true;
}
