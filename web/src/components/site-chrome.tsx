import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

const NAV_ITEMS = [
  { to: "/", label: "Today" },
  { to: "/timeline", label: "Timeline" },
  { to: "/tools", label: "Tools" },
  { to: "/settings", label: "Settings" },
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
  return (
    <header className="mx-auto flex w-full max-w-[680px] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 pt-6 pb-2 sm:px-8 sm:pt-10">
      <Link
        to="/"
        className="font-serif text-xl leading-none tracking-tight text-ink"
        aria-label="Sembilan home"
      >
        Sembilan
      </Link>
      {minimal ? null : (
        <nav aria-label="Main">
          <ul className="flex flex-wrap items-center gap-x-1">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  activeOptions={{ exact: item.to === "/" }}
                  activeProps={{ "aria-current": "page" }}
                  className="inline-flex min-h-11 items-center px-3 text-sm text-muted hover:text-ink aria-[current=page]:text-ink aria-[current=page]:underline aria-[current=page]:decoration-signal aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-[680px] px-5 pt-10 pb-8 text-xs text-muted sm:px-8">
      <p>Sembilan is a private measure of nine months. Not medical advice.</p>
    </footer>
  );
}
