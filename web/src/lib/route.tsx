// A tiny client-side router: two pages (/ and /logos) don't need a dependency.
import { useEffect, useState, type AnchorHTMLAttributes } from "react";

const NAV_EVENT = "atlaslogo:navigate";

const read = () => ({ path: window.location.pathname, search: window.location.search, hash: window.location.hash });

export function useLocation() {
  const [loc, setLoc] = useState(read);
  useEffect(() => {
    const on = () => setLoc(read());
    window.addEventListener("popstate", on);
    window.addEventListener(NAV_EVENT, on);
    return () => {
      window.removeEventListener("popstate", on);
      window.removeEventListener(NAV_EVENT, on);
    };
  }, []);
  return loc;
}

/** `replace` is for filter changes, so typing in search doesn't fill the back-button history. */
export function navigate(url: string, replace = false) {
  if (url === window.location.pathname + window.location.search + window.location.hash) return;
  window.history[replace ? "replaceState" : "pushState"](null, "", url);
  window.dispatchEvent(new Event(NAV_EVENT));
}

/** An <a> that navigates in-app for same-origin paths and behaves normally for new tabs and modified clicks. */
export function Link({ href, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return (
    <a
      {...rest}
      href={href}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rest.target === "_blank") return;
        if (!href.startsWith("/")) return;
        e.preventDefault();
        navigate(href);
      }}
    />
  );
}
