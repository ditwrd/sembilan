const TICKS = Array.from({ length: 40 }, (_, index) => index + 1);

export function MeasureStrip({ currentWeek }: { currentWeek: number }) {
  const markedWeek = Math.min(40, Math.max(1, currentWeek));

  return (
    <figure className="flex w-full flex-col gap-3">
      <figcaption className="sr-only">Forty-week measure. Week {markedWeek} is marked.</figcaption>
      <div className="type-label grid grid-cols-[13fr_14fr_13fr] gap-px whitespace-nowrap text-[0.625rem] tracking-[0.12em] text-muted-foreground sm:text-[0.6875rem] sm:tracking-[0.16em]">
        <span>
          <span className="sm:hidden">First</span>
          <span className="hidden sm:inline">First trimester</span>
        </span>
        <span>Second</span>
        <span>Third</span>
      </div>
      <div role="img" aria-label={`Week ${markedWeek} of 40`} className="relative h-14 w-full">
        <div className="absolute inset-x-0 bottom-0 h-0.5 bg-line" />
        <div className="absolute inset-x-0 bottom-0.5 grid h-1 grid-cols-[13fr_14fr_13fr]">
          <span className="bg-band-first" />
          <span className="bg-band-second" />
          <span className="bg-band-third" />
        </div>
        <div className="absolute inset-0 z-10 grid grid-cols-[repeat(40,minmax(0,1fr))] items-end">
          {TICKS.map((week) => (
            <span key={week} aria-hidden="true" className="relative h-full">
              <span className="absolute inset-x-0 bottom-1.5 h-1 bg-muted-foreground/55" />
              {week === markedWeek ? (
                <span className="absolute bottom-0 left-1/2 flex h-9 -translate-x-1/2 flex-col items-center">
                  <span className="size-[5px] shrink-0 rounded-full bg-[var(--accent)]" />
                  <span className="measure-current mt-1 w-[3px] grow bg-[var(--accent)]" />
                </span>
              ) : null}
            </span>
          ))}
        </div>
      </div>
      <div className="type-small flex justify-between px-[1.25%] text-muted-foreground tabular-nums">
        <span>1</span>
        <span>40</span>
      </div>
    </figure>
  );
}
