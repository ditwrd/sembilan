import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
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
    <section className="mx-auto max-w-sm py-10 sm:py-16">
      <h1 className="font-serif text-4xl text-ink">Sembilan</h1>
      <p className="mt-3 text-muted">Enter the password to open the measure.</p>

      <form
        onSubmit={(event) => {
          void submit(event);
        }}
        className="mt-8 flex flex-col gap-5"
      >
        <Field>
          <FieldLabel htmlFor="password">Password</FieldLabel>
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
            className="h-11 rounded-none border-line bg-surface px-3"
          />
        </Field>

        {error === null ? null : (
          <p id="password-error" role="alert" className="text-sm text-error">
            {error}
          </p>
        )}

        <Button
          type="submit"
          disabled={pending || password.length === 0}
          className="h-11 w-full rounded-none bg-primary px-5 text-sm text-primary-foreground hover:bg-ink/90"
        >
          {pending ? "Opening…" : "Open Sembilan"}
        </Button>
      </form>
    </section>
  );
}
