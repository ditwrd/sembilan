import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";

import { TodayContent } from "./_authenticated.index";

export const Route = createFileRoute("/_authenticated/demo")({
  component: DemoPage,
});

const DEMO_NAV = [
  { to: "/demo", label: "Today" },
  { to: "/demo/timeline", label: "Timeline" },
  { to: "/demo/tools", label: "Tools" },
] as const;

function DemoPage() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const atToday = pathname === "/demo" || pathname === "/demo/";

  return (
    <div className="flex flex-col gap-8">
      <section className="-mx-5 border-y border-line bg-surface-sunk/60 py-3 sm:-mx-8">
        <div className="mx-auto flex w-full max-w-[720px] flex-wrap items-baseline gap-x-4 gap-y-1 px-5 sm:px-10">
          <p role="status" className="flex flex-wrap items-baseline gap-x-3">
            <span className="type-label text-signal">Demo</span>
            <span className="type-small text-muted-foreground">
              {" — sample data, nothing is saved."}
            </span>
          </p>
          <Link
            to="/setup"
            className="type-label ml-auto inline-flex min-h-11 shrink-0 items-center underline underline-offset-4 hover:text-foreground"
          >
            Use my real date
          </Link>
        </div>
      </section>

      <nav aria-label="Demo" className="-mx-5 border-b border-line sm:-mx-8">
        <ul className="mx-auto flex w-full max-w-[720px] flex-wrap items-center gap-x-6 px-5 sm:px-10">
          {DEMO_NAV.map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                activeOptions={{ exact: item.to === "/demo" }}
                activeProps={{ "aria-current": "page" }}
                className="type-label -mb-px inline-flex min-h-11 items-center border-b-2 border-transparent pb-2 text-muted-foreground hover:text-foreground aria-[current=page]:border-accent aria-[current=page]:text-foreground"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {atToday ? <TodayContent demo /> : <Outlet />}
    </div>
  );
}
