import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { ApiError, downloadCalendar, type TimelineWeek } from "@/lib/api";
import { formatDate, formatDateRange } from "@/lib/dates";
import { stateQueryOptions, useAppState, useTimeline } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/timeline")({
  beforeLoad: async ({ context }) => {
    const state = await context.queryClient.ensureQueryData(stateQueryOptions());

    if (state.settings === null) {
      throw redirect({ to: "/setup" });
    }
  },
  component: TimelinePage,
});

type WeekGroup = {
  trimester: number;
  weeks: TimelineWeek[];
};

function groupWeeks(weeks: TimelineWeek[]): WeekGroup[] {
  const groups: WeekGroup[] = [];

  for (const week of weeks) {
    const last = groups.at(-1);

    if (last === undefined || last.trimester !== week.trimester) {
      groups.push({ trimester: week.trimester, weeks: [week] });
    } else {
      last.weeks.push(week);
    }
  }

  return groups;
}

function trimesterLabel(index: number): string {
  if (index === 1) return "First trimester";

  if (index === 2) return "Second trimester";

  return "Third trimester";
}

function TimelinePage() {
  const timeline = useTimeline();
  const state = useAppState();
  const [downloading, setDownloading] = useState(false);

  async function download() {
    setDownloading(true);

    try {
      await downloadCalendar();
      toast.add({
        title: "Calendar downloaded",
        description: "Import sembilan.ics into your calendar app.",
      });
    } catch (error) {
      toast.add({
        title: "Calendar did not download",
        description:
          error instanceof ApiError ? error.message : "Check your connection and try again.",
      });
    } finally {
      setDownloading(false);
    }
  }

  if (timeline.data === undefined) {
    return <p className="py-16 text-sm text-muted">Loading timeline…</p>;
  }

  const current = timeline.data.current;
  const dueDate = state.data?.settings?.dueDate;
  const groups = groupWeeks(timeline.data.weeks);

  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs tracking-[0.16em] text-muted uppercase">Forty weeks</p>
          <h1 className="mt-1 font-serif text-4xl text-ink">Timeline</h1>
          <p className="mt-2 text-sm text-muted">
            {current === null
              ? "No current week. The date is outside the forty-week window."
              : `Now: week ${current.weekDisplay}, medical week ${current.medicalWeek}.`}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={downloading}
          onClick={() => void download()}
          className="h-11 shrink-0 rounded-none border-line bg-surface px-4 hover:border-ink hover:bg-surface"
        >
          {downloading ? "Preparing…" : "Download .ics"}
        </Button>
      </header>

      <div className="flex flex-col gap-8">
        {groups.map((group) => (
          <section key={group.trimester} aria-labelledby={`trimester-${group.trimester}`}>
            <div className="flex items-baseline gap-3 border-b border-line pb-1">
              <h2
                id={`trimester-${group.trimester}`}
                className="text-xs tracking-[0.16em] text-muted uppercase"
              >
                {trimesterLabel(group.trimester)}
              </h2>
              <span className="text-xs text-muted tabular-nums">
                T{group.trimester} · {group.weeks.length} weeks
              </span>
            </div>
            <ol className="divide-y divide-line/70">
              {group.weeks.map((week) => (
                <li
                  key={week.medicalWeek}
                  aria-current={week.current ? "step" : undefined}
                  className={cn(
                    "grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-3 py-3 pl-2",
                    week.trimester === 2 && "bg-line/5",
                    week.trimester === 3 && "bg-signal/5",
                    week.current && "border-l-2 border-signal bg-signal/5 pl-3",
                  )}
                >
                  <span
                    className={cn(
                      "font-serif text-xl leading-none tabular-nums",
                      week.current ? "text-signal" : "text-ink",
                    )}
                  >
                    {week.medicalWeek}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm text-ink tabular-nums">
                      {formatDateRange(week.start, week.end)}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {week.babySize === null
                        ? "Comparison starts at week 4"
                        : `${week.babySize.label} · ${week.babySize.size}`}
                    </p>
                    {week.milestones.map((milestone) => (
                      <p key={milestone.id} className="mt-1 text-xs text-signal">
                        {milestone.label}
                      </p>
                    ))}
                  </div>
                  <span className="text-xs text-muted">
                    {week.current ? "Now" : `T${week.trimester}`}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>

      {dueDate === undefined ? null : (
        <footer className="border-t border-line pt-4">
          <p className="text-xs tracking-[0.16em] text-muted uppercase">Due date</p>
          <p className="mt-1 font-serif text-2xl text-ink">{formatDate(dueDate)}</p>
        </footer>
      )}
    </article>
  );
}
