import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";

import { DueDateForm } from "@/components/due-date-form";
import { formatDate } from "@/lib/dates";
import { sessionQueryOptions, stateQueryOptions, useAppState } from "@/lib/queries";

export const Route = createFileRoute("/setup")({
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQueryOptions());

    if (!session.authenticated) {
      throw redirect({ to: "/login" });
    }

    const state = await context.queryClient.ensureQueryData(stateQueryOptions());

    if (state.settings !== null) {
      throw redirect({ to: "/" });
    }
  },
  component: SetupPage,
});

function SetupPage() {
  const navigate = useNavigate();
  const state = useAppState();

  return (
    <section className="mx-auto flex w-full max-w-[720px] flex-1 flex-col justify-center px-5 sm:px-10">
      <div className="grid gap-8 sm:grid-cols-[minmax(0,1fr)_360px] sm:gap-16">
        <div className="min-w-0">
          <h1 className="type-display text-foreground">When is the baby due?</h1>
          <p className="mt-4 type-small max-w-[34ch] text-muted-foreground">
            One date is enough to start the measure. You can change it later in settings.
          </p>
        </div>

        <div className="min-w-0 sm:pt-2">
          <DueDateForm
            submitLabel="Start the measure"
            onSaved={() => {
              void navigate({ to: "/" });
            }}
          />

          <p className="mt-6 type-small">
            <Link
              to="/demo"
              className="inline-flex min-h-11 items-center text-muted-foreground underline decoration-line underline-offset-4 hover:text-foreground hover:decoration-signal"
            >
              Preview with sample data
            </Link>
          </p>

          {state.data === undefined ? null : (
            <p className="mt-6 type-small text-muted-foreground">
              Today is {formatDate(state.data.today)} in {state.data.timezone}.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
