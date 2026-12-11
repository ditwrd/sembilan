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
  const state = useAppState();

  if (state.data === undefined) {
    return <p className="py-16 text-sm text-muted">Loading today…</p>;
  }

  const progress = state.data.progress;

  if (progress === null) {
    return (
      <section className="py-16">
        <h1 className="font-serif text-3xl text-ink">No due date set</h1>
        <p className="mt-3 text-muted">Set a due date to start the measure.</p>
      </section>
    );
  }

  return (
    <article className="flex flex-col gap-10">
      <header className="flex flex-col gap-4">
        <p className="text-xs tracking-[0.16em] text-muted uppercase">
          {formatDate(state.data.today)} · {state.data.timezone}
        </p>
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
          <h1 className="flex items-baseline gap-3 font-serif text-ink">
            <span className="text-lg tracking-[0.12em] text-muted uppercase">Week</span>
            <span className="tabular-nums text-[5.5rem] leading-[0.8]">{progress.weekDisplay}</span>
          </h1>
          <p className="text-lg text-muted">Day {progress.day}</p>
        </div>
        <p className="text-sm text-muted">
          {progress.trimester.label} · {Math.round(progress.trimester.progress)}% through ·{" "}
          {progress.percent}% of the way
        </p>
      </header>

      <MeasureStrip currentWeek={progress.medicalWeek} />

      <section aria-labelledby="due-date-heading" className="border-t border-line pt-6">
        <h2 id="due-date-heading" className="text-xs tracking-[0.16em] text-muted uppercase">
          Due date
        </h2>
        <p className="mt-2 font-serif text-3xl text-ink">{formatDate(progress.dueDate)}</p>
        <p className="mt-2 text-sm text-muted">
          {progress.pastDue
            ? "The due date has passed."
            : progress.beforeStart
              ? "This pregnancy has not started yet."
              : `${progress.weeksLeft} ${progress.weeksLeft === 1 ? "week" : "weeks"} left`}
        </p>
        <p className="mt-1 text-xs text-muted tabular-nums">
          Last period {formatDate(progress.lmp)} · {progress.daysRemaining} days remaining
        </p>
      </section>

      <section aria-labelledby="milestone-heading" className="border-t border-line pt-6">
        <h2 id="milestone-heading" className="text-xs tracking-[0.16em] text-muted uppercase">
          Next milestone
        </h2>
        {progress.nextMilestone === null ? (
          <p className="mt-2 text-muted">All milestones are in the past.</p>
        ) : (
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-serif text-2xl text-ink">{progress.nextMilestone.label}</p>
            <p className="text-sm text-muted tabular-nums">
              {progress.nextMilestone.daysFromAsOf === 0
                ? "Today"
                : `${progress.nextMilestone.daysFromAsOf} days`}{" "}
              · {formatDate(progress.nextMilestone.date)}
            </p>
          </div>
        )}
      </section>

      <section aria-labelledby="size-heading" className="border-t border-line pt-6">
        <h2 id="size-heading" className="text-xs tracking-[0.16em] text-muted uppercase">
          Baby size
        </h2>
        {progress.babySize === null ? (
          <p className="mt-2 text-muted">Comparisons start at week 4.</p>
        ) : (
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-serif text-2xl text-ink">{progress.babySize.label}</p>
            <p className="text-sm text-muted tabular-nums">{progress.babySize.size}</p>
          </div>
        )}
      </section>
    </article>
  );
}
