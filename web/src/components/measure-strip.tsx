import { cn } from "@/lib/utils";

const TICKS = Array.from({ length: 40 }, (_, index) => index + 1);

function trimesterOf(week: number): number {
  if (week <= 13) return 1;

  if (week <= 27) return 2;

  return 3;
}

export function MeasureStrip({ currentWeek }: { currentWeek: number }) {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="sr-only">Forty-week measure. Week {currentWeek} is marked.</figcaption>
      <div className="grid grid-cols-[13fr_14fr_13fr] border-b border-line pb-1 text-[0.65rem] tracking-[0.14em] text-muted uppercase">
        <span>First trimester</span>
        <span className="pl-2">Second</span>
        <span className="pl-2">Third</span>
      </div>
      <div
        role="img"
        aria-label={`Week ${currentWeek} of 40`}
        className="relative flex h-14 items-end border-y border-line bg-surface/60 px-1"
      >
        <div className="absolute inset-y-0 left-0 w-[32.5%] border-r border-line/70 bg-line/10" />
        <div className="absolute inset-y-0 left-[32.5%] w-[35%] border-r border-line/70 bg-line/5" />
        <div className="relative flex h-full w-full items-end justify-between gap-px">
          {TICKS.map((week) => {
            const current = week === currentWeek;
            const trimester = trimesterOf(week);

            return (
              <span
                key={week}
                aria-hidden="true"
                className={cn(
                  "block w-px shrink-0 bg-line",
                  trimester === 2 ? "h-4" : "h-5",
                  current && "measure-current w-[3px] bg-signal",
                )}
              />
            );
          })}
        </div>
      </div>
      <div className="flex justify-between text-[0.65rem] text-muted tabular-nums">
        <span>1</span>
        <span>40</span>
      </div>
    </figure>
  );
}
