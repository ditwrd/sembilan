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

function bandClass(index: number): string {
  if (index === 1) return "bg-band-first";

  if (index === 2) return "bg-band-second";

  return "bg-band-third";
}

function TimelinePage() {
  return <TimelineContent />;
}

export function TimelineContent({ demo = false }: { demo?: boolean }) {
  const timeline = useTimeline(demo);
  const state = useAppState({ demo });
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
    return (
      <p className="mx-auto w-full max-w-[720px] px-5 py-16 text-sm text-muted-foreground sm:px-10">
        Loading timeline…
      </p>
    );
  }

  const current = timeline.data.current;
  const dueDate = state.data?.settings?.dueDate;
  const groups = groupWeeks(timeline.data.weeks);

  return (
    <div className="mx-auto w-full max-w-[720px] overflow-x-clip px-5 sm:px-10">
      <article className="flex flex-col gap-10">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="type-label text-muted-foreground">Forty weeks</p>
            <h1 className="type-title mt-2 text-foreground">Timeline</h1>
            <p className="type-small mt-2 text-muted-foreground">
              {current === null
                ? "No current week. The date is outside the forty-week window."
                : `Now: week ${current.weekDisplay}, medical week ${current.medicalWeek}.`}
            </p>
          </div>
          {demo ? null : (
            <Button
              type="button"
              variant="outline"
              disabled={downloading}
              onClick={() => void download()}
              className="type-label h-11 shrink-0 rounded-sm border-line bg-surface px-4 text-muted-foreground hover:border-foreground hover:text-foreground"
            >
              {downloading ? "Preparing…" : "Download .ics"}
            </Button>
          )}
        </header>

        <div className="flex flex-col gap-10">
          {groups.map((group) => (
            <section
              key={group.trimester}
              aria-labelledby={`trimester-${group.trimester}`}
              className="flex flex-col"
            >
              <div className="rule-bleed flex items-baseline justify-between gap-3 pt-3 pb-2">
                <h2
                  id={`trimester-${group.trimester}`}
                  className="type-label flex items-center gap-2 text-muted-foreground"
                >
                  <span
                    aria-hidden="true"
                    className={cn("h-3 w-[3px] shrink-0", bandClass(group.trimester))}
                  />
                  {trimesterLabel(group.trimester)}
                </h2>
                <span className="type-small text-muted-foreground tabular-nums">
                  T{group.trimester} · {group.weeks.length} weeks
                </span>
              </div>
              <ol className="flex flex-col">
                {group.weeks.map((week) => {
                  const currentWeek = week.current;

                  return (
                    <li
                      key={week.medicalWeek}
                      aria-current={currentWeek ? "step" : undefined}
                      className={cn(
                        "relative grid grid-cols-[4.5rem_1fr_auto] items-baseline gap-4 border-t border-line py-3 pl-3",
                        currentWeek
                          ? "border-l-2 border-l-[color:var(--accent)] bg-surface"
                          : "border-l-2 border-l-transparent",
                      )}
                    >
                      {currentWeek ? null : (
                        <span
                          aria-hidden="true"
                          className={cn(
                            "absolute inset-y-0 left-0 w-[3px]",
                            bandClass(week.trimester),
                          )}
                        />
                      )}
                      <span
                        className={cn(
                          "type-numeral",
                          currentWeek ? "font-medium text-foreground" : "text-muted-foreground",
                        )}
                      >
                        {week.medicalWeek}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={cn(
                            "type-small tabular-nums",
                            currentWeek ? "font-medium text-foreground" : "text-muted-foreground",
                          )}
                        >
                          {formatDateRange(week.start, week.end)}
                        </p>
                        <p
                          className={cn(
                            "type-small mt-1",
                            currentWeek ? "text-foreground" : "text-muted-foreground",
                          )}
                        >
                          {week.babySize === null
                            ? "Comparison starts at week 4"
                            : `${week.babySize.label} · ${week.babySize.size}`}
                        </p>
                        {week.milestones.map((milestone) => (
                          <p key={milestone.id} className="type-label mt-2 text-signal">
                            {milestone.label}
                          </p>
                        ))}
                      </div>
                      <span
                        className={cn(
                          "type-small tabular-nums",
                          currentWeek ? "font-medium text-foreground" : "text-muted-foreground",
                        )}
                      >
                        {currentWeek ? "Now" : `T${week.trimester}`}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>

        {dueDate === undefined ? null : (
          <footer className="border-t border-line pt-4">
            <p className="type-label text-muted-foreground">Due date</p>
            <p className="type-numeral mt-2 text-foreground">{formatDate(dueDate)}</p>
          </footer>
        )}
      </article>
    </div>
  );
}
