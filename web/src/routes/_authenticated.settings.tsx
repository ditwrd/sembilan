import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { DueDateForm } from "@/components/due-date-form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "@/components/ui/toast";
import { ApiError, downloadCalendar, logout } from "@/lib/api";
import { formatDate } from "@/lib/dates";
import { queryKeys, useAppState, useResetSettings } from "@/lib/queries";
import { useTheme, type Theme } from "@/lib/theme";

export const Route = createFileRoute("/_authenticated/settings")({
  component: SettingsPage,
});

const THEME_CHOICES: { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

function SettingsPage() {
  const state = useAppState();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const reset = useResetSettings();
  const { theme, setTheme } = useTheme();
  const [downloading, setDownloading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  if (state.data === undefined) {
    return <p className="py-16 text-sm text-muted">Loading settings…</p>;
  }

  const settings = state.data.settings;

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

  async function signOut() {
    setSigningOut(true);

    try {
      await logout();
      queryClient.clear();
      await navigate({ to: "/login" });
    } catch (error) {
      toast.add({
        title: "Sign out failed",
        description:
          error instanceof ApiError ? error.message : "Check your connection and try again.",
      });
      setSigningOut(false);
    }
  }

  async function confirmReset() {
    try {
      await reset.mutateAsync();
      await queryClient.refetchQueries({ queryKey: queryKeys.state });
      toast.add({ title: "Pregnancy reset", description: "Set a new due date to start again." });
      await navigate({ to: "/setup" });
    } catch (error) {
      toast.add({
        title: "Reset failed",
        description:
          error instanceof ApiError ? error.message : "Check your connection and try again.",
      });
    }
  }

  return (
    <article className="flex flex-col gap-10">
      <header>
        <p className="text-xs tracking-[0.16em] text-muted uppercase">Controls</p>
        <h1 className="mt-1 font-serif text-4xl text-ink">Settings</h1>
      </header>

      <section aria-labelledby="due-date-heading" className="border-t border-line pt-6">
        <h2 id="due-date-heading" className="font-serif text-2xl text-ink">
          Due date
        </h2>
        {settings === null ? (
          <p className="mt-2 text-sm text-muted">
            No due date is set.{" "}
            <Link to="/setup" className="underline underline-offset-4">
              Set one now
            </Link>
            .
          </p>
        ) : (
          <>
            <p className="mt-2 text-sm text-muted">
              Current due date: {formatDate(settings.dueDate)}.
            </p>
            <div className="mt-6">
              <DueDateForm initialDueDate={settings.dueDate} submitLabel="Update due date" />
            </div>
          </>
        )}
      </section>

      <section aria-labelledby="calendar-heading" className="border-t border-line pt-6">
        <h2 id="calendar-heading" className="font-serif text-2xl text-ink">
          Calendar
        </h2>
        <p className="mt-2 text-sm text-muted">
          Forty weekly events plus the due date, as an .ics file.
        </p>
        <Button
          type="button"
          variant="outline"
          disabled={downloading || settings === null}
          onClick={() => void download()}
          className="mt-4 h-11 rounded-none border-line bg-surface px-4 hover:border-ink hover:bg-surface"
        >
          {downloading ? "Preparing…" : "Download .ics"}
        </Button>
      </section>

      <section aria-labelledby="clock-heading" className="border-t border-line pt-6">
        <h2 id="clock-heading" className="font-serif text-2xl text-ink">
          Clock
        </h2>
        <p className="mt-2 text-sm text-muted">
          Civil today: {state.data.today}. Timezone: {state.data.timezone}.
        </p>
      </section>

      <section aria-labelledby="theme-heading" className="border-t border-line pt-6">
        <h2 id="theme-heading" className="font-serif text-2xl text-ink">
          Theme
        </h2>
        <RadioGroup
          value={theme}
          onValueChange={(value) => {
            if (value === "light" || value === "dark" || value === "system") {
              setTheme(value);
            }
          }}
          className="mt-3 gap-1"
        >
          {THEME_CHOICES.map((choice) => (
            <div key={choice.value} className="flex min-h-11 items-center gap-3">
              <RadioGroupItem id={`theme-${choice.value}`} value={choice.value} />
              <Label htmlFor={`theme-${choice.value}`} className="text-sm text-ink">
                {choice.label}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </section>

      <section aria-labelledby="session-heading" className="border-t border-line pt-6">
        <h2 id="session-heading" className="font-serif text-2xl text-ink">
          Session
        </h2>
        <Button
          type="button"
          variant="outline"
          disabled={signingOut}
          onClick={() => void signOut()}
          className="mt-4 h-11 rounded-none border-line bg-surface px-4 hover:border-ink hover:bg-surface"
        >
          {signingOut ? "Signing out…" : "Sign out"}
        </Button>
      </section>

      <section aria-labelledby="reset-heading" className="border-t border-line pt-6">
        <h2 id="reset-heading" className="font-serif text-2xl text-ink">
          Start over
        </h2>
        <p className="mt-2 text-sm text-muted">
          Resetting removes the due date from this app. It cannot be undone.
        </p>
        <AlertDialog>
          <AlertDialogTrigger
            render={
              <Button
                type="button"
                variant="outline"
                className="mt-4 h-11 rounded-none border-error/60 px-4 text-error hover:border-error hover:bg-error/5"
              />
            }
          >
            Reset pregnancy
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Reset the pregnancy?</AlertDialogTitle>
              <AlertDialogDescription>
                The due date and the timeline derived from it will be removed.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep it</AlertDialogCancel>
              <AlertDialogAction
                disabled={reset.isPending}
                onClick={() => void confirmReset()}
                className="rounded-none bg-error text-white hover:bg-error/90"
              >
                {reset.isPending ? "Resetting…" : "Reset"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </section>
    </article>
  );
}
