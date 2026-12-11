import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ApiError, login } from "@/lib/api";
import { queryKeys, sessionQueryOptions } from "@/lib/queries";

export const Route = createFileRoute("/login")({
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQueryOptions());

    if (session.authenticated) {
      throw redirect({ to: "/" });
    }
  },
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      await login(password);
      await queryClient.refetchQueries({ queryKey: queryKeys.session });
      await navigate({ to: "/" });
    } catch (failure) {
      setError(
        failure instanceof ApiError
          ? failure.message
          : "Could not reach the server. Check your connection and try again.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-[720px] flex-col px-5 sm:h-full sm:justify-center sm:px-10">
      <div className="grid gap-12 sm:grid-cols-[minmax(0,1fr)_380px] sm:gap-16">
        <div className="min-w-0">
          <h1 className="type-display text-foreground">Sembilan</h1>
          <p className="mt-4 type-small max-w-[34ch] text-muted-foreground">
            Enter the password to open the measure.
          </p>
        </div>

        <form
          onSubmit={(event) => {
            void submit(event);
          }}
          className="flex min-w-0 flex-col gap-6 sm:pt-2"
        >
          <Field>
            <label htmlFor="password" className="type-label text-muted-foreground">
              Password
            </label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              autoFocus
              value={password}
              aria-invalid={error !== null}
              aria-describedby={error === null ? undefined : "password-error"}
              onChange={(event) => setPassword(event.target.value)}
              className="h-11 rounded-sm border-line bg-surface px-3"
            />
          </Field>

          {error === null ? null : (
            <p
              id="password-error"
              role="alert"
              className="type-small border-t border-line pt-3 text-error"
            >
              {error}
            </p>
          )}

          <Button
            type="submit"
            variant="ghost"
            disabled={pending || password.length === 0}
            className="h-11 w-full rounded-sm bg-[var(--foreground)] text-[var(--background)] hover:bg-[var(--accent)] hover:text-[var(--surface)] disabled:bg-[var(--surface-sunk)] disabled:text-[var(--muted)] disabled:opacity-100"
          >
            {pending ? "Opening…" : "Open Sembilan"}
          </Button>
        </form>
      </div>
    </section>
  );
}
