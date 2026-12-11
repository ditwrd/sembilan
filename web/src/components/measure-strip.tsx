const TICKS = Array.from({ length: 40 }, (_, index) => index + 1);

export function MeasureStrip({ currentWeek }: { currentWeek: number }) {
  return (
    <figure className="flex w-full flex-col gap-3">
      <figcaption className="sr-only">Forty-week measure. Week {currentWeek} is marked.</figcaption>
      <div className="type-label grid grid-cols-[13fr_14fr_13fr] gap-px whitespace-nowrap text-[0.625rem] tracking-[0.12em] text-muted-foreground sm:text-[0.6875rem] sm:tracking-[0.16em]">
        <span>First trimester</span>
        <span>Second</span>
        <span>Third</span>
      </div>
      <div role="img" aria-label={`Week ${currentWeek} of 40`} className="relative h-14 w-full">
        <div className="absolute inset-x-0 bottom-0 h-0.5 bg-line" />
        <div className="absolute bottom-0.5 left-0 h-1 w-[32.5%] bg-band-first" />
        <div className="absolute bottom-0.5 left-[32.5%] h-1 w-[35%] bg-band-second" />
        <div className="absolute right-0 bottom-0.5 h-1 w-[32.5%] bg-band-third" />
        <div className="absolute inset-0 z-10 flex items-end justify-between">
          {TICKS.map((week) => {
            const current = week === currentWeek;

            return (
              <span key={week} aria-hidden="true" className="relative h-full w-px shrink-0">
                <span className="absolute inset-x-0 bottom-1.5 h-1 bg-muted-foreground/40" />
                {current ? (
                  <span className="absolute inset-x-0 bottom-0 flex h-9 flex-col items-center">
                    <span className="size-[5px] shrink-0 rounded-full bg-[var(--accent)]" />
                    <span className="measure-current mt-1 w-[3px] grow bg-[var(--accent)]" />
                  </span>
                ) : null}
              </span>
            );
          })}
        </div>
      </div>
      <div className="type-small flex justify-between text-muted-foreground tabular-nums">
        <span>1</span>
        <span>40</span>
      </div>
    </figure>
  );
}
