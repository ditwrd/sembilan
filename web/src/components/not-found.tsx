import { Link } from "@tanstack/react-router";

export function NotFoundContent() {
  return (
    <section className="py-6">
      <p className="type-label text-muted-foreground">404</p>
      <h1 className="mt-4 type-display text-foreground">Nothing is measured here</h1>
      <p className="mt-4 max-w-prose type-small text-muted-foreground">
        That address is not part of Sembilan. Check the link, or start from today.
      </p>
      <Link
        to="/"
        className="mt-8 inline-flex min-h-11 items-center type-label text-foreground underline decoration-line underline-offset-4 hover:decoration-signal"
      >
        Back to today
      </Link>
    </section>
  );
}
