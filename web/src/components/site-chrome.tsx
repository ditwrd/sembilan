import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";

const NAV_ITEMS = [
  { to: "/", label: "Today" },
  { to: "/timeline", label: "Timeline" },
  { to: "/tools", label: "Tools" },
  { to: "/settings", label: "Settings" },
] as const;

const DEMO_NAV_ITEMS = [
  { to: "/demo", label: "Today" },
  { to: "/demo/timeline", label: "Timeline" },
  { to: "/tools", label: "Tools" },
] as const;

export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:min-h-11 focus:border focus:border-line focus:bg-surface focus:px-4 focus:py-3 focus:text-sm"
    >
      Skip to content
    </a>
  );
}

export function OfflineBanner() {
  const [offline, setOffline] = useState(() => !navigator.onLine);

  useEffect(() => {
    const markOffline = () => setOffline(true);
    const markOnline = () => setOffline(false);

    window.addEventListener("offline", markOffline);
    window.addEventListener("online", markOnline);

    return () => {
      window.removeEventListener("offline", markOffline);
      window.removeEventListener("online", markOnline);
    };
  }, []);

  if (!offline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-warning/40 bg-warning/10 px-5 py-2 text-center text-sm text-warning"
    >
      You are offline. The last loaded view stays readable.
    </div>
  );
}

export function SiteHeader({ minimal }: { minimal: boolean }) {
  const demo = useRouterState({ select: (state) => state.location.pathname.startsWith("/demo") });
  const items = demo ? DEMO_NAV_ITEMS : NAV_ITEMS;

  if (minimal) {
    return <header className="mx-auto w-full max-w-[720px] border-b border-line" />;
  }

  return (
    <header className="mx-auto flex w-full max-w-[720px] flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line px-5 pt-6 pb-3 sm:px-10 sm:pt-10">
      <Link
        to="/"
        className="type-title text-2xl leading-none text-foreground"
        aria-label="Sembilan home"
      >
        Sembilan
      </Link>
      <nav aria-label="Main">
        <ul className="-ml-1.5 flex flex-wrap items-center gap-x-0.5 sm:-ml-3 sm:gap-x-1">
          {items.map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                activeOptions={{ exact: item.to === "/" || item.to === "/demo" }}
                activeProps={{ "aria-current": "page" }}
                className="type-label inline-flex min-h-11 items-center px-1.5 sm:px-3 text-muted-foreground transition-colors hover:text-foreground hover:underline hover:underline-offset-4 focus-visible:underline focus-visible:underline-offset-4 aria-[current=page]:text-foreground aria-[current=page]:underline aria-[current=page]:decoration-current aria-[current=page]:underline-offset-[6px]"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="type-small mx-auto w-full max-w-[720px] px-5 pt-10 pb-8 text-muted-foreground sm:px-10">
      <p>Sembilan is a private measure of nine months. Not medical advice.</p>
    </footer>
  );
}
