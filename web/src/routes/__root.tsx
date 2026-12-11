import { createRootRouteWithContext, Outlet, useRouterState } from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";

import { NotFoundContent } from "@/components/not-found";
import { OfflineBanner, SiteFooter, SiteHeader, SkipLink } from "@/components/site-chrome";
import { Toaster } from "@/components/ui/toast";
import { sessionQueryOptions } from "@/lib/queries";

export type RouterContext = {
  queryClient: QueryClient;
};

export const Route = createRootRouteWithContext<RouterContext>()({
  beforeLoad: async ({ context }) => {
    await context.queryClient.ensureQueryData(sessionQueryOptions());
  },
  component: RootLayout,
  notFoundComponent: NotFoundContent,
});

function RootLayout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const minimal = pathname === "/login" || pathname === "/setup";

  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <OfflineBanner />
      <SiteHeader minimal={minimal} />
      <main id="main" className="mx-auto w-full max-w-[680px] flex-1 px-5 py-8 sm:px-8 sm:py-12">
        <div key={pathname} className="route-enter">
          <Outlet />
        </div>
      </main>
      <SiteFooter />
      <Toaster />
    </div>
  );
}
