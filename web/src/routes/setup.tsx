import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";

import { DueDateForm } from "@/components/due-date-form";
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
    <section className="mx-auto max-w-lg py-8 sm:py-12">
      <p className="text-xs tracking-[0.16em] text-muted uppercase">One question</p>
      <h1 className="mt-2 font-serif text-4xl text-ink">When is the baby due?</h1>
      <p className="mt-3 text-muted">
        One date is enough to start the measure. You can change it later in settings.
      </p>

      <div className="mt-8">
        <DueDateForm
          submitLabel="Start the measure"
          onSaved={() => {
            void navigate({ to: "/" });
          }}
        />
      </div>

      {state.data === undefined ? null : (
        <p className="mt-6 text-xs text-muted">
          Today is {state.data.today} in {state.data.timezone}.
        </p>
      )}
    </section>
  );
}
