import { Link } from "@tanstack/react-router";

export function NotFoundContent() {
  return (
    <section className="py-6">
      <p className="text-sm tracking-[0.16em] text-muted uppercase">404</p>
      <h1 className="mt-3 font-serif text-4xl leading-tight text-ink">Nothing is measured here</h1>
      <p className="mt-4 max-w-prose text-muted">
        That address is not part of Sembilan. Check the link, or start from today.
      </p>
      <Link
        to="/"
        className="mt-8 inline-flex min-h-11 items-center border border-line bg-surface px-4 text-sm text-ink hover:border-ink"
      >
        Back to today
      </Link>
    </section>
  );
}
