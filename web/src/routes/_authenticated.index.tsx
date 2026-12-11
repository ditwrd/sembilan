import { createFileRoute, redirect } from "@tanstack/react-router";

import { MeasureStrip } from "@/components/measure-strip";
import { formatDate } from "@/lib/dates";
import { stateQueryOptions, useAppState } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/")({
  beforeLoad: async ({ context }) => {
    const state = await context.queryClient.ensureQueryData(stateQueryOptions());

    if (state.settings === null) {
      throw redirect({ to: "/setup" });
    }
  },
  component: TodayPage,
});

function TodayPage() {
  return <TodayContent />;
}

export function TodayContent({ demo = false }: { demo?: boolean }) {
  const state = useAppState({ demo });

  if (state.data === undefined) {
    return <p className="type-small py-16 text-muted-foreground">Loading today…</p>;
  }

  const progress = state.data.progress;

  if (progress === null) {
    return (
      <section className="py-16">
        <h1 className="type-display text-foreground">No due date set</h1>
        <p className="type-small mt-3 text-muted-foreground">
          Set a due date to start the measure.
        </p>
      </section>
    );
  }

  return (
    <article className="mx-auto flex w-full max-w-[720px] flex-col gap-10 px-5 sm:px-10">
      <header className="grid grid-cols-1 gap-8 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:gap-10">
        <div className="flex flex-col gap-3">
          <p className="type-label text-muted-foreground">
            {formatDate(state.data.today)} · {state.data.timezone}
          </p>
          <h1 className="flex flex-col text-foreground">
            <span className="type-label text-muted-foreground">Week</span>
            <span className="type-week mt-1 tabular-nums">{progress.weekDisplay}</span>
          </h1>
          <p className="type-small mt-2 text-muted-foreground">Day {progress.day}</p>
          <p className="type-small text-muted-foreground">
            {progress.trimester.label} · {Math.round(progress.trimester.progress)}% through ·{" "}
            {progress.percent}% of the way
          </p>
        </div>

        <dl className="flex flex-col sm:text-right">
          <div className="flex items-baseline justify-between gap-4 border-t border-line py-2 sm:gap-8">
            <dt className="type-label text-muted-foreground">Due date</dt>
            <dd className="type-numeral tabular-nums text-foreground">
              {formatDate(progress.dueDate)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-t border-line py-2 sm:gap-8">
            <dt className="type-label text-muted-foreground">Last period</dt>
            <dd className="type-numeral tabular-nums text-foreground">
              {formatDate(progress.lmp)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-t border-line py-2 sm:gap-8">
            <dt className="type-label text-muted-foreground">Weeks left</dt>
            <dd className="type-numeral tabular-nums text-foreground">{progress.weeksLeft}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-t border-line py-2 sm:gap-8">
            <dt className="type-label text-muted-foreground">Percent</dt>
            <dd className="type-numeral tabular-nums text-foreground">{progress.percent}%</dd>
          </div>
        </dl>
      </header>

      {progress.pastDue || progress.beforeStart ? (
        <p className="type-small border-t border-line pt-4 text-error">
          {progress.pastDue ? "The due date has passed." : "This pregnancy has not started yet."}
        </p>
      ) : null}

      <MeasureStrip currentWeek={progress.medicalWeek} />

      <section aria-labelledby="milestone-heading" className="border-t border-line py-6">
        <h2 id="milestone-heading" className="type-label text-muted-foreground">
          Next milestone
        </h2>
        {progress.nextMilestone === null ? (
          <p className="type-small mt-3 text-muted-foreground">All milestones are in the past.</p>
        ) : (
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
            <p className="type-title text-foreground">{progress.nextMilestone.label}</p>
            <p className="type-small text-muted-foreground tabular-nums">
              {progress.nextMilestone.daysFromAsOf === 0
                ? "Today"
                : `${progress.nextMilestone.daysFromAsOf} days`}{" "}
              · {formatDate(progress.nextMilestone.date)}
            </p>
          </div>
        )}
      </section>

      <section aria-labelledby="size-heading" className="border-t border-line py-6">
        <h2 id="size-heading" className="type-label text-muted-foreground">
          Baby size
        </h2>
        {progress.babySize === null ? (
          <p className="type-small mt-3 text-muted-foreground">Comparisons start at week 4.</p>
        ) : (
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
            <p className="type-title text-foreground">{progress.babySize.label}</p>
            <p className="type-small text-muted-foreground tabular-nums">
              {progress.babySize.size}
            </p>
          </div>
        )}
      </section>
    </article>
  );
}
