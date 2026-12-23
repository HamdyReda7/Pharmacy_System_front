import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

function scrollWindowToTop() {
  const html = document.documentElement;
  const previousScrollBehavior = html ? html.style.scrollBehavior : "";
  if (html) {
    html.style.scrollBehavior = "auto";
  }

  try {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  } catch {
    window.scrollTo(0, 0);
  }
  if (html) {
    html.scrollTop = 0;
  }
  if (document.body) {
    document.body.scrollTop = 0;
  }

  if (html) {
    html.style.scrollBehavior = previousScrollBehavior;
  }
}

/**
 * Centralized route-level scroll manager mounted once in RootLayout.
 * - Disables native browser `history.scrollRestoration` so back/forward never overrides route resets.
 * - Uses `useLayoutEffect` to scroll to top synchronously before paint when `pathname` changes
 *   (ignoring query param `search` changes).
 * - Confirms reset on the next animation frame to defeat any in-flight smooth-scroll animation
 *   or scroll-anchoring shift from the previous page.
 * - Preserves smooth in-page anchor navigation when `hash` is present (e.g. `#contact`, `#footer`).
 */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const prevPathnameRef = useRef(pathname);

  useEffect(() => {
    if (typeof window === "undefined" || !("scrollRestoration" in window.history)) {
      return undefined;
    }
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => {
      window.history.scrollRestoration = previous;
    };
  }, []);

  useLayoutEffect(() => {
    const pathnameChanged = prevPathnameRef.current !== pathname;
    prevPathnameRef.current = pathname;

    if (hash) {
      let rawId = hash.slice(1);
      try {
        rawId = decodeURIComponent(rawId);
      } catch {
        // Keep raw hash id if malformed URI encoding
      }

      if (!rawId) return undefined;

      const scrollToHash = () => {
        const target = document.getElementById(rawId);
        if (target) {
          target.scrollIntoView({ behavior: "smooth" });
          return true;
        }
        return false;
      };

      if (!scrollToHash()) {
        const timer = setTimeout(scrollToHash, 120);
        return () => clearTimeout(timer);
      }
      return undefined;
    }

    if (pathnameChanged) {
      scrollWindowToTop();
      const rafId = window.requestAnimationFrame(() => {
        if (window.scrollY !== 0) {
          scrollWindowToTop();
        }
      });
      return () => window.cancelAnimationFrame(rafId);
    }
    return undefined;
  }, [pathname, hash]);

  return null;
}
