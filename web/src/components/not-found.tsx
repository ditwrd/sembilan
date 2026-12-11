import { Link } from "@tanstack/react-router";

export function NotFoundContent() {
  return (
    <section className="mx-auto flex w-full max-w-[720px] flex-1 flex-col justify-center px-5 py-10 sm:px-10">
      <h1 className="type-display text-foreground">Nothing is measured here</h1>
      <p className="type-small mt-4 max-w-[46ch] text-muted-foreground">
        That address is not part of Sembilan. Check the link, or start from today.
      </p>
      <Link
        to="/"
        className="type-small mt-8 inline-flex min-h-11 w-fit items-center text-foreground underline decoration-line underline-offset-4 hover:decoration-signal"
      >
        Back to today
      </Link>
    </section>
  );
}
