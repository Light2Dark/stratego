import { useCallback, useEffect, useState } from "react";

export type Route = "/" | "/setup" | "/game";

export function parseRoute(pathname: string): Route {
  if (pathname === "/setup" || pathname === "/game") return pathname;
  return "/";
}

export function useRoute() {
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  const navigate = useCallback((to: Route, options?: { replace?: boolean }) => {
    if (window.location.pathname !== to) {
      if (options?.replace) window.history.replaceState(null, "", to);
      else window.history.pushState(null, "", to);
    }
    setPathname(to);
  }, []);

  return { pathname, route: parseRoute(pathname), navigate };
}
